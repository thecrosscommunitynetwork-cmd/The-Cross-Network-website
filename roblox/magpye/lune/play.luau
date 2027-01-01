-- play - a whole session of Magpye, played by a bot through the REAL client and
-- server scripts in the built Magpye.rbxl (see lune/Engine.luau).
--
--   lune run play          all six levels, plus everything that can go wrong
--   lune run play 3 4      just levels 3 to 4 (check.sh runs three of these at once)
--
-- This is the closest thing to pressing Play that works without Roblox Studio.

local process = require("@lune/process")
local roblox = require("@lune/roblox")

local Bot = require("./Bot")
local Engine = require("./Engine")
local Levels = require("../src/shared/Config/Levels")
local Track = require("../src/shared/Core/Track")

local Enum, Vector2, Vector3 = roblox.Enum, roblox.Vector2, roblox.Vector3
local failures = 0
local function check(ok: any, words: string)
	if ok then
		print(`  ok    {words}`)
	else
		failures += 1
		print(`  FAIL  {words}`)
	end
end

local function quiet(words: string)
	check(#Engine.problems == 0, words)
	for index, text in Engine.problems do
		if index <= 4 then
			print(`        {text}`)
		end
	end
	table.clear(Engine.problems)
end

local first, last = tonumber(process.args[1]) or 1, tonumber(process.args[2]) or #Levels

Engine.open("Magpye.rbxl")
if first > 1 then
	-- Somebody who has already got this far.
	local best = {}
	for id = 1, first - 1 do
		best[tostring(id)] = { score = 1, stars = 1, time = 100 }
	end
	Engine.storage["MagpyeSave_v1"] = { Player_101 = { version = 1, coins = 10, best = best } }
end
-- Somebody else's score, already on the level 1 board.
Engine.storage["MagpyeTop_v1_1"] = { ["555"] = 4321 }
Engine.startServer()
local ava = Engine.join("Ava", 101)
Engine.startClient(ava)

local client = Engine.game.StarterPlayer.StarterPlayerScripts.Client
local server = Engine.game.ServerScriptService.Server
local input = Engine.game:GetService("UserInputService")
local space = Engine.game:GetService("Workspace")
local function look(): (string, any, any)
	local game = Engine.module("client", client.Controllers.Game)
	if type(game) ~= "table" then
		return "loading", nil, nil
	end
	return game.debug()
end
local function screen(name: string): any
	return ava.PlayerGui:FindFirstChild(name)
end
local function find(gui: string, name: string): any
	return screen(gui):FindFirstChild(name, true)
end
local function press(gui: string, name: string)
	local button = find(gui, name)
	assert(button, `no button called {name} on {gui}`)
	assert(button.Visible and screen(gui).Enabled, `{name} cannot be seen, so nobody could press it`)
	Engine.signal(button, "Activated"):fire()
end
local function savedBest(levelId: number): any
	local save = Engine.module("server", server.Services.DataService).get(ava)
	return save.best[tostring(levelId)]
end

-- Drive with whichever device is under test, the way a person would: keys are on
-- or off, a stick is anything between, a pad is held by a finger.
local fingers = {}
local function useDevice(kind: "keys" | "stick" | "touch")
	input.PreferredInput = if kind == "touch"
		then Enum.PreferredInput.Touch
		elseif kind == "stick" then Enum.PreferredInput.Gamepad
		else Enum.PreferredInput.KeyboardAndMouse
	input.GamepadEnabled = kind == "stick"
	Engine.gamepad = {}
	table.clear(Engine.keys)
end
local function hold(pad: string, on: boolean)
	if on and not fingers[pad] then
		fingers[pad] = { UserInputType = Enum.UserInputType.Touch }
		Engine.signal(screen("TouchPads"):FindFirstChild(pad), "InputBegan"):fire(fingers[pad])
	elseif not on and fingers[pad] then
		Engine.signal(input, "InputEnded"):fire(fingers[pad], false)
		fingers[pad] = nil
	end
end
local function apply(kind: string, want: any)
	if kind == "stick" then
		local x = want.steer
		Engine.gamepad = {
			{
				KeyCode = Enum.KeyCode.Thumbstick1,
				Position = Vector3.new(
					if x == 0 then 0 else math.sign(x) * (0.18 + math.abs(x) * 0.82),
					0,
					0
				),
				UserInputState = Enum.UserInputState.Change,
			},
			{
				KeyCode = Enum.KeyCode.ButtonR2,
				Position = Vector3.new(0, 0, want.throttle),
				UserInputState = Enum.UserInputState.Change,
			},
			{
				KeyCode = Enum.KeyCode.ButtonL2,
				Position = Vector3.new(0, 0, if want.brake then 1 else 0),
				UserInputState = Enum.UserInputState.Change,
			},
			{
				KeyCode = Enum.KeyCode.ButtonA,
				Position = Vector3.zero,
				UserInputState = if want.drift then Enum.UserInputState.Begin else Enum.UserInputState.End,
			},
		}
	elseif kind == "touch" then
		hold("Left", want.steer < -0.3)
		hold("Right", want.steer > 0.3)
		hold("Brake", want.brake)
		hold("Drift", want.drift)
	else
		Engine.keys.W = want.throttle > 0
		Engine.keys.A = want.steer < -0.3
		Engine.keys.D = want.steer > 0.3
		Engine.keys.S = want.brake
		Engine.keys.Space = want.drift
	end
end

-- Things that must be true on every single frame of a race.
local trouble: { [string]: number } = {}
local function note(what: string)
	trouble[what] = (trouble[what] or 0) + 1
end
local function lowest(model: any): number
	local low = math.huge
	for _, item in model:GetDescendants() do
		if item:IsA("BasePart") then
			local cf, half = Engine.placeOf(item), item.Size / 2
			local along = math.abs(cf.RightVector.Y)
			local down = along * half.X
				+ math.abs(cf.UpVector.Y) * half.Y
				+ math.abs(cf.LookVector.Y) * half.Z
			local shape = if item.ClassName == "Part" then item.Shape.Name else "Block"
			if shape == "Ball" then
				down = half.X
			elseif shape == "Cylinder" then
				down = along * half.X + half.Y * math.sqrt(math.max(0, 1 - along * along))
			end
			low = math.min(low, cf.Position.Y - down)
		end
	end
	return low
end
local function watch(run: any, world: any, frame: number)
	local cam = space.CurrentCamera.CFrame.Position
	local car = run.car
	local away = (cam - Vector3.new(car.x, car.y, car.z)).Magnitude
	if away > 60 or away < 8 then
		note(`camera {math.round(away)} studs from the car`)
	end
	if cam.Y < car.y + 3 then
		note("camera near the ground")
	end
	if frame % 20 == 0 then
		for _, prop in world.movers do
			if not prop.gone and math.abs(prop.obstacle.s - car.s) < 300 then
				local road = Track.surface(world.track, prop.obstacle.s)
				local low = lowest(prop.model) - road
				if low < -1.2 then
					note(`{prop.obstacle.kind} sunk into the road`)
				elseif low > 7 then
					note(`{prop.obstacle.kind} floating`)
				end
			end
		end
	end
end

local function race(kind: any, skill: any, seed: number): boolean
	local ready = Engine.untilTrue(20, function()
		return look() == "race"
	end)
	if not ready then
		check(false, `race began (stuck at "{look()}": {find("Menu", "Notice").Text})`)
		return false
	end
	local driver = Bot.new(skill, seed)
	local frame = 0
	table.clear(trouble)
	local done = Engine.untilTrue(300, function()
		return look() ~= "race"
	end, function()
		local _, run, world = look()
		if run then
			apply(kind, Bot.drive(driver, run))
			frame += 1
			watch(run, world, frame)
		end
	end)
	apply(kind, { throttle = 0, steer = 0, brake = false, drift = false })
	return done
end

-- 1. ARRIVING -----------------------------------------------------------------

print("Arriving")
check(
	Engine.untilTrue(30, function()
		local _, _, world = look()
		return world ~= nil
	end),
	"the first course is built behind the menu"
)
Engine.run(1)
check(
	screen("Menu").Enabled and not screen("Hud").Enabled and not screen("Results").Enabled,
	"only the menu shows"
)
check(find("Menu", "RowName1").Text == "1.  Racer555", "the top ten shows an older score")
if first == 1 then
	check(
		find("Menu", "Level2").Shade.Visible and not find("Menu", "Level1").Shade.Visible,
		"level 2 starts locked"
	)
	Engine.signal(find("Menu", "Level2"), "Activated"):fire()
	Engine.signal(find("Menu", "Play"), "Activated"):fire()
	Engine.run(0.5)
	check(look() == "menu", "a locked level does not start from the menu")
	Engine.fireAs(ava, "StartRun", 2)
	Engine.run(0.5)
	check(string.find(find("Menu", "Notice").Text, "level 1") ~= nil, "and the server refuses it too")
end
quiet("no errors so far")

-- 2. EVERY LEVEL --------------------------------------------------------------

local devices = { "keys", "stick", "touch", "stick", "keys", "stick" }
for levelId = first, last do
	local level = Levels[levelId]
	local device = devices[levelId]
	print(`Level {levelId}, {level.name} ({device})`)
	useDevice(device :: any)
	if levelId == first then
		Engine.signal(find("Menu", `Level{levelId}`), "Activated"):fire()
		Engine.run(0.5)
		press("Menu", "Play")
	else
		press("Results", "Next")
	end
	if not race(device, Bot.Expert, levelId) then
		check(false, "reached the finish")
		break
	end
	local _, run, world = look()
	check(run.finished, `finished in {string.format("%.1f", run.time)}s with {run.ledger.hits} hits`)
	for what, times in trouble do
		check(false, `{what} ({times} frames)`)
	end
	Engine.run(1.5)
	local best = savedBest(levelId)
	check(screen("Results").Enabled and not screen("Hud").Enabled, "the results show")
	check(
		best and best.score >= run.ledger.points and best.stars >= 1,
		`the server scored it: {if best then best.score else "nothing"} points, {if best
			then best.stars
			else 0} stars`
	)
	check(
		best
			and find("Results", "Score").Text
				== string.gsub(
					string.reverse(string.gsub(string.reverse(tostring(best.score)), "(%d%d%d)", "%1,")),
					"^,",
					""
				),
		"the screen shows the server's score"
	)
	local coinsTaken = string.match(find("Results", "CoinsLabel").Text, "^%d+")
	check(tonumber(coinsTaken) == run.ledger.coins, `the server agreed on all {run.ledger.coins} coins`)
	check(
		find("Results", "Next").Visible == (levelId < 6),
		if levelId < 6 then "the next level opened" else "no level after the last"
	)
	local parts = #world.folder:GetDescendants()
	check(parts < 16000, `{parts} parts in the course`)
	quiet("no errors")
end

local function finishUp()
	print(if failures == 0 then "play-through passed" else `{failures} FAILED`)
	process.exit(if failures == 0 then 0 else 1)
end
if first > 1 then
	finishUp()
end

-- 3. HAVING ANOTHER GO --------------------------------------------------------

print("Another go")
useDevice("keys")
press("Results", "Retry")
Engine.untilTrue(10, function()
	return look() == "race"
end)
local _, rerun, world = look()
check(rerun and rerun.ledger.coins == 0 and rerun.time < 1, "RACE AGAIN starts clean")
local hidden = 0
for _, item in world.coins do
	hidden += if item.part.Transparency > 0 then 1 else 0
end
check(hidden == 0, "every coin is back")
Engine.keys.W, Engine.keys.D = true, true
Engine.run(4)
check(rerun.car.d > 0, "holding D steers right")
Engine.signal(input, "InputBegan")
	:fire({ KeyCode = Enum.KeyCode.R, UserInputType = Enum.UserInputType.Keyboard }, false)
check(math.abs(rerun.car.d) <= 8 and rerun.car.speed == 0, "R puts the car back on the road")
table.clear(Engine.keys)
press("Hud", "Leave")
Engine.run(1)
check(look() == "menu" and #space.Cars:GetChildren() == 0, "LEAVE goes to the menu and clears the car away")
quiet("no errors")

-- 4. OTHER PEOPLE, AND CHEATS -------------------------------------------------

print("Other people, and cheats")
local ben = Engine.join("Ben", 202)
Engine.run(1)
Engine.fireAs(ben, "StartRun", 1)
Engine.signal(find("Menu", "Level1"), "Activated"):fire()
Engine.run(1)
press("Menu", "Play")
Engine.run(1)
local benCar = space.Cars:FindFirstChild("Car_Ben")
check(benCar and benCar.Chassis.LocalTransparencyModifier > 0.3, "another racer's car is see-through")
check(
	benCar and (benCar.Root.Position - space.Cars.Car_Ava.Root.Position).Magnitude > 4,
	"two racers start side by side"
)
Engine.run(4)
local races = Engine.module("server", server.Services.DataService)
for coin = 1, 400 do
	Engine.fireAs(ben, "Coin", 1, coin) -- a run that is not his
end
for _, junk in { 0 / 0, math.huge, -1, "x", {}, true } :: { any } do
	Engine.fireAs(ben, "StartRun", junk)
	Engine.fireAs(ben, "Coin", junk, junk)
	Engine.fireAs(ben, "Hit", junk, junk)
	Engine.fireAs(ben, "Finish", junk, junk)
	Engine.fireAs(ben, "WantBoard", junk)
end
for id = 1, 40 do
	for coin = 1, 400 do
		Engine.fireAs(ben, "Coin", id, coin)
	end
	Engine.fireAs(ben, "Finish", id, 1)
end
Engine.run(1)
check(
	next(races.get(ben).best) == nil and races.get(ben).coins == 0,
	"claiming coins and a finish from the start line gets nothing"
)
Engine.leave(ben)
Engine.run(1)
check(not space.Cars:FindFirstChild("Car_Ben"), "his car goes when he leaves")
quiet("no errors")

print("Avatar reset in the middle of a run")
Engine.removeCharacter(ava)
Engine.run(0.5)
check(
	look() == "menu" and string.find(find("Menu", "Notice").Text, "reset") ~= nil,
	"back to the menu, and told why"
)
Engine.addCharacter(ava)
Engine.run(1)
press("Menu", "Play")
check(
	Engine.untilTrue(10, function()
		return look() == "race"
	end),
	"and can race again"
)
press("Hud", "Leave")
Engine.run(1)
quiet("no errors")

-- 5. SAVING -------------------------------------------------------------------

print("Saving")
local before = races.get(ava).coins
Engine.leave(ava)
Engine.run(1)
local stored = Engine.storage.MagpyeSave_v1.Player_101
check(
	stored and stored.coins == before and stored.best[tostring(last)] ~= nil,
	"everything is stored on leaving"
)
ava.Parent = Engine.game:GetService("Players")
Engine.signal(Engine.game:GetService("Players"), "PlayerAdded"):fire(ava)
Engine.run(1)
check(savedBest(last) ~= nil and races.get(ava).coins == before, "and is back on joining again")
quiet("no errors")

Engine.storeDown = true
local cass = Engine.join("Cass", 303)
Engine.run(20)
Engine.fireAs(cass, "StartRun", 1)
Engine.run(1)
check(space.Cars:FindFirstChild("Car_Cass"), "with the store down you can still play")
check(#Engine.problems > 0, "and the server says so in the log")
table.clear(Engine.problems)
Engine.leave(cass)
Engine.storeDown = false
Engine.run(1)
table.clear(Engine.problems)

print("Sounds played")
local names = {}
for name, times in Engine.playing do
	table.insert(names, `{name} {times}`)
end
table.sort(names)
print(`        {table.concat(names, ", ")}`)
finishUp()
