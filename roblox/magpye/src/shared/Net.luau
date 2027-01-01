--!strict
-- Net - every RemoteEvent in the game, declared in one place.
-- All of them are created when the server starts, so a client never waits for one
-- that only appears later.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local FOLDER = "MagpyeNet"

export type Name =
	-- client to server
	"Hello" -- () the client is listening; send me my save
	| "StartRun" -- (levelId)
	| "Coin" -- (runId, coinId)
	| "Hit" -- (runId, obstacleId)
	| "Finish" -- (runId, time)
	| "LeaveRun" -- ()
	| "WantBoard" -- (levelId)
	-- server to client
	| "Save" -- (save)
	| "RunReady" -- (runId, levelId, car model, startAt, lane)
	| "RunResult" -- (runId, result, isHighScore, previousBest, unlockedLevelId?)
	| "RunRefused" -- (reason)
	| "Board" -- (levelId, rows)

local NAMES: { Name } = {
	"Hello",
	"StartRun",
	"Coin",
	"Hit",
	"Finish",
	"LeaveRun",
	"WantBoard",
	"Save",
	"RunReady",
	"RunResult",
	"RunRefused",
	"Board",
}

local Net = {}

--- Server: create every remote. Call once, before anything else.
function Net.create()
	assert(RunService:IsServer(), "Net.create is server-only")
	local folder = Instance.new("Folder")
	folder.Name = FOLDER
	for _, name in NAMES do
		local remote = Instance.new("RemoteEvent")
		remote.Name = name
		remote.Parent = folder
	end
	folder.Parent = ReplicatedStorage
end

function Net.get(name: Name): RemoteEvent
	return ReplicatedStorage:WaitForChild(FOLDER):WaitForChild(name) :: RemoteEvent
end

return Net
