--!strict
-- Props - everything that stands on the ground, built from plain parts.
--
-- Each builder draws one thing standing at the origin, on y = 0, facing -Z.
-- To restyle something, change its builder. To add an obstacle, add a builder
-- here AND its size in Config/Obstacles.luau (the tests check the two match).

local M = Enum.Material
local rgb = Color3.fromRGB

local Props = {}

export type Kit = {
	block: (size: Vector3, at: CFrame, color: Color3, material: Enum.Material?) -> BasePart,
	ball: (size: number, at: CFrame, color: Color3, material: Enum.Material?) -> BasePart,
	-- a cylinder standing upright: height, width
	post: (height: number, width: number, at: CFrame, color: Color3, material: Enum.Material?) -> BasePart,
	wedge: (size: Vector3, at: CFrame, color: Color3, material: Enum.Material?) -> BasePart,
	rand: (low: number, high: number) -> number,
}

local UPRIGHT = CFrame.Angles(0, 0, math.pi / 2)

local function at(x: number, y: number, z: number): CFrame
	return CFrame.new(x, y, z)
end
local function turn(x: number, y: number, z: number): CFrame
	return CFrame.Angles(math.rad(x), math.rad(y), math.rad(z))
end

local WOOD, BARK, CUT = rgb(126, 88, 56), rgb(92, 64, 44), rgb(214, 176, 124)
local RED, CREAM, DARK = rgb(226, 58, 54), rgb(248, 246, 240), rgb(40, 40, 46)
local RUST = rgb(178, 82, 50)

local builders: { [string]: (Kit) -> () } = {}

--- OBSTACLES -----------------------------------------------------------------

function builders.Cone(k)
	local orange = rgb(255, 112, 32)
	k.block(Vector3.new(3.4, 0.4, 3.4), at(0, 0.2, 0), orange)
	k.post(1.4, 2.3, at(0, 1.1, 0), orange)
	k.post(1, 1.7, at(0, 2.3, 0), CREAM)
	k.post(1.2, 1.1, at(0, 3.3, 0), orange)
end

function builders.Tyres(k)
	for index, spot in { at(-1.7, 0, 0.9), at(1.7, 0, 0.9), at(0, 0, -1.8) } do
		for level = 0, 2 do
			local color = if level == 1 and index % 2 == 1 then CREAM else DARK
			k.post(1.5, 3.3, spot * at(0, 0.8 + level * 1.5, 0), color)
		end
	end
end

function builders.Barrier(k)
	for index = 0, 3 do
		k.block(
			Vector3.new(2.3, 2.6, 1.6),
			at(-3.45 + index * 2.3, 1.9, 0),
			if index % 2 == 0 then RED else CREAM
		)
	end
	k.block(Vector3.new(9.4, 0.7, 2.8), at(0, 0.35, 0), DARK)
end

function builders.Sweeper(k)
	local glow = rgb(255, 60, 120)
	k.block(Vector3.new(8.4, 2.4, 1.8), at(0, 2.4, 0), DARK, M.Metal)
	k.block(Vector3.new(8.6, 0.6, 2), at(0, 3.2, 0), glow, M.Neon)
	k.block(Vector3.new(8.6, 0.6, 2), at(0, 1.6, 0), glow, M.Neon)
	k.ball(2.2, at(-3.4, 1.1, 0), rgb(90, 92, 110), M.Metal)
	k.ball(2.2, at(3.4, 1.1, 0), rgb(90, 92, 110), M.Metal)
end

local function log(k: Kit, length: number, width: number, bark: Color3)
	local body = k.post(length, width, at(0, width / 2, 0) * UPRIGHT, bark, M.Wood)
	body.Name = "Body"
	for _, side in { -1, 1 } do
		k.post(0.2, width * 0.82, at(side * (length / 2 + 0.05), width / 2, 0) * UPRIGHT, CUT, M.Wood)
	end
end
function builders.Log(k)
	log(k, 9.4, 3, WOOD)
	k.post(2.4, 0.9, at(2, 2.9, 0.5) * turn(20, 0, -25), WOOD, M.Wood)
end
function builders.RollingLog(k)
	log(k, 8.4, 3.8, rgb(150, 100, 60))
	k.post(0.5, 4, at(-2.4, 1.9, 0) * UPRIGHT, rgb(255, 196, 60), M.SmoothPlastic)
	k.post(0.5, 4, at(2.4, 1.9, 0) * UPRIGHT, rgb(255, 196, 60), M.SmoothPlastic)
end
function builders.GumLog(k)
	log(k, 9.4, 2.8, rgb(216, 204, 188))
	k.post(3, 0.8, at(-2, 3, 0) * turn(-18, 0, 32), rgb(216, 204, 188), M.Wood)
	k.post(2.2, 0.7, at(2.6, 2.8, 0.4) * turn(30, 0, -20), rgb(200, 186, 168), M.Wood)
end

local function rocks(k: Kit, size: number, color: Color3, material: Enum.Material)
	k.block(
		Vector3.new(size, size * 0.8, size * 0.9),
		at(0, size * 0.32, 0) * turn(8, 24, 6),
		color,
		material
	)
	k.block(
		Vector3.new(size * 0.66, size * 0.62, size * 0.7),
		at(size * 0.34, size * 0.24, size * 0.26) * turn(-10, 60, 14),
		color:Lerp(Color3.new(0, 0, 0), 0.12),
		material
	)
	k.block(
		Vector3.new(size * 0.6, size * 0.5, size * 0.6),
		at(-size * 0.36, size * 0.2, -size * 0.2) * turn(12, -30, -8),
		color:Lerp(Color3.new(1, 1, 1), 0.1),
		material
	)
end
function builders.Rock(k)
	rocks(k, 5.4, rgb(132, 134, 138), M.Slate)
end
function builders.Boulder(k)
	rocks(k, 7.8, rgb(146, 140, 134), M.Slate)
end
function builders.RedRock(k)
	rocks(k, 6.6, RUST, M.Sandstone)
end

function builders.Stump(k)
	k.post(2.8, 4, at(0, 1.4, 0), BARK, M.Wood)
	k.post(0.2, 3.4, at(0, 2.9, 0), CUT, M.Wood)
	for index = 0, 3 do
		k.wedge(Vector3.new(1, 1.4, 2), turn(0, index * 90 + 20, 0) * at(0, 0.7, -2.4), BARK, M.Wood)
	end
end

local function cactus(k: Kit, height: number, flower: boolean)
	local green, pale = rgb(74, 142, 78), rgb(96, 166, 92)
	k.post(height, 2.1, at(0, height / 2, 0), green)
	k.ball(2.1, at(0, height, 0), green)
	k.post(2.2, 1.3, at(1.5, height * 0.45, 0) * UPRIGHT, pale)
	k.post(height * 0.34, 1.3, at(2.4, height * 0.45 + height * 0.16, 0), pale)
	k.ball(1.3, at(2.4, height * 0.79, 0), pale)
	k.post(2, 1.2, at(-1.4, height * 0.6, 0) * UPRIGHT, pale)
	k.post(height * 0.24, 1.2, at(-2.2, height * 0.72, 0), pale)
	k.ball(1.2, at(-2.2, height * 0.84, 0), pale)
	if flower then
		k.ball(1, at(0, height + 1, 0), rgb(255, 92, 150))
	end
end
function builders.Cactus(k)
	cactus(k, 9, true)
end

function builders.Bones(k)
	local bone = rgb(244, 236, 216)
	k.ball(3, at(0, 1.6, -2.4), bone)
	k.block(Vector3.new(1.7, 1.3, 2), at(0, 1, -4), bone)
	for _, side in { -1, 1 } do
		k.post(3.2, 0.6, at(side * 2.2, 2.9, -2.4) * turn(0, 0, side * -52), bone)
		k.ball(0.7, at(side * 0.75, 1.9, -3.7), DARK)
	end
	for index = 0, 2 do
		for _, side in { -1, 1 } do
			k.post(3.8, 0.5, at(side * 1.3, 1.7, 0.4 + index * 1.5) * turn(0, 0, side * 24), bone)
		end
	end
	k.post(5, 0.7, at(0, 3.3, 1.6) * turn(90, 0, 0), bone)
end

function builders.Tumbleweed(k)
	local straw = rgb(182, 140, 82)
	k.ball(4.6, at(0, 3.2, 0), rgb(150, 112, 64), M.Fabric)
	for index = 0, 5 do
		local ring = CFrame.Angles(math.rad(index * 60), math.rad(index * 37), 0)
		k.block(Vector3.new(6.3, 0.35, 0.35), at(0, 3.2, 0) * ring, straw, M.Wood)
		k.block(Vector3.new(0.35, 0.35, 6), at(0, 3.2, 0) * ring, straw, M.Wood)
	end
end

local function termite(k: Kit, height: number)
	local clay = rgb(168, 76, 44)
	k.post(height * 0.5, height * 0.62, at(0, height * 0.25, 0), clay, M.Sandstone)
	k.post(height * 0.45, height * 0.44, at(0.2, height * 0.6, 0.1), rgb(182, 86, 50), M.Sandstone)
	k.ball(height * 0.42, at(0.3, height * 0.84, 0.1), rgb(192, 96, 58), M.Sandstone)
	k.post(height * 0.5, height * 0.26, at(-height * 0.24, height * 0.25, height * 0.14), clay, M.Sandstone)
	k.ball(height * 0.26, at(-height * 0.24, height * 0.5, height * 0.14), clay, M.Sandstone)
end
function builders.Termite(k)
	termite(k, 8.6)
end

-- Faces +X or -X when it hops across the road; LevelBuilder turns it.
function builders.Kangaroo(k)
	local fur, belly = rgb(176, 116, 74), rgb(232, 200, 164)
	k.ball(3.6, at(0, 3.2, 0.5), fur)
	k.block(Vector3.new(2.3, 3.6, 2.2), at(0, 4.7, -0.2) * turn(-16, 0, 0), fur)
	k.block(Vector3.new(1.6, 2.8, 0.3), at(0, 4.3, -1.35) * turn(-16, 0, 0), belly)
	k.ball(2, at(0, 7, -1), fur)
	k.block(Vector3.new(1, 0.9, 1.5), at(0, 6.8, -2.2), fur)
	k.block(Vector3.new(0.7, 0.5, 0.3), at(0, 6.95, -3), DARK)
	for _, side in { -1, 1 } do
		k.block(Vector3.new(0.6, 1.9, 0.35), at(side * 0.55, 8.5, -0.7) * turn(8, 0, side * -12), fur)
		k.ball(0.45, at(side * 0.75, 7.3, -1.75), DARK)
		k.block(Vector3.new(0.5, 1.8, 0.5), at(side * 1.1, 4.7, -1.7) * turn(40, 0, 0), fur)
		k.block(Vector3.new(0.9, 2.2, 1.6), at(side * 1.4, 2, 0.5) * turn(-14, 0, 0), fur)
		k.block(Vector3.new(0.9, 0.6, 3.2), at(side * 1.4, 0.5, -0.6), fur)
	end
	k.block(Vector3.new(0.9, 0.9, 4.4), at(0, 1.9, 3.6) * turn(24, 0, 0), fur)
end

--- SCENERY -------------------------------------------------------------------

function builders.RoundTree(k)
	local scale = k.rand(0.8, 1.35)
	local green = rgb(86, 158, 72):Lerp(rgb(126, 182, 76), k.rand(0, 1))
	k.post(9 * scale, 2 * scale, at(0, 4.5 * scale, 0), BARK, M.Wood)
	k.ball(13 * scale, at(0, 13 * scale, 0), green, M.Grass)
	k.ball(9 * scale, at(4 * scale, 10.5 * scale, 2 * scale), green:Lerp(DARK, 0.1), M.Grass)
	k.ball(8 * scale, at(-3.6 * scale, 11 * scale, -2 * scale), green:Lerp(CREAM, 0.08), M.Grass)
end

local function pine(k: Kit, snowy: boolean)
	local scale = k.rand(0.85, 1.5)
	local green = rgb(44, 96, 60):Lerp(rgb(70, 124, 64), k.rand(0, 1))
	k.post(7 * scale, 1.9 * scale, at(0, 3.5 * scale, 0), BARK, M.Wood)
	for tier = 0, 3 do
		local width = (12 - tier * 2.7) * scale
		local y = (6.5 + tier * 4) * scale
		k.post(2.6 * scale, width, at(0, y, 0), green:Lerp(CREAM, tier * 0.03), M.Grass)
		k.post(2 * scale, width * 0.66, at(0, y + 2 * scale, 0), green, M.Grass)
		if snowy then
			k.post(0.5 * scale, width * 0.84, at(0, y + 1.4 * scale, 0), rgb(240, 246, 252), M.Snow)
		end
	end
	k.ball(2.4 * scale, at(0, 21.5 * scale, 0), if snowy then rgb(240, 246, 252) else green)
end
function builders.Pine(k)
	pine(k, false)
end
function builders.SnowPine(k)
	pine(k, true)
end

function builders.Bush(k)
	for index = 0, 2 do
		local size = k.rand(3.4, 5.6)
		k.ball(size, at(index * 2.6 - 2.6, size * 0.34, k.rand(-1.5, 1.5)), rgb(76, 138, 62), M.Grass)
	end
end
function builders.Hedge(k)
	k.block(Vector3.new(16, 4, 3), at(0, 2, 0), rgb(72, 136, 62), M.Grass)
end
function builders.Flag(k)
	local color = ({ RED, rgb(255, 196, 46), rgb(52, 132, 235), DARK })[math.floor(k.rand(1, 4.99))]
	k.post(20, 0.6, at(0, 10, 0), CREAM, M.Metal)
	k.block(Vector3.new(0.3, 10, 4), at(0, 14.5, 2.2), color, M.Fabric)
end
function builders.Stand(k)
	-- Grandstand. LevelBuilder turns scenery so that -Z faces the road.
	local shirts = { RED, CREAM, rgb(255, 196, 46), rgb(52, 132, 235), rgb(90, 190, 110), DARK }
	for row = 0, 4 do
		k.block(Vector3.new(34, 2, 4), at(0, 2 + row * 2, row * 4), rgb(168, 174, 188), M.Concrete)
		for seat = 0, 9 do
			if k.rand(0, 1) < 0.72 then
				local color = shirts[math.floor(k.rand(1, #shirts + 0.99))]
				local spot = at(-14.5 + seat * 3.2 + k.rand(-0.4, 0.4), 4 + row * 2, row * 4)
				k.block(Vector3.new(1.6, 2, 1.1), spot, color)
				k.ball(1.3, spot * at(0, 1.6, 0), rgb(232, 190, 150))
			end
		end
	end
	for _, x in { -16, 16 } do
		k.post(20, 0.9, at(x, 10, 17), CREAM, M.Metal)
	end
	k.block(Vector3.new(36, 0.6, 22), at(0, 20, 8.5) * turn(-6, 0, 0), RED, M.Metal)
end

function builders.Stones(k)
	rocks(k, k.rand(5, 10), rgb(128, 130, 132), M.Slate)
end
function builders.Crag(k)
	local grey = rgb(122, 124, 130)
	local tall = k.rand(22, 40)
	k.block(Vector3.new(16, tall, 14), at(0, tall * 0.36, 0) * turn(6, 20, -5), grey, M.Rock)
	k.block(
		Vector3.new(11, tall * 0.7, 12),
		at(9, tall * 0.22, 4) * turn(-8, 50, 9),
		grey:Lerp(DARK, 0.12),
		M.Rock
	)
	k.block(
		Vector3.new(11, 2.4, 10),
		at(-0.6, tall * 0.86, 0.6) * turn(6, 20, -5),
		rgb(240, 246, 252),
		M.Snow
	)
end

function builders.Tower(k)
	local tall, wide = k.rand(44, 120), k.rand(22, 34)
	local body = rgb(44, 46, 76):Lerp(rgb(70, 58, 104), k.rand(0, 1))
	local glow = ({ rgb(255, 214, 120), rgb(96, 226, 255), rgb(255, 112, 200) })[math.floor(k.rand(1, 3.99))]
	k.block(Vector3.new(wide, tall, wide), at(0, tall / 2, wide / 2), body, M.Concrete)
	for strip = 1, math.floor(tall / 14) do
		if k.rand(0, 1) < 0.8 then
			k.block(
				Vector3.new(wide * k.rand(0.4, 0.86), 2.4, 0.5),
				at(0, strip * 13 - 3, -0.1),
				glow,
				M.Neon
			)
		end
	end
	k.block(Vector3.new(wide + 1, 1, wide + 1), at(0, tall + 0.5, wide / 2), glow, M.Neon)
end
function builders.Lamp(k)
	k.post(20, 0.9, at(0, 10, 0), rgb(90, 94, 120), M.Metal)
	k.block(Vector3.new(0.7, 0.7, 8), at(0, 20, -3.6), rgb(90, 94, 120), M.Metal)
	k.block(Vector3.new(1.8, 0.6, 3.6), at(0, 19.5, -6.4), rgb(255, 232, 180), M.Neon)
end
function builders.Billboard(k)
	local pink = rgb(255, 84, 180)
	k.post(18, 1.2, at(-8, 9, 0), DARK, M.Metal)
	k.post(18, 1.2, at(8, 9, 0), DARK, M.Metal)
	k.block(Vector3.new(26, 12, 1), at(0, 22, 0), rgb(24, 24, 40))
	k.block(Vector3.new(27, 0.8, 1.4), at(0, 28.2, 0), pink, M.Neon)
	k.block(Vector3.new(27, 0.8, 1.4), at(0, 15.8, 0), pink, M.Neon)
	-- A magpie and a coin.
	k.ball(6, at(-4, 21.6, -0.8), DARK)
	k.ball(3.4, at(-4, 21, -2.6), CREAM)
	k.wedge(Vector3.new(1.2, 1.2, 2.4), at(-0.2, 23, -0.9) * turn(0, -90, 0), rgb(255, 190, 46))
	k.post(0.6, 6, at(6, 22, -0.9) * turn(90, 0, 0), rgb(255, 204, 64), M.Neon)
end

function builders.TallCactus(k)
	cactus(k, k.rand(10, 18), k.rand(0, 1) < 0.3)
end
function builders.RedStones(k)
	rocks(k, k.rand(6, 13), rgb(196, 130, 82), M.Sandstone)
end
function builders.DeadTree(k)
	local grey = rgb(150, 122, 96)
	k.post(11, 1.6, at(0, 5.5, 0), grey, M.Wood)
	k.post(7, 0.9, at(2.2, 10, 0) * turn(0, 0, -38), grey, M.Wood)
	k.post(6, 0.8, at(-2, 9, 0.6) * turn(14, 0, 42), grey, M.Wood)
	k.post(4, 0.6, at(0.4, 12.4, -1) * turn(-24, 0, 8), grey, M.Wood)
end
function builders.Arch(k)
	local stone = rgb(200, 128, 80)
	k.block(Vector3.new(10, 30, 11), at(-15, 14, 0) * turn(0, 10, -5), stone, M.Sandstone)
	k.block(Vector3.new(11, 26, 12), at(15, 12, 0) * turn(0, -14, 7), stone:Lerp(DARK, 0.08), M.Sandstone)
	k.block(Vector3.new(42, 9, 11), at(0, 30, 0) * turn(0, 2, 3), stone:Lerp(CREAM, 0.08), M.Sandstone)
end

function builders.GumTree(k)
	local bark, leaf = rgb(226, 214, 198), rgb(126, 148, 96)
	local scale = k.rand(0.9, 1.4)
	k.post(14 * scale, 1.9 * scale, at(0, 7 * scale, 0) * turn(0, 0, 4), bark, M.Wood)
	k.post(9 * scale, 1.1 * scale, at(2.6 * scale, 15 * scale, 0) * turn(0, 0, -36), bark, M.Wood)
	k.post(8 * scale, 1 * scale, at(-3 * scale, 14.6 * scale, 0.6) * turn(10, 0, 40), bark, M.Wood)
	for _, spot in { at(6, 18.6, 0), at(-6, 18, 1.4), at(0, 20.5, -1.6) } do
		local size = k.rand(8, 11) * scale
		k.ball(size, CFrame.new(spot.Position * scale), leaf:Lerp(rgb(150, 160, 100), k.rand(0, 1)), M.Grass)
	end
end
function builders.Spinifex(k)
	for _ = 1, 3 do
		local size = k.rand(2.6, 4.8)
		k.ball(size, at(k.rand(-4, 4), size * 0.22, k.rand(-4, 4)), rgb(206, 182, 104), M.Grass)
	end
end
function builders.TermiteHill(k)
	termite(k, k.rand(9, 15))
end
function builders.Windmill(k)
	local steel = rgb(170, 172, 178)
	for _, leg in { { -3, -3 }, { 3, -3 }, { -3, 3 }, { 3, 3 } } do
		k.post(30, 0.6, at(leg[1] * 0.6, 15, leg[2] * 0.6) * turn(-leg[2] * 2, 0, leg[1] * 2), steel, M.Metal)
	end
	for blade = 0, 7 do
		k.block(
			Vector3.new(1.9, 6.4, 0.2),
			at(0, 31, -2.4) * turn(0, 0, blade * 45) * at(0, 3.8, 0),
			steel,
			M.Metal
		)
	end
	k.block(Vector3.new(0.3, 3.4, 5), at(0, 31, 2.6), RED, M.Metal)
	k.post(7, 11, at(15, 3.5, 4), rgb(150, 156, 160), M.CorrodedMetal)
end
function builders.RoadSign(k)
	local yellow = rgb(255, 200, 40)
	k.post(8, 0.5, at(0, 4, 0), rgb(120, 122, 126), M.Metal)
	k.block(Vector3.new(4.6, 4.6, 0.3), at(0, 9, 0) * turn(0, 0, 45), yellow)
	-- A hopping kangaroo, in silhouette.
	k.ball(1.5, at(-0.2, 8.8, -0.2), DARK)
	k.ball(0.8, at(0.9, 10, -0.2), DARK)
	k.block(Vector3.new(0.5, 1.5, 0.3), at(0.4, 9.5, -0.2) * turn(0, 0, -34), DARK)
	k.block(Vector3.new(1.9, 0.35, 0.3), at(-1.4, 8.4, -0.2) * turn(0, 0, 22), DARK)
	k.block(Vector3.new(1.2, 0.35, 0.3), at(0.3, 7.9, -0.2) * turn(0, 0, -18), DARK)
end

--- Names of everything that can be built, for the tests.
function Props.names(): { string }
	local names = {}
	for name in builders do
		table.insert(names, name)
	end
	return names
end

--- Build a prop and stand it at `where`.
function Props.build(name: string, where: CFrame, rand: (number, number) -> number): Model
	local builder = builders[name]
	assert(builder, `no prop called {name}`)
	local model = Instance.new("Model")
	model.Name = name
	-- Without this, Roblox would pivot it about its middle and moving it would sink it.
	model.WorldPivot = where

	local function finish(
		part: BasePart,
		size: Vector3,
		offset: CFrame,
		color: Color3,
		material: Enum.Material?
	)
		part.Size = size
		part.CFrame = where * offset
		part.Color = color
		part.Material = material or M.SmoothPlastic
		part.Anchored = true
		part.CanCollide = false
		part.CanTouch = false
		part.CanQuery = false
		part.Parent = model
		return part
	end
	local function plain(shape: Enum.PartType): Part
		local part = Instance.new("Part")
		part.Shape = shape
		part.TopSurface = Enum.SurfaceType.Smooth
		part.BottomSurface = Enum.SurfaceType.Smooth
		return part
	end
	builder({
		block = function(size, offset, color, material)
			return finish(plain(Enum.PartType.Block), size, offset, color, material)
		end,
		ball = function(size, offset, color, material)
			return finish(plain(Enum.PartType.Ball), Vector3.new(size, size, size), offset, color, material)
		end,
		post = function(height, width, offset, color, material)
			local size = Vector3.new(height, width, width)
			return finish(plain(Enum.PartType.Cylinder), size, offset * UPRIGHT, color, material)
		end,
		wedge = function(size, offset, color, material)
			return finish(Instance.new("WedgePart"), size, offset, color, material)
		end,
		rand = rand,
	})
	return model
end

return Props
