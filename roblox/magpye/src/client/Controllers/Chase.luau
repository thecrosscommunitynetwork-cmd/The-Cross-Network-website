--!strict
-- Chase - the camera: behind the car in a run, drifting over the course in the menu.

local GuiService = game:GetService("GuiService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local CarSim = require(ReplicatedStorage.Shared.Core.CarSim)
local Track = require(ReplicatedStorage.Shared.Core.Track)

local Chase = {}

local BACK, UP, AHEAD = 21, 9.5, 16

local heading = 0
local height = 0
local fov = 70
local shake = 0

local function calm(): boolean
	return GuiService.ReducedMotionEnabled
end

local function camera(): Camera
	local found = Workspace.CurrentCamera :: Camera
	if found.CameraType ~= Enum.CameraType.Scriptable then
		found.CameraType = Enum.CameraType.Scriptable
	end
	return found
end

--- Snap in behind the car, with no swing from wherever the camera was.
function Chase.cut(car: CarSim.Car)
	heading = car.heading
	height = car.y
	fov = 70
	shake = 0
end

function Chase.bump(amount: number)
	if not calm() then
		shake = math.min(1, shake + amount)
	end
end

function Chase.follow(car: CarSim.Car, where: Vector3, topSpeed: number, dt: number)
	local cam = camera()
	-- Trail where the car is GOING, not where its nose points, so a drift shows.
	local travel = car.heading - math.atan2(car.slide, math.max(car.speed, 30)) * 0.5
	heading += CarSim.angleTo(heading, travel) * (1 - math.exp(-5.5 * dt))
	height += (where.Y - height) * (1 - math.exp(-9 * dt))

	local quick = math.clamp(car.speed / topSpeed, 0, 1.4)
	local wantFov = if calm() then 72 else 66 + quick * 13 + (if car.boost > 0 then 7 else 0)
	fov += (wantFov - fov) * (1 - math.exp(-4 * dt))
	cam.FieldOfView = fov

	local forward = Vector3.new(-math.sin(heading), 0, -math.cos(heading))
	local ground = Vector3.new(where.X, height, where.Z)
	local eye = ground - forward * (BACK + quick * 2.5) + Vector3.new(0, UP, 0)
	local frame = CFrame.lookAt(eye, ground + forward * AHEAD + Vector3.new(0, 2.5, 0))
	if shake > 0.01 then
		shake *= math.exp(-6 * dt)
		local t = os.clock() * 38
		frame *= CFrame.Angles(math.noise(t, 0) * 0.06 * shake, math.noise(0, t) * 0.06 * shake, 0)
	end
	cam.CFrame = frame
end

--- Menu view: a slow flight along the course from above.
function Chase.flyOver(track: Track.Track, clock: number)
	local cam = camera()
	local span = track.finishS - 300
	local s = 60 + (clock * (if calm() then 10 else 46)) % span
	local x, y, z, roadHeading = Track.at(track, s)
	local side = math.sin(clock * 0.13) * 22
	local eye = Vector3.new(x + math.cos(roadHeading) * side, y + 30, z - math.sin(roadHeading) * side)
	local tx, ty, tz = Track.at(track, s + 120)
	local look = CFrame.lookAt(eye, Vector3.new(tx, ty + 4, tz))
	if clock < 0.1 then
		cam.CFrame = look
	else
		cam.CFrame = cam.CFrame:Lerp(look, 0.04)
	end
	cam.FieldOfView = 70
end

return Chase
