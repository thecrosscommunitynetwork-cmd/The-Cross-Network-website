--!strict
-- Kit - the look of every screen: magpie black, white and gold.

local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local Workspace = game:GetService("Workspace")

local Kit = {}

Kit.Ink = Color3.fromRGB(20, 21, 30)
Kit.Slate = Color3.fromRGB(38, 40, 56)
Kit.Mist = Color3.fromRGB(176, 182, 204)
Kit.White = Color3.fromRGB(248, 249, 252)
Kit.Gold = Color3.fromRGB(255, 200, 48)
Kit.Green = Color3.fromRGB(78, 208, 112)
Kit.Red = Color3.fromRGB(240, 78, 78)
Kit.Sky = Color3.fromRGB(74, 222, 255)
Kit.Title = Enum.Font.FredokaOne
Kit.Body = Enum.Font.GothamBold

-- Every screen is drawn on a 1280 x 640 canvas and scaled to fit the device.
-- Kept short, so that on a phone held sideways the words are still big enough.
Kit.Canvas = Vector2.new(1280, 640)

type Props = { [string]: any }

function Kit.make(class: string, props: Props, children: { Instance }?): any
	local item = Instance.new(class :: any) :: any
	for key, value in props do
		if key ~= "Parent" then
			item[key] = value
		end
	end
	for _, child in children or {} do
		child.Parent = item
	end
	if props.Parent then
		item.Parent = props.Parent
	end
	return item
end

function Kit.corner(radius: number): UICorner
	return Kit.make("UICorner", { CornerRadius = UDim.new(0, radius) })
end

function Kit.stroke(color: Color3, thickness: number, clear: number?): UIStroke
	return Kit.make("UIStroke", {
		Color = color,
		Thickness = thickness,
		Transparency = clear or 0,
		ApplyStrokeMode = Enum.ApplyStrokeMode.Border,
	})
end

--- A box at x, y on the canvas.
function Kit.panel(
	name: string,
	x: number,
	y: number,
	w: number,
	h: number,
	props: Props?,
	children: { Instance }?
): any
	local all: Props = {
		Name = name,
		Position = UDim2.fromOffset(x, y),
		Size = UDim2.fromOffset(w, h),
		BackgroundColor3 = Kit.Ink,
		BorderSizePixel = 0,
	}
	for key, value in props or {} do
		all[key] = value
	end
	return Kit.make("Frame", all, children)
end

--- Text that shrinks to fit its box and never below a readable size.
function Kit.text(name: string, x: number, y: number, w: number, h: number, size: number, props: Props?): any
	local all: Props = {
		Name = name,
		Position = UDim2.fromOffset(x, y),
		Size = UDim2.fromOffset(w, h),
		BackgroundTransparency = 1,
		Font = Kit.Title,
		Text = "",
		TextColor3 = Kit.White,
		TextScaled = true,
		TextXAlignment = Enum.TextXAlignment.Left,
	}
	for key, value in props or {} do
		all[key] = value
	end
	return Kit.make("TextLabel", all, {
		Kit.make("UITextSizeConstraint", { MaxTextSize = size, MinTextSize = math.min(12, size) }),
	})
end

function Kit.button(
	name: string,
	words: string,
	x: number,
	y: number,
	w: number,
	h: number,
	color: Color3,
	onPress: () -> ()
): any
	local button = Kit.make("TextButton", {
		Name = name,
		Position = UDim2.fromOffset(x, y),
		Size = UDim2.fromOffset(w, h),
		BackgroundColor3 = color,
		BorderSizePixel = 0,
		AutoButtonColor = true,
		Font = Kit.Title,
		Text = words,
		TextColor3 = if color == Kit.Slate then Kit.White else Kit.Ink,
		TextScaled = true,
	}, {
		Kit.corner(16),
		Kit.make("UIPadding", {
			PaddingTop = UDim.new(0.2, 0),
			PaddingBottom = UDim.new(0.2, 0),
			PaddingLeft = UDim.new(0, 14),
			PaddingRight = UDim.new(0, 14),
		}),
		Kit.make("UITextSizeConstraint", { MaxTextSize = 34, MinTextSize = 14 }),
	})
	button.Activated:Connect(onPress)
	return button
end

--- A screen with a centred, scaled canvas inside. Returns the ScreenGui and the canvas.
--- `wide` stretches the canvas to the sides of the screen, for things that sit at the edges.
function Kit.screen(name: string, order: number, wide: boolean?): (ScreenGui, Frame)
	local canvas = Kit.make("Frame", {
		Name = "Canvas",
		AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, 0.5),
		Size = UDim2.fromOffset(Kit.Canvas.X, Kit.Canvas.Y),
		BackgroundTransparency = 1,
	})
	local scale = Kit.make("UIScale", { Parent = canvas })
	local gui = Kit.make("ScreenGui", {
		Name = name,
		ResetOnSpawn = false,
		IgnoreGuiInset = true,
		DisplayOrder = order,
		ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
		Enabled = false,
	}, { canvas })

	local function fit()
		local camera = Workspace.CurrentCamera
		if camera then
			local view = camera.ViewportSize
			-- Stay clear of Roblox's own buttons along the top.
			local inset = GuiService:GetGuiInset().Y
			scale.Scale =
				math.clamp(math.min(view.X / Kit.Canvas.X, (view.Y - inset) / Kit.Canvas.Y), 0.35, 2)
			canvas.Position = UDim2.new(0.5, 0, 0.5, inset / 2)
			if wide then
				canvas.Size = UDim2.new(1 / scale.Scale, 0, 0, Kit.Canvas.Y)
			end
		end
	end
	fit()
	local camera = Workspace.CurrentCamera
	if camera then
		camera:GetPropertyChangedSignal("ViewportSize"):Connect(fit)
	end
	gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")
	return gui, canvas
end

function Kit.tween(item: Instance, seconds: number, goal: Props, style: Enum.EasingStyle?): Tween
	local tween = TweenService:Create(
		item,
		TweenInfo.new(seconds, style or Enum.EasingStyle.Quad, Enum.EasingDirection.Out),
		goal
	)
	tween:Play()
	return tween
end

--- 12345 -> "12,345"
function Kit.number(value: number): string
	local text = tostring(math.floor(value + 0.5))
	while true do
		local swapped, count = string.gsub(text, "^(-?%d+)(%d%d%d)", "%1,%2")
		text = swapped
		if count == 0 then
			return text
		end
	end
end

--- 75.43 -> "1:15.4"
function Kit.clock(seconds: number): string
	local tenths = math.floor(math.max(0, seconds) * 10)
	return string.format("%d:%02d.%d", tenths // 600, tenths // 10 % 60, tenths % 10)
end

function Kit.stars(count: number): string
	return string.rep("★", count) .. string.rep("☆", 3 - count)
end

return Kit
