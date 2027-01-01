--!strict
-- SpawnService - where avatars wait while their player is in the menu.
--
-- Nobody sees this place: the menu camera is always flying over a course. It only
-- has to stop avatars falling and keep them still.

local Players = game:GetService("Players")
local Workspace = game:GetService("Workspace")

local SpawnService = {}

SpawnService.POSITION = Vector3.new(0, 20, 0)

local function settle(character: Model)
	local humanoid = character:WaitForChild("Humanoid", 10)
	if humanoid and humanoid:IsA("Humanoid") then
		humanoid.WalkSpeed = 0
		humanoid.UseJumpPower = false
		humanoid.JumpHeight = 0 -- also what stops a racer hopping out of the seat
		humanoid.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
	end
end

function SpawnService.start()
	local pad = Instance.new("SpawnLocation")
	pad.Name = "WaitingPad"
	pad.Size = Vector3.new(60, 2, 60)
	pad.Position = SpawnService.POSITION
	pad.Anchored = true
	pad.Transparency = 1
	pad.Neutral = true
	pad.Duration = 0
	pad.Parent = Workspace

	local function onPlayer(player: Player)
		player.CharacterAdded:Connect(settle)
		if player.Character then
			task.spawn(settle, player.Character)
		end
	end
	Players.PlayerAdded:Connect(onPlayer)
	for _, player in Players:GetPlayers() do
		onPlayer(player)
	end
end

return SpawnService
