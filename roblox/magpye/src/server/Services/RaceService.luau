--!strict
-- RaceService - starts runs, follows each car, and decides every score.
--
-- The client says "I touched coin 41" and this asks whether it could have. It
-- keeps its own RunLedger and only that one is ever saved.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage.Shared
local BoardService = require(script.Parent.BoardService)
local CarBuilder = require(Shared.CarBuilder)
local Config = require(Shared.Config.GameConfig)
local DataService = require(script.Parent.DataService)
local Layout = require(Shared.Core.Layout)
local Levels = require(Shared.Config.Levels)
local Net = require(Shared.Net)
local RunGuard = require(Shared.Core.RunGuard)
local RunLedger = require(Shared.Core.RunLedger)
local SaveData = require(Shared.Core.SaveData)
local SpawnService = require(script.Parent.SpawnService)
local Track = require(Shared.Core.Track)

local RaceService = {}

type Run = {
	id: number,
	level: Levels.Level,
	track: Track.Track,
	layout: Layout.Layout,
	ledger: RunLedger.Ledger,
	guard: RunGuard.Guard,
	car: Model,
	root: BasePart,
	startAt: number,
}

local runs: { [Player]: Run } = {}
local starting: { [Player]: boolean } = {}
local built: { [number]: { track: Track.Track, layout: Layout.Layout } } = {}
local nextRunId = 0
local carFolder: Folder

local function course(level: Levels.Level): (Track.Track, Layout.Layout)
	local held = built[level.id]
	if not held then
		local track = Track.build(level)
		held = { track = track, layout = Layout.build(level, track) }
		built[level.id] = held
	end
	return held.track, held.layout
end

local function endRun(player: Player)
	local run = runs[player]
	if not run then
		return
	end
	runs[player] = nil
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if humanoid then
		humanoid.Sit = false
	end
	run.car:Destroy()
	if character and character.PrimaryPart then
		character:PivotTo(
			CFrame.new(SpawnService.POSITION + Vector3.new(math.random(-20, 20), 5, math.random(-20, 20)))
		)
	end
end

--- Side-by-side start positions, so racers on the same level do not overlap.
local function laneFor(level: Levels.Level): number
	local used = 0
	for _, run in runs do
		if run.level.id == level.id then
			used += 1
		end
	end
	local lanes = { 0, -10, 10, -5, 5 }
	return lanes[used % #lanes + 1]
end

local function startRun(player: Player, levelId: unknown)
	if type(levelId) ~= "number" or not Levels[levelId] or starting[player] then
		return
	end
	local level = Levels[levelId]
	local save = DataService.get(player)
	if not save then
		Net.get("RunRefused"):FireClient(player, "Still loading your save. Try again in a moment.")
		return
	end
	if not SaveData.isUnlocked(save, level.id) then
		Net.get("RunRefused"):FireClient(player, `Get a star on level {level.id - 1} to open this one.`)
		return
	end
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not character or not humanoid or humanoid.Health <= 0 then
		Net.get("RunRefused"):FireClient(player, "Your avatar is still loading. Try again in a moment.")
		return
	end

	starting[player] = true
	endRun(player)
	local track, layout = course(level)
	local lane = laneFor(level)
	local x, y, z, heading = Track.toWorld(track, Config.Race.StartS, lane)
	local car = CarBuilder.build(player.Name)
	local root = car.PrimaryPart :: BasePart
	car:SetAttribute("LevelId", level.id)
	car:SetAttribute("UserId", player.UserId)
	car:PivotTo(CFrame.new(x, y + Config.Car.RideHeight, z) * CFrame.Angles(0, heading, 0))
	root.Anchored = true
	car.Parent = carFolder

	local seat = car:FindFirstChild("DriverSeat")
	if seat and seat:IsA("Seat") then
		seat:Sit(humanoid)
	end
	task.wait(0.15) -- let the seat weld appear before the car is let go

	starting[player] = nil
	if player.Parent ~= Players or not car.Parent then
		car:Destroy()
		return
	end

	-- Hold the car up until its driver's first frame takes over, then hand it over.
	local lift = root:FindFirstChild("Lift")
	if lift and lift:IsA("VectorForce") then
		lift.Force = Vector3.new(0, root.AssemblyMass * Workspace.Gravity, 0)
	end
	root.Anchored = false
	if root:CanSetNetworkOwnership() then
		root:SetNetworkOwner(player)
	end

	nextRunId += 1
	local startAt = Workspace:GetServerTimeNow() + Config.Race.CountdownSeconds
	runs[player] = {
		id = nextRunId,
		level = level,
		track = track,
		layout = layout,
		ledger = RunLedger.new(),
		guard = RunGuard.new(),
		car = car,
		root = root,
		startAt = startAt,
	}
	Net.get("RunReady"):FireClient(player, nextRunId, level.id, car, startAt, lane)
end

local function runFor(player: Player, runId: unknown): (Run?, number)
	local run = runs[player]
	if not run or run.id ~= runId or run.ledger.finished then
		return nil, 0
	end
	return run, Workspace:GetServerTimeNow() - run.startAt
end

local function follow(run: Run, elapsed: number)
	local at = run.root.Position
	RunGuard.follow(run.guard, run.level, run.track, at.X, at.Z, elapsed)
end

local function finish(player: Player, runId: unknown, claimed: unknown)
	local run, elapsed = runFor(player, runId)
	if not run or type(claimed) ~= "number" then
		return
	end
	follow(run, elapsed)
	local time = RunGuard.finishTime(run.guard, run.level, run.track, claimed, elapsed)
	local save = DataService.get(player)
	if not time or not save then
		-- Shown rather than swallowed: a finish that silently does nothing is the
		-- worst thing that can happen to an honest player on a bad connection.
		Net.get("RunRefused")
			:FireClient(player, "Your connection dropped out, so that run could not be scored.")
		endRun(player)
		return
	end

	local result = RunLedger.finish(run.ledger, run.level, time)
	local before = SaveData.bestFor(save, run.level.id)
	local previousBest = if before then before.score else 0
	local nextId = run.level.id + 1
	local nextWasOpen = SaveData.isUnlocked(save, nextId)
	local isHighScore =
		SaveData.record(save, run.level.id, result.score, result.stars, result.time, result.coins)
	local opened = if Levels[nextId]
			and not nextWasOpen
			and SaveData.isUnlocked(save, nextId)
		then nextId
		else nil
	DataService.changed(player)
	Net.get("RunResult"):FireClient(player, run.id, result, isHighScore, previousBest, opened)
	if isHighScore then
		BoardService.submit(player, run.level.id, result.score)
	end
end

function RaceService.start()
	carFolder = Instance.new("Folder")
	carFolder.Name = "Cars"
	carFolder.Parent = Workspace

	Net.get("StartRun").OnServerEvent:Connect(startRun)
	Net.get("Finish").OnServerEvent:Connect(finish)
	Net.get("LeaveRun").OnServerEvent:Connect(function(player)
		endRun(player)
	end)
	Net.get("Coin").OnServerEvent:Connect(function(player, runId: unknown, coinId: unknown)
		local run, elapsed = runFor(player, runId)
		if run and type(coinId) == "number" and elapsed > 0 then
			follow(run, elapsed)
			if RunGuard.allowsCoin(run.guard, run.layout, coinId) then
				RunLedger.coin(run.ledger, run.layout, coinId)
			end
		end
	end)
	Net.get("Hit").OnServerEvent:Connect(function(player, runId: unknown, obstacleId: unknown)
		local run = runFor(player, runId)
		if run and type(obstacleId) == "number" then
			RunLedger.hit(run.ledger, run.layout, obstacleId)
		end
	end)

	local sinceFollow = 0
	RunService.Heartbeat:Connect(function(dt)
		sinceFollow += dt
		if sinceFollow < 0.1 then
			return
		end
		sinceFollow = 0
		local now = Workspace:GetServerTimeNow()
		for player, run in runs do
			local elapsed = now - run.startAt
			if not run.root.Parent or elapsed > Config.Race.TimeLimit then
				endRun(player)
			elseif elapsed > 0 and not run.ledger.finished then
				follow(run, elapsed)
			end
		end
	end)

	local function onPlayer(player: Player)
		player.CharacterRemoving:Connect(function()
			if runs[player] then
				endRun(player)
				Net.get("RunRefused"):FireClient(player, "Your avatar reset, so the run ended.")
			end
		end)
	end
	Players.PlayerAdded:Connect(onPlayer)
	for _, player in Players:GetPlayers() do
		onPlayer(player)
	end
	Players.PlayerRemoving:Connect(function(player)
		endRun(player)
		starting[player] = nil
	end)
end

return RaceService
