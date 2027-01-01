--!strict
-- Results - how the run went, and the quickest way to have another go.

local GuiService = game:GetService("GuiService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Kit = require(script.Parent.Kit)
local Levels = require(ReplicatedStorage.Shared.Config.Levels)
local RunLedger = require(ReplicatedStorage.Shared.Core.RunLedger)

local Results = {}

Results.onRetry = function() end
Results.onNext = function() end
Results.onMenu = function() end

local gui: ScreenGui
local parts: { [string]: any } = {}

function Results.build()
	local canvas
	gui, canvas = Kit.screen("Results", 12)
	local card = Kit.panel("Card", 320, 26, 640, 588, { BackgroundTransparency = 0.04, Parent = canvas }, {
		Kit.corner(28),
		Kit.stroke(Kit.Gold, 3, 0.4),
	})
	local middle = { TextXAlignment = Enum.TextXAlignment.Center, Parent = card }
	local function centred(extra: { [string]: any }): { [string]: any }
		local all = table.clone(middle) :: { [string]: any }
		for key, value in extra do
			all[key] = value
		end
		return all
	end
	parts.Title = Kit.text("Title", 30, 22, 580, 56, 50, centred({}))
	parts.Level = Kit.text("Level", 30, 78, 580, 24, 21, centred({ Font = Kit.Body, TextColor3 = Kit.Mist }))
	parts.Stars = Kit.text("Stars", 30, 104, 580, 76, 72, centred({ TextColor3 = Kit.Gold }))
	parts.Score = Kit.text("Score", 30, 182, 580, 84, 80, centred({}))
	parts.Previous =
		Kit.text("Previous", 30, 266, 580, 26, 21, centred({ Font = Kit.Body, TextColor3 = Kit.Mist }))

	for index, name in { "Coins", "Time", "Clean" } do
		local y = 306 + (index - 1) * 36
		parts[`{name}Label`] = Kit.text(`{name}Label`, 60, y, 360, 28, 22, {
			Font = Enum.Font.GothamMedium,
			TextColor3 = Kit.Mist,
			Parent = card,
		})
		parts[`{name}Value`] = Kit.text(`{name}Value`, 440, y, 140, 28, 23, {
			Font = Kit.Body,
			TextXAlignment = Enum.TextXAlignment.Right,
			Parent = card,
		})
	end
	parts.Unlocked = Kit.text("Unlocked", 30, 418, 580, 28, 24, centred({ TextColor3 = Kit.Green }))

	parts.Retry = Kit.button("Retry", "RACE AGAIN", 0, 0, 0, 0, Kit.Gold, function()
		Results.onRetry()
	end)
	parts.Next = Kit.button("Next", "NEXT LEVEL", 0, 0, 0, 0, Kit.Green, function()
		Results.onNext()
	end)
	parts.Menu = Kit.button("Menu", "LEVELS", 0, 0, 0, 0, Kit.Slate, function()
		Results.onMenu()
	end)
	for _, name in { "Retry", "Next", "Menu" } do
		parts[name].UITextSizeConstraint.MaxTextSize = 25
		parts[name].Parent = card
	end
end

function Results.show(
	levelId: number,
	result: RunLedger.Result,
	isHighScore: boolean,
	previousBest: number,
	opened: number?,
	canNext: boolean,
	withGamepad: boolean
)
	local level = Levels[levelId]
	parts.Title.Text = if isHighScore then "NEW HIGH SCORE!" else "FINISHED!"
	parts.Title.TextColor3 = if isHighScore then Kit.Gold else Kit.White
	parts.Level.Text = `{level.name}  ·  {Kit.clock(result.time)}`
	parts.Stars.Text = Kit.stars(result.stars)
	parts.Score.Text = Kit.number(result.score)
	if isHighScore then
		parts.Previous.Text = if previousBest > 0
			then `You beat your old best by {Kit.number(result.score - previousBest)}`
			else "Your first score here. Now beat it!"
	else
		parts.Previous.Text =
			`{Kit.number(previousBest - result.score + 1)} more to beat your best of {Kit.number(previousBest)}`
	end
	parts.CoinsLabel.Text = `{result.coins} coins collected`
	parts.CoinsValue.Text = Kit.number(result.points)
	parts.TimeLabel.Text = `Time bonus (under {Kit.clock(level.parTime)})`
	parts.TimeValue.Text = `+{Kit.number(result.timeBonus)}`
	parts.CleanLabel.Text = if result.hits == 0
		then "Clean run, nothing hit!"
		else `{result.hits} {if result.hits == 1 then "obstacle" else "obstacles"} hit`
	parts.CleanValue.Text = `+{Kit.number(result.cleanBonus)}`
	local wanted = level.stars[1]
	parts.Unlocked.Text = if opened
		then `Level {opened} is open: {Levels[opened].name}`
		elseif result.stars == 0 then `Score {Kit.number(wanted)} for a star`
		else ""
	parts.Unlocked.TextColor3 = if opened then Kit.Green else Kit.Gold
	-- The buttons share the row, whether there are two or three.
	parts.Next.Visible = canNext
	local row = if canNext then { parts.Retry, parts.Next, parts.Menu } else { parts.Retry, parts.Menu }
	local wide = (580 - 14 * (#row - 1)) / #row
	for index, button in row do
		button.Position = UDim2.fromOffset(30 + (index - 1) * (wide + 14), 474)
		button.Size = UDim2.fromOffset(wide, 86)
	end
	gui.Enabled = true
	GuiService.SelectedObject = if withGamepad
		then (if canNext and result.stars > 0 then parts.Next else parts.Retry)
		else nil
end

function Results.hide()
	gui.Enabled = false
	GuiService.SelectedObject = nil
end

return Results
