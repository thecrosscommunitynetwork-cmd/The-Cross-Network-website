--!strict
-- RunGuard - the server's "could that really have happened?" checks.
--
-- The client drives its own car (server-driven cars feel awful), so the server
-- follows where the car is and refuses claims that do not fit: a coin far from
-- the car, progress faster than the car can go, a finish from halfway round.

local GameConfig = require("../Config/GameConfig")
local Layout = require("./Layout")
local Levels = require("../Config/Levels")
local Track = require("./Track")

local T = GameConfig.Trust

local RunGuard = {}

export type Guard = { s: number, seenAt: number }

function RunGuard.new(): Guard
	return { s = GameConfig.Race.StartS, seenAt = 0 }
end

--- Furthest along the course any honest car could be after `elapsed` seconds.
function RunGuard.furthest(level: Levels.Level, track: Track.Track, elapsed: number): number
	local boosted = #level.boosts * GameConfig.Car.BoostExtra * (GameConfig.Car.BoostSeconds + 1)
	local studs = math.max(elapsed, 0) * level.maxSpeed * T.SpeedSlack + boosted + T.StartSlack
	return math.min(track.totalS, studs)
end

--- Follow the car. Position the server sees it at, `elapsed` seconds into the run.
function RunGuard.follow(
	guard: Guard,
	level: Levels.Level,
	track: Track.Track,
	x: number,
	z: number,
	elapsed: number
)
	local since = math.max(0, elapsed - guard.seenAt)
	guard.seenAt = math.max(guard.seenAt, elapsed)
	local window = 96 + since * (level.maxSpeed + GameConfig.Car.BoostExtra)
	local s, d = Track.project(track, x, z, guard.s, window)
	-- Off the course entirely (or in the run-off of another stretch): ignore it.
	if math.abs(d) > level.halfWidth + level.shoulder + 20 then
		return
	end
	if s <= RunGuard.furthest(level, track, elapsed) then
		guard.s = s
	end
end

function RunGuard.allowsCoin(guard: Guard, layout: Layout.Layout, coinId: number): boolean
	local coin = layout.coins[coinId]
	if not coin then
		return false
	end
	return coin.s <= guard.s + T.AheadStuds and coin.s >= guard.s - T.BehindStuds
end

--- Returns the time to score, or nil if the finish is not believable.
function RunGuard.finishTime(
	guard: Guard,
	level: Levels.Level,
	track: Track.Track,
	claimed: number,
	elapsed: number
): number?
	if claimed ~= claimed or claimed <= 0 then
		return nil
	end
	-- Level 1's loop ends where it began, so "near the finish" means distance
	-- driven, never distance in the world.
	if guard.s < track.finishS - T.AheadStuds * 2 then
		return nil
	end
	local time = math.clamp(claimed, elapsed - T.FinishClockSeconds, elapsed + 0.25)
	if RunGuard.furthest(level, track, time) < track.finishS then
		return nil
	end
	return time
end

return RunGuard
