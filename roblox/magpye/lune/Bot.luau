--!strict
-- Bot - drives a level through the same RunSim the game uses.
-- `skill` 1 is a strong human; 0 is someone holding the throttle and hoping.

local CarSim = require("../src/shared/Core/CarSim")
local GameConfig = require("../src/shared/Config/GameConfig")
local Layout = require("../src/shared/Core/Layout")
local Levels = require("../src/shared/Config/Levels")
local Rng = require("../src/shared/Core/Rng")
local RunLedger = require("../src/shared/Core/RunLedger")
local RunSim = require("../src/shared/Core/RunSim")
local Track = require("../src/shared/Core/Track")

local Bot = {}

export type Skill = {
	sees: number, -- share of obstacles noticed in time
	look: number, -- seconds of road planned ahead
	react: number, -- seconds between decisions
	wobble: number, -- studs of aiming error
	coins: number, -- how much coins are worth a detour
	imagines: boolean?, -- plans by driving a copy of the car down each option first
}

Bot.Expert = { sees = 1, look = 1.7, react = 0.12, wobble = 0, coins = 1, imagines = true } :: Skill
Bot.Casual = { sees = 0.9, look = 1.1, react = 0.16, wobble = 3, coins = 0.7 } :: Skill
Bot.Novice = { sees = 0.55, look = 0.8, react = 0.3, wobble = 6, coins = 0.35 } :: Skill

export type Driver = {
	skill: Skill,
	rng: Rng.Rng,
	nextThink: number,
	targetD: number,
	blind: { [number]: boolean },
	input: CarSim.Input,
}

function Bot.new(skill: Skill, seed: number): Driver
	return {
		skill = skill,
		rng = Rng.new(seed),
		nextThink = 0,
		targetD = 0,
		blind = {},
		input = { throttle = 1, steer = 0, brake = false, drift = false },
	}
end

local function chooseLane(driver: Driver, run: RunSim.Run)
	local car, level, skill = run.car, run.level, driver.skill
	local speed = math.max(car.speed, 30)
	local horizon = speed * skill.look
	local edge = level.halfWidth - 3
	local bestCost, bestD = math.huge, car.d

	local threats: { Layout.Obstacle } = {}
	local coins: { Layout.Coin } = {}
	for bucket = math.floor(car.s / Layout.BUCKET), math.floor((car.s + horizon) / Layout.BUCKET) do
		for _, obstacle in run.layout.obstacleBuckets[bucket] or {} do
			if driver.blind[obstacle.id] == nil then
				driver.blind[obstacle.id] = Rng.next(driver.rng) > skill.sees
			end
			if
				not driver.blind[obstacle.id]
				and obstacle.s > car.s - 4
				and not run.ledger.hitBy[obstacle.id]
			then
				table.insert(threats, obstacle)
			end
		end
		for _, coin in run.layout.coinBuckets[bucket] or {} do
			if
				coin.s > car.s + speed * 0.15
				and coin.s < car.s + horizon
				and not run.ledger.taken[coin.id]
			then
				table.insert(coins, coin)
			end
		end
	end

	for lane = -edge, edge, 1.5 do
		local cost = math.abs(lane - car.d) * 0.12 + math.abs(lane) * 0.02
		for _, obstacle in threats do
			local away = math.max(obstacle.s - car.s, 0)
			local eta = away / speed
			-- Where the car will really be by then: it slides across, it does not teleport.
			local across = math.min(1, eta / 0.75)
			local carD = car.d + (lane - car.d) * across
			local gap = math.abs(Layout.obstacleD(obstacle, run.time + eta) - carD)
				- obstacle.radius
				- GameConfig.Car.Radius
			if gap < 1 then
				cost += 90 / (0.35 + eta)
			elseif gap < 3.5 then
				cost += 6 / (0.35 + eta)
			end
		end
		for _, coin in coins do
			local eta = (coin.s - car.s) / speed
			local across = math.min(1, eta / 0.75)
			local carD = car.d + (lane - car.d) * across
			if math.abs(carD - coin.d) < GameConfig.Coins.Reach - 1 then
				cost -= skill.coins * coin.value * 0.9 / (0.5 + eta)
			end
		end
		if cost < bestCost then
			bestCost, bestD = cost, lane
		end
	end
	driver.targetD = bestD + Rng.range(driver.rng, -skill.wobble, skill.wobble)
end

--- Hold a lane: where to point the wheel, and when to lift off for a bend.
local function steerTo(run: RunSim.Run, input: CarSim.Input, targetD: number)
	local car = run.car
	local speed = math.max(car.speed, 20)
	local aimX, _, aimZ = Track.toWorld(run.track, car.s + 14 + speed * 0.34, targetD)
	local want = math.atan2(-(aimX - car.x), -(aimZ - car.z))
	local travel = car.heading - math.atan2(car.slide, math.max(car.speed, 1))
	local off = CarSim.angleTo(travel, want)
	input.steer = math.clamp(-off * 4.2, -1, 1)

	-- Lift off for bends the car cannot hold at this speed.
	local tightest = 0
	for ahead = 0, speed * 0.9, 16 do
		tightest = math.max(tightest, math.abs(Track.curveAt(run.track, car.s + ahead)))
	end
	local tooFast = tightest > 0 and CarSim.turnRadius(car.speed) * 1.05 > 1 / tightest
	input.throttle = if tooFast then 0 else 1
	input.brake = false
end

local function overlay(source: { [number]: boolean }): { [number]: boolean }
	return setmetatable({}, { __index = source }) :: any
end

--- The expert: try each lane on a copy of the run, keep the one that went best.
local function imagineLanes(driver: Driver, run: RunSim.Run)
	local edge = run.level.halfWidth - 3
	local bestScore, bestD = -math.huge, driver.targetD
	local options = { driver.targetD }
	for lane = -edge, edge, edge / 5 do
		table.insert(options, lane)
	end
	for _, lane in options do
		local copy: RunSim.Run = table.clone(run)
		copy.car = table.clone(run.car)
		copy.ledger = table.clone(run.ledger)
		copy.ledger.taken = overlay(run.ledger.taken)
		copy.ledger.hitBy = overlay(run.ledger.hitBy)
		copy.safe = 0
		local input = table.clone(driver.input)
		local startS = copy.car.s
		local value = 0
		for tick = 1, math.ceil(driver.skill.look * 30) do
			if tick % 3 == 1 then
				steerTo(copy, input, lane)
			end
			for _, event in RunSim.step(copy, input, 1 / 30) do
				if event.kind == "hit" then
					value -= 400 - tick * 2
				elseif event.kind == "coin" then
					value += run.layout.coins[event.id].value * 3
				end
			end
		end
		value += (copy.car.s - startS) * 0.15 - math.abs(copy.car.d) * 0.05
		if value > bestScore then
			bestScore, bestD = value, lane
		end
	end
	driver.targetD = bestD
end

function Bot.drive(driver: Driver, run: RunSim.Run): CarSim.Input
	if run.time >= driver.nextThink then
		driver.nextThink = run.time + driver.skill.react
		if driver.skill.imagines then
			imagineLanes(driver, run)
		else
			chooseLane(driver, run)
		end
		steerTo(run, driver.input, driver.targetD)
	elseif driver.skill.imagines then
		steerTo(run, driver.input, driver.targetD)
	end
	return driver.input
end

export type Report = {
	result: RunLedger.Result,
	scrapes: number, -- seconds against the fence
	finished: boolean,
	topSpeed: number,
	coinsAvailable: number,
}

function Bot.run(levelId: number, skill: Skill, seed: number, dt: number?): Report
	local level = Levels[levelId]
	local track = Track.build(level)
	local layout = Layout.build(level, track)
	local run = RunSim.new(level, track, layout)
	local driver = Bot.new(skill, seed)
	local step = dt or 1 / 60
	local scrapes, topSpeed = 0, 0
	while not run.finished and run.time < GameConfig.Race.TimeLimit do
		RunSim.step(run, Bot.drive(driver, run), step)
		if run.car.scraping then
			scrapes += step
		end
		topSpeed = math.max(topSpeed, run.car.speed)
	end
	return {
		result = RunLedger.finish(run.ledger, level, run.time),
		scrapes = scrapes,
		finished = run.finished,
		topSpeed = topSpeed,
		coinsAvailable = layout.totalValue,
	}
end

return Bot
