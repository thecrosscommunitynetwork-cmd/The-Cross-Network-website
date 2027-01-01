--!strict
-- DataService - the only file that touches the save store.
--
-- Saves are MERGED, never overwritten (see Core/SaveData): the better score, star
-- count and time always wins. So a failed load followed by a save is safe, and
-- there is no session lock to get stuck behind.

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Config = require(ReplicatedStorage.Shared.Config.GameConfig)
local Net = require(ReplicatedStorage.Shared.Net)
local SaveData = require(ReplicatedStorage.Shared.Core.SaveData)

local DataService = {}

local saves: { [Player]: SaveData.Save } = {}
local dirty: { [Player]: boolean } = {}
local joining: { [Player]: boolean } = {}
local store: GlobalDataStore? = nil

--- Testing in Studio never touches the live game's saves.
function DataService.storeName(name: string): string
	return if RunService:IsStudio() then `Studio_{name}` else name
end

local function keyFor(player: Player): string
	return `Player_{player.UserId}`
end

local function send(player: Player)
	Net.get("Save"):FireClient(player, saves[player])
end

local function load(player: Player)
	if joining[player] then
		return
	end
	joining[player] = true
	saves[player] = SaveData.new() -- playable straight away, even if the store is slow
	local held = store
	if held then
		for attempt = 1, 3 do
			local ok, result = pcall(function()
				return held:GetAsync(keyFor(player))
			end)
			if ok then
				if saves[player] then
					-- They may already have finished a run while this was loading.
					saves[player] = SaveData.merge(saves[player], SaveData.clean(result))
				end
				break
			end
			warn(`[DataService] load failed for {player.UserId} (try {attempt}): {result}`)
			task.wait(2 ^ attempt)
		end
	end
	if player.Parent == Players and saves[player] then
		send(player)
	end
end

local function write(player: Player, save: SaveData.Save): boolean
	local held = store
	if not held then
		return false
	end
	local ok, err = pcall(function()
		held:UpdateAsync(keyFor(player), function(stored)
			return SaveData.merge(SaveData.clean(stored), save)
		end)
	end)
	if not ok then
		warn(`[DataService] save failed for {player.UserId}: {err}`)
	end
	return ok
end

local function flush(player: Player)
	local save = saves[player]
	if save and dirty[player] then
		dirty[player] = nil
		if not write(player, save) then
			dirty[player] = true
		end
	end
end

function DataService.get(player: Player): SaveData.Save?
	return saves[player]
end

--- Call after changing a player's save: tells the client and marks it for writing.
function DataService.changed(player: Player)
	dirty[player] = true
	send(player)
end

function DataService.start()
	local ok, result = pcall(function()
		return DataStoreService:GetDataStore(DataService.storeName(Config.Data.Store))
	end)
	if ok then
		store = result
	else
		warn(`[DataService] no save store, scores will last until you leave: {result}`)
	end

	Net.get("Hello").OnServerEvent:Connect(function(player)
		if saves[player] then
			send(player)
		end
	end)
	Players.PlayerAdded:Connect(load)
	for _, player in Players:GetPlayers() do
		task.spawn(load, player)
	end
	Players.PlayerRemoving:Connect(function(player)
		flush(player)
		saves[player] = nil
		dirty[player] = nil
		joining[player] = nil
	end)
	task.spawn(function()
		while true do
			task.wait(Config.Data.AutosaveSeconds)
			for _, player in Players:GetPlayers() do
				task.spawn(flush, player)
			end
		end
	end)
	game:BindToClose(function()
		local pending = 0
		for _, player in Players:GetPlayers() do
			pending += 1
			task.spawn(function()
				flush(player)
				pending -= 1
			end)
		end
		while pending > 0 do
			task.wait()
		end
	end)
end

return DataService
