--!strict
-- Controls - keyboard, gamepad and touch, turned into one driving input.
--
--              keyboard           gamepad             touch
--   steer      A D / arrows       left stick          left and right pads
--   go         W / up             R2                  automatic
--   brake      S / down           L2                  BRAKE
--   drift      Space / Shift      A (Cross)           DRIFT
--   recover    R                  Y (Triangle)        RESET

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local CarSim = require(ReplicatedStorage.Shared.Core.CarSim)

local Controls = {}

local K = Enum.KeyCode
local DEAD_ZONE = 0.18

-- Set by the touch pads.
Controls.touch = { left = false, right = false, brake = false, drift = false }

function Controls.isTouch(): boolean
	return UserInputService.PreferredInput == Enum.PreferredInput.Touch
end

function Controls.isGamepad(): boolean
	return UserInputService.PreferredInput == Enum.PreferredInput.Gamepad
end

local function down(...: Enum.KeyCode): boolean
	for _, key in { ... } do
		if UserInputService:IsKeyDown(key) then
			return true
		end
	end
	return false
end

--- Call when a run starts or ends, so no button carries over stuck down.
function Controls.release()
	for name in Controls.touch :: any do
		(Controls.touch :: any)[name] = false
	end
end

function Controls.read(): CarSim.Input
	local steer, throttle = 0, 0
	local brake, drift = false, false

	if not UserInputService:GetFocusedTextBox() then
		if down(K.D, K.Right) then
			steer += 1
		end
		if down(K.A, K.Left) then
			steer -= 1
		end
		throttle = if down(K.W, K.Up) then 1 else 0
		brake = down(K.S, K.Down)
		drift = down(K.Space, K.LeftShift)
	end

	if UserInputService.GamepadEnabled then
		for _, state in UserInputService:GetGamepadState(Enum.UserInputType.Gamepad1) do
			if state.KeyCode == K.Thumbstick1 then
				local x = state.Position.X
				if math.abs(x) > DEAD_ZONE then
					-- Rescaled so steering starts from nothing at the edge of the dead zone.
					steer += math.sign(x) * (math.abs(x) - DEAD_ZONE) / (1 - DEAD_ZONE)
				end
			elseif state.KeyCode == K.ButtonR2 then
				throttle = math.max(throttle, state.Position.Z)
			elseif state.KeyCode == K.ButtonL2 then
				brake = brake or state.Position.Z > 0.3
			elseif state.KeyCode == K.ButtonA then
				drift = drift or state.UserInputState == Enum.UserInputState.Begin
			end
		end
	end

	if Controls.isTouch() then
		local touch = Controls.touch
		steer += (if touch.right then 1 else 0) - (if touch.left then 1 else 0)
		brake = brake or touch.brake
		drift = drift or touch.drift
		throttle = if brake then 0 else 1
	end

	return { throttle = throttle, steer = math.clamp(steer, -1, 1), brake = brake, drift = drift }
end

return Controls
