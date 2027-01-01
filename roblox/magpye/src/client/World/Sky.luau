--!strict
-- Sky - sets the light for a level. Client-side, so racers on different levels
-- each get their own time of day.

local Lighting = game:GetService("Lighting")

local Look = require(script.Parent.Look)

local Sky = {}

local function effect(class: string): Instance
	local name = `Magpye{class}`
	local found = Lighting:FindFirstChild(name)
	if not found then
		-- Clear by class: a place can ship with its own, and two of each fight.
		for _, child in Lighting:GetChildren() do
			if child.ClassName == class then
				child:Destroy()
			end
		end
		found = Instance.new(class :: any) :: Instance
		found.Name = name
		found.Parent = Lighting
	end
	return found :: Instance
end

function Sky.apply(look: Look.Look)
	Lighting.ClockTime = look.clock
	Lighting.Brightness = look.brightness
	Lighting.Ambient = look.ambient:Lerp(Color3.new(0, 0, 0), 0.35)
	Lighting.OutdoorAmbient = look.ambient
	Lighting.GlobalShadows = true
	Lighting.EnvironmentDiffuseScale = 0.5
	Lighting.EnvironmentSpecularScale = 0.5

	effect("Sky") -- an Atmosphere does nothing without one
	local air = effect("Atmosphere") :: Atmosphere
	air.Density = look.density
	air.Offset = 0.1
	air.Color = look.haze
	air.Decay = look.haze:Lerp(Color3.new(0, 0, 0), 0.25)
	air.Haze = 1
	air.Glare = 0

	local grade = effect("ColorCorrectionEffect") :: ColorCorrectionEffect
	grade.TintColor = look.tint
	grade.Saturation = 0.12
	grade.Contrast = 0.06

	local bloom = effect("BloomEffect") :: BloomEffect
	bloom.Intensity = look.bloom
	bloom.Size = 20
	bloom.Threshold = 1.4
end

return Sky
