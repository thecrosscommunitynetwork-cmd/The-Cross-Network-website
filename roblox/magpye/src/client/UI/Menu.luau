--!strict
-- Menu - pick a level, see your best and the top ten, and go.

local GuiService = game:GetService("GuiService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Kit = require(script.Parent.Kit)
local Levels = require(ReplicatedStorage.Shared.Config.Levels)
local Look = require(script.Parent.Parent.World.Look)
local SaveData = require(ReplicatedStorage.Shared.Core.SaveData)

local Menu = {}

Menu.onSelect = function(_levelId: number) end
Menu.onPlay = function(_levelId: number) end

local gui: ScreenGui
local cards: { any } = {}
local chosen = 1
local save: SaveData.Save = SaveData.new()
local boards: { [number]: { { name: string, score: number } } } = {}
local parts: { [string]: any } = {}

local CARD_W, CARD_H, GAP = 184, 190, 15

local function drawDetail()
	local level = Levels[chosen]
	local best = SaveData.bestFor(save, chosen)
	local open = SaveData.isUnlocked(save, chosen)
	parts.Kind.Text = `LEVEL {chosen}  ·  {level.kind}`
	parts.Kind.TextColor3 = Look[level.biome].card:Lerp(Kit.White, 0.35)
	parts.Name.Text = level.name
	parts.Tagline.Text = level.tagline
	parts.Best.Text = if best then Kit.number(best.score) else "No score yet"
	parts.BestTime.Text = if best then `Fastest {Kit.clock(best.time)}` else "Set the first one!"
	for index, needed in level.stars do
		local got = best ~= nil and best.stars >= index
		parts[`Target{index}`].Text = if needed == 0
			then `{string.rep("★", index)}  Finish`
			else `{string.rep("★", index)}  {Kit.number(needed)}`
		parts[`Target{index}`].TextColor3 = if got then Kit.Gold else Kit.Mist
	end
	parts.Play.Text = if open then "PLAY" else `★ on level {chosen - 1} to open`
	parts.Play.BackgroundColor3 = if open then Kit.Green else Kit.Slate
	parts.Play.TextColor3 = if open then Kit.Ink else Kit.Mist

	local rows = boards[chosen] or {}
	parts.BoardEmpty.Visible = #rows == 0
	for index = 1, 10 do
		local row = rows[index]
		parts[`RowName{index}`].Text = if row then `{index}.  {row.name}` else ""
		parts[`RowScore{index}`].Text = if row then Kit.number(row.score) else ""
	end
end

local function drawCards()
	local total = 0
	for index, card in cards do
		local best = SaveData.bestFor(save, index)
		local open = SaveData.isUnlocked(save, index)
		total += if best then best.stars else 0
		card.Stars.Text = Kit.stars(if best then best.stars else 0)
		card.Stars.TextColor3 = if best and best.stars > 0 then Kit.Gold else Kit.Mist
		card.Best.Text = if best then `Best {Kit.number(best.score)}` elseif open then "New!" else "Locked"
		card.Shade.Visible = not open
		card.Lock.Visible = not open
		card.Stars.Visible = open
		card.Outline.Color = if index == chosen then Kit.Gold else Kit.White
		card.Outline.Transparency = if index == chosen then 0 else 0.85
	end
	parts.Coins.Text = `{Kit.number(save.coins)} shinies in the nest     {total} / 18 ★`
end

function Menu.select(levelId: number)
	chosen = levelId
	drawCards()
	drawDetail()
	Menu.onSelect(levelId)
end

function Menu.build()
	local canvas
	gui, canvas = Kit.screen("Menu", 10)

	local shade = Kit.make("Frame", {
		Name = "Shade",
		Size = UDim2.fromScale(1, 1),
		BackgroundColor3 = Kit.Ink,
		BackgroundTransparency = 0.45,
		BorderSizePixel = 0,
		ZIndex = 0,
		Parent = gui,
	}, {
		Kit.make("UIGradient", {
			Rotation = 90,
			Transparency = NumberSequence.new({
				NumberSequenceKeypoint.new(0, 0.1),
				NumberSequenceKeypoint.new(0.45, 0.75),
				NumberSequenceKeypoint.new(1, 0),
			}),
		}),
	})
	shade.Active = false

	Kit.text("Title", 46, 2, 470, 84, 84, { Text = "MAGPYE", Parent = canvas })
	Kit.text("Subtitle", 50, 88, 560, 26, 22, {
		Text = "Follow the course. Grab the shinies. Beat your high score.",
		Font = Kit.Body,
		TextColor3 = Kit.Gold,
		Parent = canvas,
	})

	-- The chosen level.
	local detail = Kit.panel(
		"Detail",
		46,
		126,
		600,
		268,
		{ BackgroundTransparency = 0.08, Parent = canvas },
		{
			Kit.corner(22),
		}
	)
	parts.Kind = Kit.text("Kind", 26, 18, 540, 22, 20, { Font = Kit.Body, Parent = detail })
	parts.Name = Kit.text("LevelName", 26, 42, 548, 46, 44, { Parent = detail })
	parts.Tagline = Kit.text("Tagline", 26, 90, 548, 24, 20, {
		Font = Enum.Font.GothamMedium,
		TextColor3 = Kit.Mist,
		Parent = detail,
	})
	Kit.text("BestLabel", 26, 128, 240, 22, 19, {
		Text = "YOUR HIGH SCORE",
		Font = Kit.Body,
		TextColor3 = Kit.Mist,
		Parent = detail,
	})
	parts.Best = Kit.text("Best", 26, 150, 290, 46, 42, { TextColor3 = Kit.Gold, Parent = detail })
	parts.BestTime = Kit.text("BestTime", 26, 197, 300, 23, 19, {
		Font = Enum.Font.GothamMedium,
		TextColor3 = Kit.Mist,
		Parent = detail,
	})
	for index = 1, 3 do
		parts[`Target{index}`] = Kit.text(`Target{index}`, 26 + (index - 1) * 112, 229, 108, 22, 19, {
			Font = Kit.Body,
			Parent = detail,
		})
	end
	parts.Play = Kit.button("Play", "PLAY", 372, 150, 204, 92, Kit.Green, function()
		if SaveData.isUnlocked(save, chosen) then
			Menu.onPlay(chosen)
		end
	end)
	parts.Play.Parent = detail

	-- Top ten.
	local board = Kit.panel("Board", 866, 12, 368, 382, { BackgroundTransparency = 0.08, Parent = canvas }, {
		Kit.corner(22),
	})
	Kit.text("BoardTitle", 24, 12, 320, 30, 27, { Text = "TOP RACERS", Parent = board })
	parts.BoardEmpty = Kit.text("BoardEmpty", 24, 52, 320, 26, 20, {
		Text = "Nobody yet. Be the first!",
		Font = Enum.Font.GothamMedium,
		TextColor3 = Kit.Mist,
		Parent = board,
	})
	for index = 1, 10 do
		local y = 48 + (index - 1) * 32.5
		parts[`RowName{index}`] =
			Kit.text(`RowName{index}`, 24, y, 220, 26, 20, { Font = Kit.Body, Parent = board })
		parts[`RowScore{index}`] = Kit.text(`RowScore{index}`, 246, y, 98, 26, 20, {
			Font = Kit.Body,
			TextColor3 = Kit.Gold,
			TextXAlignment = Enum.TextXAlignment.Right,
			Parent = board,
		})
	end

	-- Level cards.
	for index, level in Levels do
		local color = Look[level.biome].card
		local card = Kit.make("TextButton", {
			Name = `Level{index}`,
			Position = UDim2.fromOffset(46 + (index - 1) * (CARD_W + GAP), 412),
			Size = UDim2.fromOffset(CARD_W, CARD_H),
			BackgroundColor3 = color,
			BorderSizePixel = 0,
			Text = "",
			Parent = canvas,
		}, { Kit.corner(20) })
		local outline = Kit.stroke(Kit.White, 4, 0.85)
		outline.Parent = card
		Kit.text("Number", 16, 10, 60, 58, 56, { Text = tostring(index), Parent = card })
		Kit.text("Kind", 66, 16, CARD_W - 80, 22, 18, {
			Text = level.kind,
			Font = Kit.Body,
			TextXAlignment = Enum.TextXAlignment.Right,
			Parent = card,
		})
		Kit.text("Name", 16, 72, CARD_W - 32, 48, 22, {
			Text = level.name,
			TextWrapped = true,
			TextYAlignment = Enum.TextYAlignment.Top,
			Parent = card,
		})
		local foot = Kit.panel("Foot", 0, CARD_H - 62, CARD_W, 62, { Parent = card }, { Kit.corner(20) })
		local stars = Kit.text("Stars", 16, 5, CARD_W - 32, 28, 26, { Parent = foot })
		local best = Kit.text("Best", 16, 34, CARD_W - 32, 22, 18, {
			Font = Kit.Body,
			TextColor3 = Kit.White,
			Parent = foot,
		})
		local cover = Kit.panel(
			"Shade",
			0,
			0,
			CARD_W,
			CARD_H - 62,
			{ BackgroundTransparency = 0.5, Parent = card },
			{ Kit.corner(20) }
		)
		-- A padlock, drawn, in the corner of the foot.
		local lock = Kit.panel("Lock", CARD_W - 54, 8, 40, 46, { BackgroundTransparency = 1, Parent = foot })
		local shackle = Kit.panel(
			"Shackle",
			10,
			4,
			20,
			28,
			{ BackgroundTransparency = 1, Parent = lock },
			{ Kit.corner(10) }
		)
		Kit.stroke(Kit.Mist, 4).Parent = shackle
		Kit.panel("Body", 3, 20, 34, 26, { BackgroundColor3 = Kit.Mist, Parent = lock }, { Kit.corner(6) })
		Kit.panel("Keyhole", 17, 27, 6, 12, { ZIndex = 2, Parent = lock }, { Kit.corner(3) })
		cards[index] =
			{ Button = card, Stars = stars, Best = best, Shade = cover, Lock = lock, Outline = outline }
		card.Activated:Connect(function()
			Menu.select(index)
		end)
	end

	parts.Coins =
		Kit.text("Coins", 46, 610, 600, 26, 21, { Font = Kit.Body, TextColor3 = Kit.White, Parent = canvas })
	parts.Notice = Kit.text("Notice", 660, 610, 574, 26, 21, {
		Font = Kit.Body,
		TextColor3 = Kit.Gold,
		TextXAlignment = Enum.TextXAlignment.Right,
		Parent = canvas,
	})
	drawCards()
	drawDetail()
end

function Menu.setSave(newSave: SaveData.Save)
	save = newSave
	drawCards()
	drawDetail()
end

function Menu.setBoard(levelId: number, rows: { { name: string, score: number } })
	boards[levelId] = rows
	if levelId == chosen then
		drawDetail()
	end
end

--- One line at the bottom of the menu, for anything the player should be told.
function Menu.notice(words: string)
	parts.Notice.Text = words
end

function Menu.chosen(): number
	return chosen
end

function Menu.show(visible: boolean, withGamepad: boolean)
	gui.Enabled = visible
	GuiService.SelectedObject = if visible and withGamepad then parts.Play else nil
end

return Menu
