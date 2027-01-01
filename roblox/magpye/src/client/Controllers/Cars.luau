--!strict
-- Cars - brings every car on screen to life: wheels, dust, boost flame, brake
-- lights, and other racers shown as ghosts because you drive through each other.
-- All cosmetic; nothing here can affect a run.

local Players = game:GetService("Players")
local Workspace = game:GetService("Workspace")

local Cars = {}

type Rig = {
	car: Model,
	root: BasePart,
	wheels: { { weld: Weld, rest: CFrame, front: boolean } },
	dust: ParticleEmitter?,
	flame: ParticleEmitter?,
	spin: number,
	steer: number,
	heading: number,
}

local rigs: { [Model]: Rig } = {}

-- What only the driver's own client knows; set by Game each frame.
Cars.mine = { car = nil :: Model?, steer = 0, boosting = false, dusty = 0, dustColor = Color3.new(1, 1, 1) }

local function rigUp(car: Model): Rig?
	local root = car:FindFirstChild("Root")
	if not root or not root:IsA("BasePart") then
		return nil
	end
	local wheels = {}
	for _, child in car:GetChildren() do
		local place = string.match(child.Name, "^Wheel(%u%u)$") or string.match(child.Name, "^Hub(%u%u)$")
		local weld = child:FindFirstChild("Joint")
		if place and weld and weld:IsA("Weld") then
			table.insert(wheels, { weld = weld, rest = weld.C0, front = string.sub(place, 1, 1) == "F" })
		end
	end
	local rear = root:FindFirstChild("Rear")
	local dust = rear and rear:FindFirstChild("Dust")
	local flame = rear and rear:FindFirstChild("Flame")
	return {
		car = car,
		root = root,
		wheels = wheels,
		dust = if dust and dust:IsA("ParticleEmitter") then dust else nil,
		flame = if flame and flame:IsA("ParticleEmitter") then flame else nil,
		spin = 0,
		steer = 0,
		heading = 0,
	}
end

local function ghost(car: Model)
	local userId = car:GetAttribute("UserId")
	if userId == Players.LocalPlayer.UserId then
		return
	end
	for _, item in car:GetDescendants() do
		if item:IsA("BasePart") then
			item.LocalTransparencyModifier = 0.45
		end
	end
end

function Cars.update(dt: number)
	local folder = Workspace:FindFirstChild("Cars")
	if not folder then
		return
	end
	for _, car in folder:GetChildren() do
		if car:IsA("Model") and not rigs[car] then
			local rig = rigUp(car)
			if rig then
				rigs[car] = rig
				ghost(car)
			end
		end
	end
	for car, rig in rigs do
		if not car.Parent then
			rigs[car] = nil
			continue
		end
		local isMine = car == Cars.mine.car
		local velocity = rig.root.AssemblyLinearVelocity
		local forward = velocity:Dot(rig.root.CFrame.LookVector)
		rig.spin -= forward / 1.4 * dt
		local wantSteer = if isMine then -Cars.mine.steer * 0.45 else 0
		rig.steer += (wantSteer - rig.steer) * (1 - math.exp(-12 * dt))
		for _, wheel in rig.wheels do
			local frame = wheel.rest
			if wheel.front then
				frame *= CFrame.Angles(0, rig.steer, 0)
			end
			wheel.weld.C0 = frame * CFrame.Angles(rig.spin, 0, 0)
		end
		if rig.dust then
			rig.dust.Rate = if isMine then Cars.mine.dusty * 45 else 0
			rig.dust.Color = ColorSequence.new(Cars.mine.dustColor)
		end
		if rig.flame then
			rig.flame.Rate = if isMine and Cars.mine.boosting then 90 else 0
		end
	end
end

return Cars
