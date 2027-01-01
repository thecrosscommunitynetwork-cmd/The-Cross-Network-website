--!strict
-- BoardService - the top ten for each level, across every server.

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config.GameConfig)
local DataService = require(script.Parent.DataService)
local Levels = require(ReplicatedStorage.Shared.Config.Levels)
local Net = require(ReplicatedStorage.Shared.Net)

local BoardService = {}

export type Row = { name: string, score: number, userId: number }

local stores: { [number]: OrderedDataStore } = {}
local boards: { [number]: { Row } } = {}
local names: { [number]: string } = {}

local function nameOf(userId: number): string
	if names[userId] then
		return names[userId]
	end
	local player = Players:GetPlayerByUserId(userId)
	if player then
		names[userId] = player.Name
		return player.Name
	end
	local ok, name = pcall(function()
		return Players:GetNameFromUserIdAsync(userId)
	end)
	if ok then
		names[userId] = name
		return name
	end
	return "Racer"
end

local function refresh(levelId: number)
	local store = stores[levelId]
	if not store then
		return
	end
	local ok, pages = pcall(function()
		return store:GetSortedAsync(false, Config.Data.BoardSize)
	end)
	if not ok then
		warn(`[BoardService] could not read level {levelId}: {pages}`)
		return
	end
	local rows: { Row } = {}
	for _, entry in pages:GetCurrentPage() do
		local userId = tonumber(entry.key)
		if userId then
			table.insert(rows, { name = nameOf(userId), score = entry.value, userId = userId })
		end
	end
	boards[levelId] = rows
	-- Tell everyone: whoever joins first asks before the store has answered.
	Net.get("Board"):FireAllClients(levelId, rows)
end

--- Show a new score on this server's board at once; the store catches up behind it.
local function slotIn(levelId: number, player: Player, score: number)
	local rows = boards[levelId] or {}
	for index = #rows, 1, -1 do
		if rows[index].userId == player.UserId then
			table.remove(rows, index)
		end
	end
	table.insert(rows, { name = player.Name, score = score, userId = player.UserId })
	table.sort(rows, function(a: any, b: any)
		return a.score > b.score
	end)
	while #rows > Config.Data.BoardSize do
		table.remove(rows)
	end
	boards[levelId] = rows
end

function BoardService.submit(player: Player, levelId: number, score: number)
	slotIn(levelId, player, score)
	Net.get("Board"):FireClient(player, levelId, boards[levelId])
	local store = stores[levelId]
	if not store then
		return
	end
	task.spawn(function()
		local ok, err = pcall(function()
			store:UpdateAsync(tostring(player.UserId), function(old: number?): any
				return math.max(old or 0, score)
			end)
		end)
		if not ok then
			warn(`[BoardService] could not post a score: {err}`)
		end
	end)
end

function BoardService.start()
	for _, level in Levels do
		local ok, store = pcall(function()
			return DataStoreService:GetOrderedDataStore(DataService.storeName(Config.Data.Board .. level.id))
		end)
		if ok then
			stores[level.id] = store
		end
		boards[level.id] = {}
	end

	Net.get("WantBoard").OnServerEvent:Connect(function(player, levelId: unknown)
		if type(levelId) == "number" and boards[levelId] then
			Net.get("Board"):FireClient(player, levelId, boards[levelId])
		end
	end)

	task.spawn(function()
		while true do
			for _, level in Levels do
				refresh(level.id)
			end
			task.wait(Config.Data.BoardSeconds)
		end
	end)
end

return BoardService
