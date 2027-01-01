--!strict
-- RunLedger - the score book for one run.
--
-- Both sides keep one. The client's drives the HUD the instant you touch a coin;
-- the SERVER's is the one that counts. Same code, same events, same order, so the
-- two agree, and a client that lies is simply ignored by the server's copy.

local GameConfig = require("../Config/GameConfig")
local Layout = require("./Layout")
local Levels = require("../Config/Levels")

local S = GameConfig.Score

local RunLedger = {}

export type Ledger = {
	taken: { [number]: boolean },
	hitBy: { [number]: boolean },
	coins: number, -- coins picked up, big shinies counted at their value
	points: number,
	streak: number,
	bestStreak: number,
	hits: number,
	finished: boolean,
}

export type Result = {
	score: number,
	points: number,
	timeBonus: number,
	cleanBonus: number,
	coins: number,
	hits: number,
	time: number,
	stars: number,
	bestStreak: number,
}

function RunLedger.new(): Ledger
	return {
		taken = {},
		hitBy = {},
		coins = 0,
		points = 0,
		streak = 0,
		bestStreak = 0,
		hits = 0,
		finished = false,
	}
end

function RunLedger.multiplier(ledger: Ledger): number
	return math.min(S.MaxMultiplier, 1 + ledger.streak // S.StreakStep)
end

--- Returns the points earned, or nil if this coin does not exist or is already taken.
function RunLedger.coin(ledger: Ledger, layout: Layout.Layout, coinId: number): number?
	local coin = layout.coins[coinId]
	if ledger.finished or not coin or ledger.taken[coinId] then
		return nil
	end
	ledger.taken[coinId] = true
	local earned = coin.value * S.PerCoin * RunLedger.multiplier(ledger)
	ledger.coins += coin.value
	ledger.points += earned
	ledger.streak += 1
	ledger.bestStreak = math.max(ledger.bestStreak, ledger.streak)
	return earned
end

--- Returns false if this obstacle does not exist or has already been counted.
function RunLedger.hit(ledger: Ledger, layout: Layout.Layout, obstacleId: number): boolean
	if ledger.finished or not layout.obstacles[obstacleId] or ledger.hitBy[obstacleId] then
		return false
	end
	ledger.hitBy[obstacleId] = true
	ledger.hits += 1
	ledger.streak = 0
	ledger.points = math.max(0, ledger.points - S.HitPenalty)
	return true
end

function RunLedger.stars(level: Levels.Level, score: number): number
	local stars = 0
	for index, needed in level.stars do
		if score >= needed then
			stars = index
		end
	end
	return stars
end

function RunLedger.finish(ledger: Ledger, level: Levels.Level, time: number): Result
	ledger.finished = true
	local timeBonus = math.floor(math.max(0, level.parTime - time) * S.PerSecond)
	local cleanBonus = if ledger.hits == 0 then S.CleanBonus else 0
	local score = ledger.points + timeBonus + cleanBonus
	return {
		score = score,
		points = ledger.points,
		timeBonus = timeBonus,
		cleanBonus = cleanBonus,
		coins = ledger.coins,
		hits = ledger.hits,
		time = time,
		stars = RunLedger.stars(level, score),
		bestStreak = ledger.bestStreak,
	}
end

return RunLedger
