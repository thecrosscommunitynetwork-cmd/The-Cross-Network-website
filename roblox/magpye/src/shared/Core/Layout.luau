--!strict
-- Layout - scatters the coins, obstacles, slicks, ramps and boost pads along a
-- track. Same level in, same layout out, on the server and on every client.
--
-- FAIRNESS IS BUILT IN, NOT HOPED FOR. Each row of obstacles first picks a safe
-- gap the car can reach from the last gap, and only then places obstacles, never
-- inside that gap. The coin lines run gap to gap, so following the coins is
-- always a safe way through. The big shinies sit right beside an obstacle: those
-- are the risk-and-reward ones.

local GameConfig = require("../Config/GameConfig")
local Levels = require("../Config/Levels")
local Obstacles = require("../Config/Obstacles")
local Rng = require("./Rng")
local Track = require("./Track")

local Layout = {}

Layout.BUCKET = 64 -- studs of road per lookup bucket
Layout.RAMP_LENGTH = 18
Layout.RAMP_HEIGHT = 5.5
Layout.BOOST_LENGTH = 16

export type Coin = {
	id: number,
	s: number,
	d: number,
	up: number,
	value: number,
	x: number,
	y: number,
	z: number,
}
export type Obstacle = {
	id: number,
	kind: string,
	s: number,
	d: number,
	radius: number,
	height: number,
	amp: number, -- 0 = stands still; otherwise it swings this far either side of d
	rate: number, -- radians per second
	phase: number,
}
export type Patch = { s: number, d: number, radius: number }
export type Pad = { s: number, d: number, half: number }
export type Layout = {
	coins: { Coin },
	obstacles: { Obstacle },
	slicks: { Patch },
	ramps: { Pad },
	boosts: { Pad },
	gaps: { { s: number, d: number } },
	coinBuckets: { [number]: { Coin } },
	obstacleBuckets: { [number]: { Obstacle } },
	totalValue: number,
}

--- Sideways position of an obstacle `t` seconds into the run.
function Layout.obstacleD(obstacle: Obstacle, t: number): number
	if obstacle.amp == 0 then
		return obstacle.d
	end
	return obstacle.d + obstacle.amp * math.sin(obstacle.rate * t + obstacle.phase)
end

local function bucketOf(s: number): number
	return math.floor(s / Layout.BUCKET)
end

function Layout.build(level: Levels.Level, track: Track.Track): Layout
	local rng = Rng.new(level.seed)
	local carRadius = GameConfig.Car.Radius
	local usable = level.halfWidth - 2

	local layout: Layout = {
		coins = {},
		obstacles = {},
		slicks = {},
		ramps = {},
		boosts = {},
		gaps = {},
		coinBuckets = {},
		obstacleBuckets = {},
		totalValue = 0,
	}

	local function addCoin(s: number, d: number, up: number, value: number)
		if s >= track.finishS - 10 then
			return
		end
		local x, y, z = Track.toWorld(track, s, d)
		local coin: Coin = {
			id = #layout.coins + 1,
			s = s,
			d = d,
			up = up,
			value = value,
			x = x,
			y = y + up,
			z = z,
		}
		table.insert(layout.coins, coin)
		layout.totalValue += value
		local bucket = bucketOf(s)
		layout.coinBuckets[bucket] = layout.coinBuckets[bucket] or {}
		table.insert(layout.coinBuckets[bucket], coin)
	end

	local function addObstacle(kind: string, s: number, d: number, amp: number, rate: number, phase: number)
		local info = Obstacles[kind]
		assert(info, `no obstacle called {kind}`)
		local obstacle: Obstacle = {
			id = #layout.obstacles + 1,
			kind = kind,
			s = s,
			d = d,
			radius = info.radius,
			height = info.height,
			amp = amp,
			rate = rate,
			phase = phase,
		}
		table.insert(layout.obstacles, obstacle)
		local bucket = bucketOf(s)
		layout.obstacleBuckets[bucket] = layout.obstacleBuckets[bucket] or {}
		table.insert(layout.obstacleBuckets[bucket], obstacle)
	end

	-- Ramps and boost pads first: rows keep clear of them.
	for _, share in level.ramps do
		table.insert(
			layout.ramps,
			{ s = track.finishS * share, d = Rng.range(rng, -0.25, 0.25) * usable, half = 11 }
		)
	end
	for _, share in level.boosts do
		table.insert(
			layout.boosts,
			{ s = track.finishS * share, d = Rng.range(rng, -0.4, 0.4) * usable, half = 6 }
		)
	end

	-- How far a jump carries at top speed, so nothing waits at the landing.
	local airTime = 2 * GameConfig.Car.JumpSpeed / GameConfig.Car.Gravity
	local airStuds = airTime * level.maxSpeed
	local function rampNear(s: number): Pad?
		for _, ramp in layout.ramps do
			if s > ramp.s - 90 and s < ramp.s + airStuds + 110 then
				return ramp
			end
		end
		return nil
	end

	-- Rows of obstacles.
	local previousGap = 0
	local s = GameConfig.Race.FirstRow
	local maxShift = math.min(level.rowGap * 0.2, usable)
	while s < track.finishS - GameConfig.Race.LastRow do
		local ramp = rampNear(s)
		if ramp then
			-- One gap lined up with the ramp, then carry on after the landing.
			if layout.gaps[#layout.gaps] == nil or layout.gaps[#layout.gaps].s < ramp.s then
				table.insert(layout.gaps, { s = ramp.s, d = ramp.d })
				previousGap = ramp.d
			end
			s = ramp.s + airStuds + 110 + Rng.range(rng, 0, 30)
			continue
		end

		local edge = usable - carRadius - level.clearance
		local gap = math.clamp(previousGap + Rng.range(rng, -maxShift, maxShift), -edge, edge)
		local isMover = #level.movers > 0 and Rng.next(rng) < level.moverChance
		if isMover then
			local kind = Rng.pick(rng, level.movers)
			local amp = usable - Obstacles[kind].radius
			addObstacle(kind, s, 0, amp, level.moverSpeed / amp, Rng.range(rng, 0, 2 * math.pi))
			-- A moving obstacle has no fixed gap: aim for the side it is not on by reading it.
			gap = previousGap
		else
			local want = Rng.int(rng, level.rowSize[1], level.rowSize[2])
			local placed: { Obstacle } = {}
			for _ = 1, want * 12 do
				if #placed >= want then
					break
				end
				local kind = Rng.pick(rng, level.statics)
				local radius = Obstacles[kind].radius
				local d = Rng.range(rng, -usable + radius, usable - radius)
				local clear = math.abs(d - gap) >= radius + carRadius + level.clearance
				for _, other in placed do
					if math.abs(d - other.d) < radius + other.radius + 1 then
						clear = false
					end
				end
				if clear then
					addObstacle(kind, s, d, 0, 0, 0)
					table.insert(placed, layout.obstacles[#layout.obstacles])
				end
			end
			if #placed > 0 and Rng.next(rng) < GameConfig.Coins.ShinyChance then
				-- Just outside the hit circle, on the side facing the middle of the road.
				local beside = Rng.pick(rng, placed)
				local side = if beside.d > 0 then -1 else 1
				addCoin(
					s,
					beside.d + side * (beside.radius + carRadius + 1.6),
					0,
					GameConfig.Coins.ShinyValue
				)
			end
		end
		table.insert(layout.gaps, { s = s, d = gap })
		previousGap = gap
		s += level.rowGap * Rng.range(rng, 0.85, 1.15)
	end

	-- Coin lines from the start to the first gap, and from each gap to the next.
	local function coinLine(fromS: number, fromD: number, toS: number, toD: number)
		local span = toS - fromS
		local count = math.floor((span - 24) / GameConfig.Coins.Spacing)
		for i = 0, count do
			local at = fromS + 12 + i * GameConfig.Coins.Spacing
			local t = (at - fromS) / span
			local ease = t * t * (3 - 2 * t)
			addCoin(at, fromD + (toD - fromD) * ease, 0, 1)
		end
	end
	local lastS, lastD = GameConfig.Race.StartS + 90, 0
	for index, gap in layout.gaps do
		local jumped = rampNear(lastS + 1)
		local from = lastS
		if jumped and jumped.s <= lastS then
			from = lastS + airStuds + 20 -- coins start again after the landing
		end
		-- The first line always appears: the first coins must not be down to luck.
		if gap.s - from > 50 and (index == 1 or Rng.next(rng) < GameConfig.Coins.LineChance) then
			coinLine(from, lastD, gap.s, gap.d)
		end
		lastS, lastD = gap.s, gap.d
	end

	-- An arc of coins over each jump, following the path of a flat-out car.
	for _, ramp in layout.ramps do
		for i = 1, GameConfig.Coins.AirCoins do
			local t = airTime * i / (GameConfig.Coins.AirCoins + 1)
			local up = Layout.RAMP_HEIGHT + GameConfig.Car.JumpSpeed * t - GameConfig.Car.Gravity * t * t / 2
			addCoin(
				ramp.s + t * level.maxSpeed,
				ramp.d,
				up,
				if i == 3 then GameConfig.Coins.ShinyValue else 1
			)
		end
	end

	-- Slicks sit between rows, away from ramps, never on top of a row.
	for _ = 1, level.slicks do
		local index = Rng.int(rng, 1, math.max(1, #layout.gaps - 1))
		local a, b = layout.gaps[index], layout.gaps[index + 1]
		if a and b and not rampNear(a.s) and not rampNear(b.s) then
			table.insert(layout.slicks, {
				s = (a.s + b.s) / 2 + Rng.range(rng, -15, 15),
				d = Rng.range(rng, -0.7, 0.7) * usable,
				radius = Rng.range(rng, 6, 9),
			})
		end
	end

	return layout
end

return Layout
