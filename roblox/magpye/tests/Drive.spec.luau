--!strict
-- How the car behaves, and what it is allowed to do to the score.
local CarSim = require("../src/shared/Core/CarSim")
local GameConfig = require("../src/shared/Config/GameConfig")
local Layout = require("../src/shared/Core/Layout")
local Levels = require("../src/shared/Config/Levels")
local RunSim = require("../src/shared/Core/RunSim")
local Track = require("../src/shared/Core/Track")

local function input(throttle: number, steer: number): CarSim.Input
	return { throttle = throttle, steer = steer, brake = false, drift = false }
end

local function newRun(id: number): RunSim.Run
	local level = Levels[id]
	local track = Track.build(level)
	return RunSim.new(level, track, Layout.build(level, track))
end

return {
	["steering right moves the car right"] = function()
		local run = newRun(1)
		for _ = 1, 120 do
			RunSim.step(run, input(1, 0), 1 / 60)
		end
		local before = run.car.d
		for _ = 1, 30 do
			RunSim.step(run, input(1, 1), 1 / 60)
		end
		assert(run.car.d > before + 3, `went from {before} to {run.car.d}`)
	end,

	["the fence holds at full lock, and steering away always gets you off it"] = function()
		for _, side in { -1, 1 } do
			local run = newRun(6)
			local limit = run.level.halfWidth + run.level.shoulder
			for _ = 1, 360 do
				RunSim.step(run, input(1, side), 1 / 60)
				assert(math.abs(run.car.d) <= limit, "went through the fence")
			end
			-- The bug this pins: the car used to ride the fence for ever.
			local clearOfFence = false
			for _ = 1, 120 do
				RunSim.step(run, input(1, -side), 1 / 60)
				clearOfFence = clearOfFence or math.abs(run.car.d) < limit - 8
			end
			assert(clearOfFence, "stuck to the fence")
		end
	end,

	["a slow device drives the same car"] = function()
		local fast, slow = newRun(3), newRun(3)
		for _ = 1, 600 do
			RunSim.step(fast, input(1, 0.1), 1 / 120)
		end
		for _ = 1, 100 do
			RunSim.step(slow, input(1, 0.1), 1 / 20)
		end
		assert(math.abs(fast.car.s - slow.car.s) < 6, `{fast.car.s} against {slow.car.s}`)
	end,

	["a ramp throws the car over an obstacle, and it lands again"] = function()
		local run = newRun(3)
		local ramp = run.layout.ramps[1]
		run.car = CarSim.new(run.track, ramp.s - 60, ramp.d)
		run.car.speed = run.level.maxSpeed
		local jumped, landed, highest = false, false, 0
		for _ = 1, 120 do
			for _, event in RunSim.step(run, input(1, 0), 1 / 60) do
				jumped = jumped or event.kind == "jump"
				landed = landed or event.kind == "land"
			end
			highest = math.max(highest, run.car.y - Track.surface(run.track, run.car.s))
		end
		assert(jumped and landed, "did not jump and land")
		assert(highest > 9, `only {highest} studs up`)
	end,

	["an obstacle hits once, slows the car and breaks the streak"] = function()
		local run = newRun(1)
		local obstacle = run.layout.obstacles[1]
		run.car = CarSim.new(run.track, obstacle.s - 30, obstacle.d)
		run.car.speed = 100
		run.ledger.streak = 20
		run.ledger.points = 200
		local hits = 0
		for _ = 1, 60 do
			for _, event in RunSim.step(run, input(1, 0), 1 / 60) do
				if event.kind == "hit" then
					hits += 1
					assert(run.car.speed < 40, "should have slowed down")
				end
			end
		end
		assert(hits == 1 and run.ledger.hits == 1, `{hits} hits`)
		assert(run.ledger.points == 200 - GameConfig.Score.HitPenalty)
	end,

	["a coin is not skipped at top speed on a slow frame"] = function()
		local run = newRun(6)
		local coin = run.layout.coins[3]
		run.car = CarSim.new(run.track, coin.s - 20, coin.d)
		run.car.speed = 180
		for _ = 1, 3 do
			RunSim.step(run, input(1, 0), 0.1)
		end
		assert(run.ledger.taken[coin.id], "drove straight past it")
	end,
}
