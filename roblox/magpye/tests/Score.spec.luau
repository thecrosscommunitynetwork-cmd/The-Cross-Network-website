--!strict
-- Scores, saves, and what the server refuses to believe.
local GameConfig = require("../src/shared/Config/GameConfig")
local Layout = require("../src/shared/Core/Layout")
local Levels = require("../src/shared/Config/Levels")
local RunGuard = require("../src/shared/Core/RunGuard")
local RunLedger = require("../src/shared/Core/RunLedger")
local SaveData = require("../src/shared/Core/SaveData")
local Track = require("../src/shared/Core/Track")

local level = Levels[1]
local track = Track.build(level)
local layout = Layout.build(level, track)

return {
	["a coin only counts once"] = function()
		local ledger = RunLedger.new()
		local value = layout.coins[1].value
		assert(RunLedger.coin(ledger, layout, 1) == value * GameConfig.Score.PerCoin)
		assert(RunLedger.coin(ledger, layout, 1) == nil)
		assert(RunLedger.coin(ledger, layout, 99999) == nil)
		assert(ledger.coins == value)
	end,

	["the multiplier climbs with the streak and a hit resets it"] = function()
		local ledger = RunLedger.new()
		for id = 1, GameConfig.Score.StreakStep do
			RunLedger.coin(ledger, layout, id)
		end
		assert(RunLedger.multiplier(ledger) == 2)
		assert(RunLedger.hit(ledger, layout, 1))
		assert(RunLedger.multiplier(ledger) == 1)
		assert(not RunLedger.hit(ledger, layout, 1), "the same obstacle must not count twice")
	end,

	["points never go below zero"] = function()
		local ledger = RunLedger.new()
		RunLedger.hit(ledger, layout, 1)
		assert(ledger.points == 0)
	end,

	["nothing can be added after the finish"] = function()
		local ledger = RunLedger.new()
		RunLedger.finish(ledger, level, 40)
		assert(RunLedger.coin(ledger, layout, 1) == nil)
	end,

	["beating your score is a high score, matching it is not"] = function()
		local save = SaveData.new()
		assert(SaveData.record(save, 1, 500, 1, 40, 20) == true, "a first finish is a high score")
		assert(SaveData.record(save, 1, 500, 1, 39, 20) == false)
		assert(SaveData.record(save, 1, 501, 2, 45, 20) == true)
		local best = SaveData.bestFor(save, 1)
		assert(best and best.score == 501 and best.stars == 2 and best.time == 39)
		assert(save.coins == 60)
	end,

	["one star opens the next level, and only the next"] = function()
		local save = SaveData.new()
		assert(SaveData.isUnlocked(save, 1) and not SaveData.isUnlocked(save, 2))
		SaveData.record(save, 1, 10, 0, 40, 0)
		assert(not SaveData.isUnlocked(save, 2), "no stars, no next level")
		SaveData.record(save, 1, 900, 1, 40, 0)
		assert(SaveData.isUnlocked(save, 2) and not SaveData.isUnlocked(save, 3))
	end,

	["merging two saves never loses progress, whichever way round"] = function()
		local old, new = SaveData.new(), SaveData.new()
		SaveData.record(old, 1, 900, 2, 40, 100)
		SaveData.record(new, 1, 400, 1, 35, 10)
		SaveData.record(new, 2, 700, 1, 50, 0)
		for _, merged in { SaveData.merge(old, new), SaveData.merge(new, old) } do
			local first, second = SaveData.bestFor(merged, 1), SaveData.bestFor(merged, 2)
			assert(first and first.score == 900 and first.stars == 2 and first.time == 35)
			assert(second and second.score == 700)
			assert(merged.coins == 100)
		end
	end,

	["rubbish in the store becomes an empty save, not an error"] = function()
		for _, raw in
			{ 5, "x", { best = 3 }, { best = { [1] = 2 } }, { coins = 0 / 0 }, { best = { ["1"] = {} } } } :: { any }
		do
			local save = SaveData.clean(raw)
			assert(save.coins == 0 and not SaveData.isUnlocked(save, 2))
		end
	end,

	["the server refuses coins nowhere near the car"] = function()
		local guard = RunGuard.new()
		local last = layout.coins[#layout.coins]
		assert(not RunGuard.allowsCoin(guard, layout, last.id))
		guard.s = last.s
		assert(RunGuard.allowsCoin(guard, layout, last.id))
	end,

	["the server refuses a car that teleports to the finish"] = function()
		local guard = RunGuard.new()
		local x, _, z = Track.at(track, track.finishS - 20)
		RunGuard.follow(guard, level, track, x, z, 2)
		assert(guard.s < 400, `believed {guard.s}`)
		assert(RunGuard.finishTime(guard, level, track, 2, 2) == nil)
	end,

	["standing on a loop's start line is not finishing it"] = function()
		-- Level 1 starts and ends at the same place. Distance driven is what counts.
		local guard = RunGuard.new()
		local x, _, z = Track.at(track, 5)
		for tick = 1, 600 do
			RunGuard.follow(guard, level, track, x, z, tick / 10)
		end
		assert(RunGuard.finishTime(guard, level, track, 60, 60) == nil)
	end,

	["an honest run is believed, and the clock cannot be shaved"] = function()
		local guard = RunGuard.new()
		local elapsed = 0
		for s = 26, track.finishS, 9 do
			elapsed += 0.1
			local x, _, z = Track.at(track, s)
			RunGuard.follow(guard, level, track, x, z, elapsed)
		end
		local time = RunGuard.finishTime(guard, level, track, elapsed - 0.1, elapsed)
		assert(time and math.abs(time - (elapsed - 0.1)) < 0.001)
		local shaved = RunGuard.finishTime(guard, level, track, 1, elapsed)
		assert(shaved and shaved >= elapsed - GameConfig.Trust.FinishClockSeconds)
	end,

	["a two second freeze does not lose the car"] = function()
		local guard = RunGuard.new()
		local function at(s: number, elapsed: number)
			local x, _, z = Track.at(track, s)
			RunGuard.follow(guard, level, track, x, z, elapsed)
		end
		at(500, 6)
		at(710, 8)
		assert(math.abs(guard.s - 710) < 10, `lost it at {guard.s}`)
	end,
}
