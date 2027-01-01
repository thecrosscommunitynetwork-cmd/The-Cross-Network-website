--!strict
-- RunSim - one whole attempt at a level: the car, plus everything it can touch.
-- The client steps this every frame; the test bots step the very same thing.

local CarSim = require("./CarSim")
local GameConfig = require("../Config/GameConfig")
local Layout = require("./Layout")
local Levels = require("../Config/Levels")
local RunLedger = require("./RunLedger")
local Track = require("./Track")

local C = GameConfig.Car
local Coins = GameConfig.Coins

local RunSim = {}

export type EventKind = "coin" | "hit" | "boost" | "slick" | "jump" | "land" | "finish"
export type Event = {
	kind: EventKind,
	id: number,
	points: number,
}

export type Run = {
	level: Levels.Level,
	track: Track.Track,
	layout: Layout.Layout,
	car: CarSim.Car,
	ledger: RunLedger.Ledger,
	time: number,
	safe: number, -- seconds left during which obstacles cannot hit the car
	finished: boolean,
}

function RunSim.new(level: Levels.Level, track: Track.Track, layout: Layout.Layout, lane: number?): Run
	return {
		level = level,
		track = track,
		layout = layout,
		car = CarSim.new(track, GameConfig.Race.StartS, lane or 0),
		ledger = RunLedger.new(),
		time = 0,
		safe = 0,
		finished = false,
	}
end

local function emit(events: { Event }, kind: EventKind, id: number, points: number)
	local event: Event = { kind = kind, id = id, points = points }
	table.insert(events, event)
end

local function crossed(before: number, after: number, line: number): boolean
	return before < line and after >= line
end

--- Extra height from driving up a ramp's wedge, before the lip.
function RunSim.rampLift(run: Run): number
	local car = run.car
	if car.airborne then
		return 0
	end
	for _, ramp in run.layout.ramps do
		local into = car.s - (ramp.s - Layout.RAMP_LENGTH)
		if into > 0 and into < Layout.RAMP_LENGTH and math.abs(car.d - ramp.d) < ramp.half then
			return Layout.RAMP_HEIGHT * into / Layout.RAMP_LENGTH
		end
	end
	return 0
end

function RunSim.step(run: Run, input: CarSim.Input, dt: number): { Event }
	local events: { Event } = {}
	local car, layout, track = run.car, run.layout, run.track
	local beforeS, beforeX, beforeZ = car.s, car.x, car.z
	local wasAirborne = car.airborne

	CarSim.step(car, input, run.level, track, dt)
	run.time += dt
	run.safe = math.max(0, run.safe - dt)

	if run.finished then
		return events
	end

	if wasAirborne and not car.airborne then
		emit(events, "land", 0, 0)
	end

	if not car.airborne then
		for index, ramp in layout.ramps do
			if
				crossed(beforeS, car.s, ramp.s)
				and math.abs(car.d - ramp.d) < ramp.half
				and car.speed > 25
			then
				CarSim.jump(car, run.level, Layout.RAMP_HEIGHT)
				emit(events, "jump", index, 0)
			end
		end
		for index, pad in layout.boosts do
			if crossed(beforeS, car.s, pad.s) and math.abs(car.d - pad.d) < pad.half + 1 then
				car.boost = C.BoostSeconds
				emit(events, "boost", index, 0)
			end
		end
		for index, slick in layout.slicks do
			local ds, dd = car.s - slick.s, car.d - slick.d
			if ds * ds + dd * dd < slick.radius * slick.radius then
				if car.slick == 0 then
					emit(events, "slick", index, 0)
				end
				car.slick = C.SlickSeconds
			end
		end
	end

	-- Coins are checked against the whole line driven this frame, so a slow
	-- frame at top speed cannot step over one.
	local moveX, moveZ = car.x - beforeX, car.z - beforeZ
	local moveSquared = moveX * moveX + moveZ * moveZ
	local height = car.y + 2
	local firstBucket = math.floor((math.min(beforeS, car.s) - 12) / Layout.BUCKET)
	local lastBucket = math.floor((math.max(beforeS, car.s) + 12) / Layout.BUCKET)
	for bucket = firstBucket, lastBucket do
		for _, coin in layout.coinBuckets[bucket] or {} do
			if run.ledger.taken[coin.id] then
				continue
			end
			local toX, toZ = coin.x - beforeX, coin.z - beforeZ
			local t = if moveSquared > 0
				then math.clamp((toX * moveX + toZ * moveZ) / moveSquared, 0, 1)
				else 0
			local gapX, gapZ = toX - moveX * t, toZ - moveZ * t
			if
				gapX * gapX + gapZ * gapZ < Coins.Reach * Coins.Reach
				and math.abs(coin.y + 2 - height) < Coins.ReachUp
			then
				local points = RunLedger.coin(run.ledger, layout, coin.id)
				if points then
					emit(events, "coin", coin.id, points)
				end
			end
		end

		for _, obstacle in layout.obstacleBuckets[bucket] or {} do
			if run.safe > 0 or run.ledger.hitBy[obstacle.id] then
				continue
			end
			local ds = obstacle.s - math.clamp(obstacle.s, math.min(beforeS, car.s), math.max(beforeS, car.s))
			local dd = Layout.obstacleD(obstacle, run.time) - car.d
			local reach = obstacle.radius + C.Radius
			local ground = Track.surface(track, obstacle.s)
			if ds * ds + dd * dd < reach * reach and car.y - ground < obstacle.height then
				RunLedger.hit(run.ledger, layout, obstacle.id)
				run.safe = C.HitSafeSeconds
				car.speed *= C.HitSpeed
				car.boost = 0
				car.slide = -math.sign(dd) * 14 -- shoved away from whatever it hit
				emit(events, "hit", obstacle.id, 0)
			end
		end
	end

	if crossed(beforeS, car.s, track.finishS) then
		-- Finish time to better than a frame: how far through the step was the line?
		local over = (car.s - track.finishS) / math.max(car.s - beforeS, 1e-6)
		run.time -= dt * over
		run.finished = true
		emit(events, "finish", 0, 0)
	end
	return events
end

return RunSim
