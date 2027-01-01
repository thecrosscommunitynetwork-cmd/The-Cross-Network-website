--!strict
-- Hud - what you see while driving, plus the countdown and the touch pads.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local Controls = require(script.Parent.Parent.Controllers.Controls)
local Kit = require(script.Parent.Kit)
local RunLedger = require(ReplicatedStorage.Shared.Core.RunLedger)
local RunSim = require(ReplicatedStorage.Shared.Core.RunSim)
local Track = require(ReplicatedStorage.Shared.Core.Track)

local Hud = {}

Hud.onLeave = function() end
Hud.onRecover = function() end

local gui: ScreenGui
local pads: ScreenGui
local parts: { [string]: any } = {}
local mapDots: { any } = {}
local MAP = 150
local DOTS = 56
local mapScale, mapX, mapZ = 1, 0, 0
local best = 0
local beaten = false
local popClock = 0

local function chip(name: string, x: number, y: number, w: number, h: number, parent: Instance): any
	return Kit.panel(name, x, y, w, h, { BackgroundTransparency = 0.25, Parent = parent }, { Kit.corner(18) })
end

local function buildPads()
	pads = Kit.make("ScreenGui", {
		Name = "TouchPads",
		ResetOnSpawn = false,
		IgnoreGuiInset = true,
		DisplayOrder = 6,
		Enabled = false,
	})
	-- Sized from the screen itself, not the scaled canvas, so thumbs always reach.
	local function pad(
		name: string,
		words: string,
		anchorX: number,
		x: UDim,
		y: UDim,
		size: number,
		color: Color3
	)
		local button = Kit.make("TextButton", {
			Name = name,
			AnchorPoint = Vector2.new(anchorX, 1),
			Position = UDim2.new(x.Scale, x.Offset, y.Scale, y.Offset),
			Size = UDim2.fromScale(size, size),
			SizeConstraint = Enum.SizeConstraint.RelativeYY,
			BackgroundColor3 = color,
			BackgroundTransparency = 0.45,
			AutoButtonColor = false,
			Font = Kit.Title,
			Text = words,
			TextScaled = true,
			TextColor3 = Kit.White,
			Parent = pads,
		}, {
			Kit.make("UICorner", { CornerRadius = UDim.new(0.5, 0) }),
			Kit.stroke(Kit.White, 2, 0.55), -- so the dark pads show on a dark road
			Kit.make("UIPadding", {
				PaddingTop = UDim.new(0.26, 0),
				PaddingBottom = UDim.new(0.26, 0),
				PaddingLeft = UDim.new(0.14, 0),
				PaddingRight = UDim.new(0.14, 0),
			}),
		})
		local key = string.lower(name)
		local touch = Controls.touch :: any
		local finger: InputObject? = nil
		button.InputBegan:Connect(function(input: InputObject)
			if input.UserInputType == Enum.UserInputType.Touch then
				finger = input
				touch[key] = true
				button.BackgroundTransparency = 0.15
			end
		end)
		-- Matched by finger, so sliding off the pad still lets go of it.
		UserInputService.InputEnded:Connect(function(input: InputObject)
			if input == finger then
				finger = nil
				touch[key] = false
				button.BackgroundTransparency = 0.45
			end
		end)
	end
	local bottom = UDim.new(1, -26)
	pad("Left", "<", 0, UDim.new(0.02, 8), bottom, 0.24, Kit.Ink)
	pad("Right", ">", 0, UDim.new(0.17, 8), bottom, 0.24, Kit.Ink)
	pad("Drift", "DRIFT", 1, UDim.new(0.98, -8), bottom, 0.24, Kit.Gold)
	pad("Brake", "BRAKE", 1, UDim.new(0.84, -8), bottom, 0.19, Kit.Red)
	pads.Parent = gui.Parent
end

function Hud.build()
	local canvas
	gui, canvas = Kit.screen("Hud", 5, true)

	local score = chip("ScoreChip", 24, 12, 262, 114, canvas)
	Kit.text("ScoreLabel", 20, 9, 160, 20, 19, {
		Text = "SCORE",
		Font = Kit.Body,
		TextColor3 = Kit.Mist,
		Parent = score,
	})
	parts.Score = Kit.text("Score", 20, 28, 222, 44, 42, { Text = "0", Parent = score })
	parts.Coin = Kit.make("Frame", {
		Name = "CoinIcon",
		Position = UDim2.fromOffset(20, 78),
		Size = UDim2.fromOffset(24, 24),
		BackgroundColor3 = Kit.Gold,
		BorderSizePixel = 0,
		Parent = score,
	}, { Kit.corner(12) })
	parts.Coins = Kit.text("Coins", 52, 76, 90, 28, 26, { Text = "0", TextColor3 = Kit.Gold, Parent = score })
	parts.Multi = Kit.text("Multiplier", 150, 76, 92, 28, 26, {
		TextColor3 = Kit.Sky,
		TextXAlignment = Enum.TextXAlignment.Right,
		Parent = score,
	})

	local clock = chip("ClockChip", 0, 12, 300, 78, canvas)
	clock.AnchorPoint = Vector2.new(0.5, 0)
	clock.Position = UDim2.new(0.5, 0, 0, 12)
	parts.Clock = Kit.text("Clock", 20, 8, 260, 40, 38, {
		Text = "0:00.0",
		TextXAlignment = Enum.TextXAlignment.Center,
		Parent = clock,
	})
	local bar = Kit.panel(
		"Bar",
		20,
		54,
		260,
		12,
		{ BackgroundColor3 = Kit.Slate, Parent = clock },
		{ Kit.corner(6) }
	)
	parts.Bar = Kit.make("Frame", {
		Name = "Fill",
		Size = UDim2.fromScale(0, 1),
		BackgroundColor3 = Kit.Gold,
		BorderSizePixel = 0,
		Parent = bar,
	}, { Kit.corner(6) })

	local right = chip("BestChip", 0, 12, 210, 242, canvas)
	right.AnchorPoint = Vector2.new(1, 0)
	right.Position = UDim2.new(1, -24, 0, 12)
	Kit.text("BestLabel", 18, 9, 174, 20, 19, {
		Text = "HIGH SCORE",
		Font = Kit.Body,
		TextColor3 = Kit.Mist,
		Parent = right,
	})
	parts.Best = Kit.text("Best", 18, 30, 174, 34, 30, { TextColor3 = Kit.Gold, Parent = right })
	local map = Kit.panel("Map", 30, 76, MAP, MAP, { BackgroundTransparency = 1, Parent = right })
	for index = 1, DOTS do
		mapDots[index] = Kit.panel(`Dot{index}`, 0, 0, 5, 5, {
			AnchorPoint = Vector2.new(0.5, 0.5),
			BackgroundColor3 = Kit.Mist,
			Parent = map,
		}, { Kit.corner(3) })
	end
	parts.MapCar = Kit.panel("Car", 0, 0, 13, 13, {
		AnchorPoint = Vector2.new(0.5, 0.5),
		BackgroundColor3 = Kit.Gold,
		ZIndex = 3,
		Parent = map,
	}, { Kit.corner(7), Kit.stroke(Kit.Ink, 2) })

	parts.Pop = Kit.text("Pop", 0, 0, 600, 62, 54, {
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, 108),
		TextXAlignment = Enum.TextXAlignment.Center,
		TextTransparency = 1,
		TextStrokeTransparency = 1,
		Parent = canvas,
	})
	parts.Count = Kit.text("Count", 0, 0, 400, 190, 180, {
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, 168),
		TextXAlignment = Enum.TextXAlignment.Center,
		TextStrokeTransparency = 0.5,
		Parent = canvas,
	})
	parts.Help = Kit.text("Help", 0, 0, 800, 30, 24, {
		AnchorPoint = Vector2.new(0.5, 0),
		Position = UDim2.new(0.5, 0, 0, 362),
		Font = Kit.Body,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextStrokeTransparency = 0.5,
		Parent = canvas,
	})
	parts.Speed = Kit.text("Speed", 0, 0, 210, 52, 48, {
		AnchorPoint = Vector2.new(1, 1),
		Position = UDim2.new(1, -24, 1, -14),
		TextXAlignment = Enum.TextXAlignment.Right,
		TextStrokeTransparency = 0.6,
		Parent = canvas,
	})
	parts.Leave = Kit.button("Leave", "LEAVE", 24, 138, 124, 62, Kit.Slate, function()
		Hud.onLeave()
	end)
	parts.Leave.Parent = canvas
	-- Stuck on a phone? There is no R key, so there is a button.
	parts.Reset = Kit.button("Reset", "RESET", 162, 138, 124, 62, Kit.Slate, function()
		Hud.onRecover()
	end)
	parts.Reset.Parent = canvas
	buildPads()
end

--- Set up for a run: the best to beat and a map of the course.
function Hud.begin(run: RunSim.Run, highScore: number)
	best = highScore
	beaten = false
	popClock = 0
	parts.Pop.TextTransparency = 1
	parts.Best.Text = if best > 0 then Kit.number(best) else "Set one!"
	parts.Best.TextColor3 = Kit.Gold
	local track = run.track
	local last = math.floor(track.finishS / 8)
	local minX, maxX = Track.range(track.xs, last)
	local minZ, maxZ = Track.range(track.zs, last)
	mapScale = (MAP - 10) / math.max(maxX - minX, maxZ - minZ)
	mapX, mapZ = (minX + maxX) / 2, (minZ + maxZ) / 2
	for index, dot in mapDots do
		local i = math.clamp(math.floor((index - 1) / (DOTS - 1) * (last - 1)) + 1, 1, track.count)
		dot.Position = UDim2.fromOffset(
			MAP / 2 + (track.xs[i] - mapX) * mapScale,
			MAP / 2 + (track.zs[i] - mapZ) * mapScale
		)
	end
	Hud.update(run, 0)
end

function Hud.update(run: RunSim.Run, dt: number)
	local ledger, car = run.ledger, run.car
	parts.Score.Text = Kit.number(ledger.points)
	parts.Coins.Text = tostring(ledger.coins)
	local multiplier = RunLedger.multiplier(ledger)
	parts.Multi.Text = if multiplier > 1 then `x{multiplier}` else ""
	parts.Clock.Text = Kit.clock(run.time)
	parts.Bar.Size = UDim2.fromScale(math.clamp(car.s / run.track.finishS, 0, 1), 1)
	parts.Speed.Text = `{math.floor(math.abs(car.speed))} mph`
	parts.MapCar.Position =
		UDim2.fromOffset(MAP / 2 + (car.x - mapX) * mapScale, MAP / 2 + (car.z - mapZ) * mapScale)
	if best > 0 and not beaten and ledger.points > best then
		beaten = true
		parts.Best.TextColor3 = Kit.Green
		Hud.pop("NEW HIGH SCORE!", Kit.Gold, 1.6)
	end
	if beaten then
		parts.Best.Text = Kit.number(ledger.points)
	end
	if popClock > 0 then
		popClock -= dt
		local fade = math.clamp(1 - popClock / 0.3, 0, 1)
		parts.Pop.TextTransparency = fade
		parts.Pop.TextStrokeTransparency = 0.5 + fade * 0.5
	end
end

function Hud.pop(words: string, color: Color3, seconds: number?)
	popClock = seconds or 0.8
	parts.Pop.Text = words
	parts.Pop.TextColor3 = color
	parts.Pop.TextTransparency = 0
	parts.Pop.TextStrokeTransparency = 0.5
end

function Hud.count(words: string, help: string)
	parts.Count.Text = words
	parts.Help.Text = help
end

function Hud.help(): string
	if Controls.isTouch() then
		return "Hold < and > to steer. DRIFT for tight bends."
	elseif Controls.isGamepad() then
		return "Left stick to steer  ·  RT to go  ·  LT to brake  ·  A to drift"
	end
	return "W A S D or arrows to drive  ·  SPACE to drift  ·  R if you get stuck"
end

function Hud.show(visible: boolean)
	gui.Enabled = visible
	pads.Enabled = visible and Controls.isTouch()
	parts.Speed.Visible = not Controls.isTouch()
	parts.Reset.Visible = Controls.isTouch()
end

return Hud
