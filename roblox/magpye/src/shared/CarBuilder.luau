--!strict
-- CarBuilder - the Magpye: a black and white buggy with a beak, wings and a tail.
--
-- Built from plain parts, so it needs no uploaded meshes. Nothing on it collides:
-- the car is steered by Core/CarSim, not by physics. It faces -Z, as Roblox does.

local CarBuilder = {}

local BLACK = Color3.fromRGB(24, 25, 32)
local WHITE = Color3.fromRGB(245, 246, 250)
local GOLD = Color3.fromRGB(255, 190, 46)
local RUBBER = Color3.fromRGB(38, 38, 42)

type Look =
	{ color: Color3, material: Enum.Material?, shape: Enum.PartType?, wedge: boolean?, clear: number? }

function CarBuilder.build(ownerName: string): Model
	local model = Instance.new("Model")
	model.Name = `Car_{ownerName}`

	local root = Instance.new("Part")
	root.Name = "Root"
	root.Size = Vector3.new(5, 1.4, 9)
	root.Transparency = 1
	root.CanCollide = false
	root.CanTouch = false
	root.CanQuery = false
	root.RootPriority = 127 -- the car carries the avatar, never the other way round
	root.Parent = model
	model.PrimaryPart = root

	local function attach(part: BasePart, name: string, size: Vector3, offset: CFrame): Weld
		part.Name = name
		part.Size = size
		part.CFrame = root.CFrame * offset
		part.Massless = true
		part.CanCollide = false
		part.CanTouch = false
		part.CanQuery = false
		local weld = Instance.new("Weld")
		weld.Name = "Joint"
		weld.Part0 = root
		weld.Part1 = part
		weld.C0 = offset
		weld.Parent = part
		part.Parent = model
		return weld
	end
	local function add(name: string, size: Vector3, offset: CFrame, look: Look): BasePart
		local part: BasePart
		if look.wedge then
			part = Instance.new("WedgePart")
		else
			local block = Instance.new("Part")
			block.Shape = look.shape or Enum.PartType.Block
			block.TopSurface = Enum.SurfaceType.Smooth
			block.BottomSurface = Enum.SurfaceType.Smooth
			part = block
		end
		part.Color = look.color
		part.Material = look.material or Enum.Material.SmoothPlastic
		part.Transparency = look.clear or 0
		attach(part, name, size, offset)
		return part
	end

	-- Body: black, with the magpie's white saddle and shoulder flashes.
	add("Chassis", Vector3.new(4.6, 1.2, 9), CFrame.new(0, 0, 0.2), { color = BLACK })
	add("Saddle", Vector3.new(4.8, 0.7, 3.4), CFrame.new(0, 0.55, 2.9), { color = WHITE })
	add("SideLeft", Vector3.new(0.5, 1.1, 4.6), CFrame.new(-2.35, 0.55, 0.2), { color = WHITE })
	add("SideRight", Vector3.new(0.5, 1.1, 4.6), CFrame.new(2.35, 0.55, 0.2), { color = WHITE })

	-- Head, beak and eyes.
	add("Hood", Vector3.new(4.4, 1.5, 3.4), CFrame.new(0, 0.95, -3), { color = BLACK, wedge = true })
	add(
		"Nape",
		Vector3.new(2.2, 0.16, 2.6),
		CFrame.new(0, 1.12, -2.9) * CFrame.Angles(-0.42, 0, 0),
		{ color = WHITE }
	)
	add("Beak", Vector3.new(1.7, 0.8, 2.2), CFrame.new(0, 0.1, -5.3), { color = GOLD, wedge = true })
	for _, side in { -1, 1 } do
		add("Eye", Vector3.new(0.9, 0.9, 0.9), CFrame.new(1.5 * side, 0.75, -4.1), {
			color = Color3.fromRGB(255, 236, 190),
			material = Enum.Material.Neon,
			shape = Enum.PartType.Ball,
		})
		add(
			"Brake",
			Vector3.new(0.9, 0.4, 0.2),
			CFrame.new(1.5 * side, 0.35, 4.75),
			{ color = Color3.fromRGB(255, 52, 52), material = Enum.Material.Neon }
		)
		-- Wings: swept back, white along the leading edge.
		local wing = CFrame.new(3.5 * side, 1, 1.4) * CFrame.Angles(0, 0.35 * side, 0.22 * side)
		add("Wing", Vector3.new(2.6, 0.22, 2.4), wing, { color = BLACK })
		add("WingFlash", Vector3.new(2.6, 0.26, 0.7), wing * CFrame.new(0, 0, -1.1), { color = WHITE })
	end

	-- Tail fan.
	local tail = CFrame.new(0, 1.7, 5.1) * CFrame.Angles(0.35, 0, 0)
	add("Tail", Vector3.new(4.2, 0.22, 2.2), tail, { color = BLACK })
	add("TailTip", Vector3.new(4.2, 0.26, 0.6), tail * CFrame.new(0, 0, 1.2), { color = WHITE })

	-- Cockpit.
	add(
		"Screen",
		Vector3.new(3.8, 1.3, 0.2),
		CFrame.new(0, 1.7, -1.1) * CFrame.Angles(0.5, 0, 0),
		{ color = Color3.fromRGB(150, 205, 235), material = Enum.Material.Glass, clear = 0.45 }
	)
	local seat = Instance.new("Seat")
	seat.Color = Color3.fromRGB(60, 62, 74)
	seat.Material = Enum.Material.Fabric
	attach(seat, "DriverSeat", Vector3.new(2, 0.4, 2), CFrame.new(0, 0.75, 1))

	-- Wheels. The cylinder's round face points along X.
	for _, wheel in { { "FL", -1, -3.1 }, { "FR", 1, -3.1 }, { "BL", -1, 3.2 }, { "BR", 1, 3.2 } } do
		local name, side, z = wheel[1] :: string, wheel[2] :: number, wheel[3] :: number
		local at = CFrame.new(2.9 * side, -0.5, z)
		add(`Wheel{name}`, Vector3.new(1.2, 2.8, 2.8), at, { color = RUBBER, shape = Enum.PartType.Cylinder })
		local hub = CFrame.new(3.35 * side, -0.5, z)
		add(`Hub{name}`, Vector3.new(0.45, 1.5, 1.5), hub, { color = GOLD, shape = Enum.PartType.Cylinder })
	end

	-- Holds the car up for the moment between the server letting go and the
	-- driver's client taking over.
	local centre = Instance.new("Attachment")
	centre.Name = "Centre"
	centre.Parent = root
	local lift = Instance.new("VectorForce")
	lift.Name = "Lift"
	lift.Attachment0 = centre
	lift.ApplyAtCenterOfMass = true
	lift.RelativeTo = Enum.ActuatorRelativeTo.World
	lift.Force = Vector3.zero
	lift.Parent = root

	-- Headlights, for the night level.
	local nose = Instance.new("Attachment")
	nose.Name = "Nose"
	nose.Position = Vector3.new(0, 1, -5)
	nose.Parent = root
	local beam = Instance.new("SpotLight")
	beam.Face = Enum.NormalId.Front
	beam.Angle = 75
	beam.Range = 60
	beam.Brightness = 2.5
	beam.Color = Color3.fromRGB(255, 240, 210)
	beam.Parent = nose

	-- Dust from the back wheels, flame from the tail on a boost.
	local rear = Instance.new("Attachment")
	rear.Name = "Rear"
	rear.Position = Vector3.new(0, -1.2, 4.6)
	rear.Parent = root
	local dust = Instance.new("ParticleEmitter")
	dust.Name = "Dust"
	dust.Texture = "rbxasset://textures/particles/smoke_main.dds"
	dust.Color = ColorSequence.new(Color3.fromRGB(210, 200, 180))
	dust.Size = NumberSequence.new(1.5, 6)
	dust.Transparency = NumberSequence.new(0.55, 1)
	dust.Lifetime = NumberRange.new(0.5, 0.9)
	dust.Speed = NumberRange.new(4, 9)
	dust.SpreadAngle = Vector2.new(35, 35)
	dust.Rate = 0
	dust.Parent = rear
	local flame = Instance.new("ParticleEmitter")
	flame.Name = "Flame"
	flame.Texture = "rbxasset://textures/particles/fire_main.dds"
	flame.Color = ColorSequence.new(Color3.fromRGB(120, 220, 255), Color3.fromRGB(60, 120, 255))
	flame.LightEmission = 1
	flame.Size = NumberSequence.new(2.6, 0.4)
	flame.Transparency = NumberSequence.new(0.1, 1)
	flame.Lifetime = NumberRange.new(0.15, 0.3)
	flame.Speed = NumberRange.new(6, 12)
	flame.Rate = 0
	flame.Parent = rear

	return model
end

return CarBuilder
