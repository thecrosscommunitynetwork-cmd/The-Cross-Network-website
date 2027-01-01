--!strict
-- Sounds - every sound in the game. A blank id is simply silent.
--
-- The "rbxasset://" ones ship inside the Roblox app, so they need no upload. To
-- use something better: Studio > Toolbox > Audio, right-click > Copy Asset ID,
-- and paste it here as "rbxassetid://123456".

export type Sound = { id: string, volume: number, pitch: number, looped: boolean? }

local Sounds: { [string]: Sound } = {
	Coin = { id = "rbxasset://sounds/electronicpingshort.wav", volume = 0.35, pitch = 1.5 },
	Shiny = { id = "rbxasset://sounds/electronicpingshort.wav", volume = 0.6, pitch = 0.9 },
	Hit = { id = "rbxasset://sounds/collide.wav", volume = 0.8, pitch = 0.8 },
	Boost = { id = "rbxasset://sounds/swoosh.wav", volume = 0.8, pitch = 0.8 },
	Jump = { id = "rbxasset://sounds/action_jump.mp3", volume = 0.5, pitch = 0.9 },
	Land = { id = "rbxasset://sounds/action_jump_land.mp3", volume = 0.6, pitch = 0.8 },
	Slick = { id = "rbxasset://sounds/impact_water.mp3", volume = 0.3, pitch = 1.3 },
	Count = { id = "rbxasset://sounds/electronicpingshort.wav", volume = 0.6, pitch = 0.6 },
	Go = { id = "rbxasset://sounds/electronicpingshort.wav", volume = 0.8, pitch = 1.2 },
	Click = { id = "rbxasset://sounds/clickfast.wav", volume = 0.5, pitch = 1 },
	Finish = { id = "rbxasset://sounds/victory.wav", volume = 0.5, pitch = 1 },

	-- Loops. Wind rises with speed. Engine and Music are yours to choose.
	Wind = { id = "rbxasset://sounds/action_falling.mp3", volume = 0.35, pitch = 1, looped = true },
	Engine = { id = "", volume = 0.4, pitch = 1, looped = true },
	Music = { id = "", volume = 0.25, pitch = 1, looped = true },
}

return Sounds
