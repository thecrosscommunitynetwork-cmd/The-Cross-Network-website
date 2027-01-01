--!strict
-- Obstacles - how big each obstacle is to the car. What it looks like is in
-- client/World/Props.luau. `height` matters for jumps: fly over it and you are safe.

export type Kind = { radius: number, height: number, label: string }

local Obstacles: { [string]: Kind } = {
	Cone = { radius = 2, height = 4, label = "Cone" },
	Tyres = { radius = 3.4, height = 5, label = "Tyre stack" },
	Barrier = { radius = 4.6, height = 4, label = "Barrier" },
	Sweeper = { radius = 4.4, height = 5, label = "Sliding barrier" },
	Log = { radius = 4.6, height = 3.5, label = "Log" },
	Rock = { radius = 3.6, height = 5, label = "Rock" },
	Stump = { radius = 2.8, height = 4, label = "Stump" },
	Boulder = { radius = 4.8, height = 8, label = "Boulder" },
	RollingLog = { radius = 4.2, height = 4, label = "Rolling log" },
	Cactus = { radius = 2.4, height = 11, label = "Cactus" },
	RedRock = { radius = 4.2, height = 6, label = "Rock" },
	Bones = { radius = 4, height = 5, label = "Old bones" },
	Tumbleweed = { radius = 3.4, height = 6, label = "Tumbleweed" },
	Termite = { radius = 3, height = 9, label = "Termite mound" },
	GumLog = { radius = 4.6, height = 3.5, label = "Fallen gum tree" },
	Kangaroo = { radius = 2.8, height = 8, label = "Kangaroo" },
}

return Obstacles
