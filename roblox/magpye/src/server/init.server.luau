--!strict
-- Magpye - server entry point.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

require(ReplicatedStorage.Shared.Net).create()

local DataService = require(script.Services.DataService)
local BoardService = require(script.Services.BoardService)
local RaceService = require(script.Services.RaceService)
local SpawnService = require(script.Services.SpawnService)

SpawnService.start()
DataService.start()
BoardService.start()
RaceService.start()

-- If this line is not in the Output window when you press Play, Studio is not
-- running this code: check that Rojo is connected, or reopen Magpye.rbxl.
print("[Magpye] Server started - build 1")
