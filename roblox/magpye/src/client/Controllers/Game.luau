--!strict
-- Game - the client's state machine: menu, countdown, race, results.
--
-- The car is simulated here with Core/RunSim the moment you touch a key, and the
-- pose is written onto the real car, which this client owns, so everyone else
-- sees it move too. Coins and hits are reported to the server, which decides.

local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage.Shared
local Root = script.Parent.Parent
local Audio = require(script.Parent.Audio)
local CarSim = require(Shared.Core.CarSim)
local Cars = require(script.Parent.Cars)
local Chase = require(script.Parent.Chase)
local Config = require(Shared.Config.GameConfig)
local Controls = require(script.Parent.Controls)
local Hud = require(Root.UI.Hud)
local Kit = require(Root.UI.Kit)
local LevelBuilder = require(Root.World.LevelBuilder)
local Levels = require(Shared.Config.Levels)
local Look = require(Root.World.Look)
local Menu = require(Root.UI.Menu)
local Net = require(Shared.Net)
local Obstacles = require(Shared.Config.Obstacles)
local Results = require(Root.UI.Results)
local RunLedger = require(Shared.Core.RunLedger)
local RunSim = require(Shared.Core.RunSim)
local SaveData = require(Shared.Core.SaveData)
local Sky = require(Root.World.Sky)

local Game = {}

type State = "menu" | "starting" | "countdown" | "race" | "finished"

local state: State = "menu"
local save: SaveData.Save = SaveData.new()
local world: LevelBuilder.World? = nil
local wantedLevel = 0
local buildToken = 0
local menuClock = 0
local lastCount = -1

local run: RunSim.Run? = nil
local runId = 0
local startAt = 0
local carRoot: BasePart? = nil
local askedAt = 0

local function setChat(on: boolean)
	-- The chat window sits where the score is, so it makes way while you drive.
	pcall(function()
		StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Chat, on)
	end)
end

--- Build a level, unless it is already there. Yields; the newest request wins.
local function showLevel(levelId: number): LevelBuilder.World?
	if world and world.level.id == levelId then
		return world
	end
	wantedLevel = levelId
	buildToken += 1
	local token = buildToken
	if world then
		world:destroy()
		world = nil
	end
	local level = Levels[levelId]
	Sky.apply(Look[level.biome])
	local built = LevelBuilder.build(level, function()
		return token ~= buildToken
	end)
	if built and token ~= buildToken then
		built:destroy()
		return nil
	end
	if built then
		world = built
		menuClock = 0
	end
	return built
end

local function goToMenu(notice: string?)
	state = "menu"
	run, carRoot = nil, nil
	Cars.mine.car = nil
	Controls.release()
	Results.hide()
	Hud.show(false)
	Menu.notice(notice or "")
	Menu.show(true, Controls.isGamepad())
	setChat(true)
	if world then
		world:reset()
		menuClock = 0
	end
end

local function leave()
	Net.get("LeaveRun"):FireServer()
	goToMenu()
end

local function recover()
	if state == "race" and run then
		CarSim.recover(run.car, run.track)
		Chase.cut(run.car)
	end
end

local function play(levelId: number)
	if state == "starting" or state == "countdown" or state == "race" then
		return
	end
	state = "starting"
	askedAt = 0 -- the clock on the server's answer starts once the course is built
	Results.hide()
	Menu.notice("Getting the track ready...")
	if not showLevel(levelId) then
		if state == "starting" then
			state = "menu"
		end
		return
	end
	if state ~= "starting" then
		return
	end
	askedAt = os.clock()
	Net.get("StartRun"):FireServer(levelId)
end

local function beginRun(id: number, levelId: number, model: Instance?, at: number, lane: number)
	if state ~= "starting" then
		-- Left before it was ready.
		Net.get("LeaveRun"):FireServer()
		return
	end
	local built = showLevel(levelId)
	local found = if model and model:IsA("Model") then model else nil
	local root = if found then found:WaitForChild("Root", 5) else nil
	if not built or not found or not root or not root:IsA("BasePart") then
		Net.get("LeaveRun"):FireServer()
		goToMenu("The car did not arrive. Try again.")
		return
	end
	built:reset()
	local fresh = RunSim.new(built.level, built.track, built.layout, lane)
	run, runId, startAt, carRoot = fresh, id, at, root
	Cars.mine.car = found
	Cars.mine.dustColor = built.look.dust
	lastCount = -1

	-- Space is drift, so it must not also make the avatar jump out of the seat.
	local character = Players.LocalPlayer.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if humanoid then
		humanoid:SetStateEnabled(Enum.HumanoidStateType.Jumping, false)
	end

	Controls.release()
	Chase.cut(fresh.car)
	Menu.show(false, false)
	setChat(false)
	local best = SaveData.bestFor(save, levelId)
	Hud.begin(fresh, if best then best.score else 0)
	Hud.show(true)
	state = "countdown"
end

--- Write the simulated pose onto the real car.
local function poseCar(current: RunSim.Run)
	local root = carRoot
	if not root or not root.Parent or root.Anchored then
		return
	end
	local sim = current.car
	local lift = RunSim.rampLift(current)
	local onRamp = if lift > 0 then 0.28 else 0
	local lean = -sim.wheel * math.clamp(sim.speed / 120, 0, 1) * 0.09 - sim.slide * 0.002
	root.CFrame = CFrame.new(sim.x, sim.y + lift + Config.Car.RideHeight, sim.z)
		* CFrame.Angles(0, sim.heading, 0)
		* CFrame.Angles(sim.pitch + onRamp, 0, 0)
		* CFrame.Angles(0, 0, lean)
	local sinH, cosH = math.sin(sim.heading), math.cos(sim.heading)
	root.AssemblyLinearVelocity = Vector3.new(
		-sinH * sim.speed + cosH * sim.slide,
		if sim.airborne then sim.climb else 0,
		-cosH * sim.speed - sinH * sim.slide
	)
	root.AssemblyAngularVelocity = Vector3.zero
end

local function handle(events: { RunSim.Event }, current: RunSim.Run, built: LevelBuilder.World)
	for _, event in events do
		if event.kind == "coin" then
			Net.get("Coin"):FireServer(runId, event.id)
			built:takeCoin(event.id)
			local coin = current.layout.coins[event.id]
			if coin.value > 1 then
				Audio.play("Shiny")
				Hud.pop(`BIG SHINY  +{event.points}`, Kit.Sky)
			else
				-- Each coin in a streak rings a little higher.
				Audio.play("Coin", 1 + math.min(current.ledger.streak, 30) * 0.015)
			end
			local multiplier = RunLedger.multiplier(current.ledger)
			if current.ledger.streak % Config.Score.StreakStep == 0 and multiplier > 1 then
				if current.ledger.streak < Config.Score.StreakStep * Config.Score.MaxMultiplier then
					Hud.pop(`STREAK  x{multiplier}`, Kit.Gold, 1)
				end
			end
		elseif event.kind == "hit" then
			Net.get("Hit"):FireServer(runId, event.id)
			local obstacle = current.layout.obstacles[event.id]
			local sinH, cosH = math.sin(current.car.heading), math.cos(current.car.heading)
			built:smash(event.id, Vector3.new(-sinH, 0, -cosH) * 70)
			Audio.play("Hit")
			Chase.bump(0.9)
			Hud.pop(`{string.upper(Obstacles[obstacle.kind].label)}!  -{Config.Score.HitPenalty}`, Kit.Red, 1)
		elseif event.kind == "boost" then
			Audio.play("Boost")
			Hud.pop("BOOST!", Kit.Sky)
		elseif event.kind == "slick" then
			Audio.play("Slick")
		elseif event.kind == "jump" then
			Audio.play("Jump")
		elseif event.kind == "land" then
			Audio.play("Land")
			Chase.bump(0.35)
		elseif event.kind == "finish" then
			state = "finished"
			Net.get("Finish"):FireServer(runId, current.time)
			Audio.play("Finish")
			Hud.pop("FINISH!", Kit.Gold, 2)
			Controls.release()
		end
	end
end

local function countdown()
	local left = startAt - Workspace:GetServerTimeNow()
	local number = math.ceil(left)
	if number ~= lastCount then
		lastCount = number
		if number >= 1 and number <= 3 then
			Hud.count(tostring(number), Hud.help())
			Audio.play("Count")
		elseif number > 3 then
			Hud.count("", Hud.help())
		end
	end
	if left <= 0 then
		state = "race"
		Hud.count("", "")
		Hud.pop("GO!", Kit.Green, 0.9)
		Audio.play("Go")
	end
end

local function simulate(dt: number)
	local current, built = run, world
	if not current or not built then
		return
	end
	if state == "countdown" then
		countdown()
	elseif state == "race" then
		handle(RunSim.step(current, Controls.read(), dt), current, built)
	elseif state == "finished" then
		-- Roll to a stop past the line.
		RunSim.step(current, { throttle = 0, steer = 0, brake = current.car.speed > 2, drift = false }, dt)
		if current.car.speed <= 2 then
			current.car.speed = 0
		end
	end
	poseCar(current)
end

local function render(dt: number)
	local built = world
	local current = run
	if current and built then
		local sim = current.car
		local where = Vector3.new(sim.x, sim.y + RunSim.rampLift(current), sim.z)
		Chase.follow(sim, where, current.level.maxSpeed, dt)
		built:update(dt, current.time, sim.s)
		Hud.update(current, dt)
		local quick = math.clamp(sim.speed / current.level.maxSpeed, 0, 1.3)
		Audio.loop("Wind", quick * 0.8, 0.8 + quick * 0.5)
		Audio.loop("Engine", if state == "finished" then 0 else 0.5 + quick * 0.5, 0.6 + quick * 1.1)
		local offRoad = math.abs(sim.d) > current.level.halfWidth or sim.slick > 0 or math.abs(sim.slide) > 16
		local dusty = if sim.airborne then 0 elseif offRoad then 1 else built.look.dustiness * 0.6
		Cars.mine.steer = sim.wheel
		Cars.mine.boosting = sim.boost > 0
		Cars.mine.dusty = dusty * math.clamp(sim.speed / 60, 0, 1)
	else
		Audio.loop("Wind", 0)
		Audio.loop("Engine", 0)
		if built then
			menuClock += dt
			Chase.flyOver(built.track, menuClock)
			local span = built.track.finishS - 300
			built:update(dt, menuClock, 60 + (menuClock * 46) % span)
		end
	end
	Audio.loop("Music", 1)
	Cars.update(dt)
end

function Game.start()
	Menu.build()
	Hud.build()
	Results.build()
	for _, kind in { Enum.CoreGuiType.Backpack, Enum.CoreGuiType.Health, Enum.CoreGuiType.PlayerList } do
		pcall(function()
			StarterGui:SetCoreGuiEnabled(kind, false)
		end)
	end
	pcall(function()
		GuiService.TouchControlsEnabled = false
	end)

	Menu.onSelect = function(levelId)
		Audio.play("Click")
		Net.get("WantBoard"):FireServer(levelId)
		wantedLevel = levelId
		-- Wait for the choice to settle, so flicking through cards stays quick.
		task.delay(0.3, function()
			if wantedLevel == levelId and state == "menu" then
				showLevel(levelId)
			end
		end)
	end
	Menu.onPlay = function(levelId)
		Audio.play("Click")
		play(levelId)
	end
	Hud.onLeave = leave
	Hud.onRecover = recover
	Results.onMenu = leave
	Results.onRetry = function()
		if run then
			play(run.level.id)
		end
	end
	Results.onNext = function()
		if run and Levels[run.level.id + 1] then
			local nextId = run.level.id + 1
			run, carRoot = nil, nil
			Net.get("LeaveRun"):FireServer()
			Hud.show(false)
			Menu.show(true, false)
			Menu.select(nextId)
			play(nextId)
		end
	end

	Net.get("Save").OnClientEvent:Connect(function(sent)
		save = SaveData.clean(sent)
		Menu.setSave(save)
	end)
	Net.get("Board").OnClientEvent:Connect(Menu.setBoard)
	Net.get("RunReady").OnClientEvent:Connect(beginRun)
	Net.get("RunRefused").OnClientEvent:Connect(function(reason: string)
		goToMenu(reason)
	end)
	Net.get("RunResult").OnClientEvent:Connect(
		function(
			id: number,
			result: RunLedger.Result,
			isHighScore: boolean,
			previousBest: number,
			opened: number?
		)
			local ended = run
			if id ~= runId or not ended then
				return
			end
			local levelId = ended.level.id
			Hud.show(false)
			Results.show(
				levelId,
				result,
				isHighScore,
				previousBest,
				opened,
				Levels[levelId + 1] ~= nil and SaveData.isUnlocked(save, levelId + 1),
				Controls.isGamepad()
			)
			Net.get("WantBoard"):FireServer(levelId)
		end
	)

	UserInputService.InputBegan:Connect(function(input, processed)
		if processed then
			return
		end
		if input.KeyCode == Enum.KeyCode.R or input.KeyCode == Enum.KeyCode.ButtonY then
			recover()
		elseif input.KeyCode == Enum.KeyCode.DPadDown and (state == "race" or state == "countdown") then
			leave()
		end
	end)

	RunService.PreSimulation:Connect(simulate)
	RunService.PreRender:Connect(render)
	task.spawn(function()
		while true do
			task.wait(1)
			if state == "starting" and askedAt > 0 and os.clock() - askedAt > 10 then
				askedAt = 0
				leave()
				Menu.notice("The server did not answer. Try again.")
			end
		end
	end)

	Menu.show(true, Controls.isGamepad())
	Net.get("Hello"):FireServer()
	Net.get("WantBoard"):FireServer(1)
	showLevel(1)
end

--- What is going on right now. Used by the automated play-through in lune/play.luau.
function Game.debug(): (State, RunSim.Run?, LevelBuilder.World?)
	return state, run, world
end

return Game
