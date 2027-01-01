--!strict
-- GameConfig - every number that is the same on all six levels.
-- Anything that makes one level harder than another lives in Levels.luau.

local GameConfig = {
	Car = {
		Radius = 3.4, -- hit circle, studs
		RideHeight = 1.9, -- road to the middle of the chassis
		Accel = 62,
		Brake = 105,
		Coast = 16, -- speed lost per second with no throttle
		ReverseSpeed = 26,
		TurnRate = 2.5, -- radians per second at low speed
		TurnFade = 150, -- speed at which the turn rate has halved
		WheelSpeed = 7.5, -- how fast the wheel follows the stick (higher = twitchier)
		Grip = 6.5,
		DriftGrip = 2.6, -- grip while the drift button is held
		DriftTurn = 1.35, -- extra turning while drifting
		SlickGrip = 1.5,
		SlickTurn = 0.6,
		SlickSpeed = 0.72, -- share of top speed on oil, mud or soft sand
		ShoulderSpeed = 0.62, -- share of top speed off the road
		KeepSpeed = 0.72, -- share of the speed lost to sliding that is handed back
		Gravity = 95,
		JumpSpeed = 40, -- upward studs per second off a ramp at top speed
		BoostExtra = 42,
		BoostSeconds = 1.3,
		SlickSeconds = 0.45, -- how long a slick keeps hold after you leave it
		HitSpeed = 0.3, -- share of speed kept after hitting an obstacle
		HitSafeSeconds = 1.5, -- cannot be hit again for this long
	},
	Coins = {
		Reach = 6.5, -- pick-up distance beyond the middle of the car
		ReachUp = 7.5,
		Spacing = 17,
		LineChance = 0.78, -- how many gaps between rows get a line of coins
		ShinyChance = 0.3, -- how many rows hide a big shiny next to an obstacle
		ShinyValue = 5,
		AirCoins = 5, -- coins above each ramp
	},
	Score = {
		PerCoin = 10,
		StreakStep = 15, -- coins in a row, without a hit, for the next multiplier
		MaxMultiplier = 4,
		HitPenalty = 50,
		PerSecond = 25, -- for each second under par
		CleanBonus = 500, -- finishing without hitting anything
	},
	Race = {
		StartS = 26, -- where the car waits, studs past the start line
		CountdownSeconds = 3.5,
		FirstRow = 320, -- no obstacles before this
		LastRow = 130, -- or this close to the finish
		TimeLimit = 300, -- the server closes a run after this many seconds
	},
	-- How far the server lets a client's claims drift from what it can see.
	Trust = {
		AheadStuds = 90,
		BehindStuds = 420,
		SpeedSlack = 1.12,
		StartSlack = 120,
		FinishClockSeconds = 1.5,
	},
	Data = {
		Store = "MagpyeSave_v1",
		Board = "MagpyeTop_v1_",
		AutosaveSeconds = 90,
		BoardSeconds = 60,
		BoardSize = 10,
	},
}

return GameConfig
