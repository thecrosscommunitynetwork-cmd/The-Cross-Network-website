--!strict
-- LevelBuilder - turns a level's data into the course you see.
--
-- Every client builds only the level it is looking at, and nothing here affects
-- the rules: the car, coins and obstacles are all worked out in Core. So a part
-- that fails to appear can never change a score.

local Debris = game:GetService("Debris")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage.Shared
local Ground = require(Shared.Core.Ground)
local Layout = require(Shared.Core.Layout)
local Levels = require(Shared.Config.Levels)
local Look = require(script.Parent.Look)
local Props = require(script.Parent.Props)
local Rng = require(Shared.Core.Rng)
local Track = require(Shared.Core.Track)

local M = Enum.Material
local GOLD = Color3.fromRGB(255, 200, 48)
local SHINY = Color3.fromRGB(70, 232, 255)
local SEGMENT = 8 -- shortest piece of road
local LONGEST = 64 -- straights are merged up to this
local NEAR = 700 -- studs ahead that coins and movers animate

local LevelBuilder = {}
LevelBuilder.__index = LevelBuilder

type Prop = { model: Model, obstacle: Layout.Obstacle, gone: boolean }
type CoinPart = { part: BasePart, coin: Layout.Coin, base: CFrame, taken: boolean }

export type World = typeof(setmetatable(
	{} :: {
		level: Levels.Level,
		track: Track.Track,
		layout: Layout.Layout,
		look: Look.Look,
		folder: Folder,
		coins: { CoinPart },
		props: { [number]: Prop },
		movers: { Prop },
		spin: number,
	},
	LevelBuilder
))

--- Work in slices so the screen keeps moving while a course is built.
type Pace = () -> boolean -- returns false if the build has been cancelled
local function makePace(isCancelled: () -> boolean): Pace
	local sliceStart = os.clock()
	return function()
		if os.clock() - sliceStart > 0.008 then
			task.wait()
			sliceStart = os.clock()
		end
		return not isCancelled()
	end
end

local function part(
	size: Vector3,
	where: CFrame,
	color: Color3,
	material: Enum.Material,
	parent: Instance
): Part
	local p = Instance.new("Part")
	p.Size = size
	p.CFrame = where
	p.Color = color
	p.Material = material
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end

local function roadFrame(track: Track.Track, s: number, d: number, up: number): CFrame
	local x, y, z, heading = Track.toWorld(track, s, d)
	local _, slope = Track.surface(track, s)
	return CFrame.new(x, y, z)
		* CFrame.Angles(0, heading, 0)
		* CFrame.Angles(math.atan(slope), 0, 0)
		* CFrame.new(0, up, 0)
end

local function label(text: string, face: Enum.NormalId, color: Color3, on: BasePart)
	local gui = Instance.new("SurfaceGui")
	gui.Face = face
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 20
	gui.LightInfluence = 0.4
	local words = Instance.new("TextLabel")
	words.Size = UDim2.fromScale(1, 1)
	words.BackgroundTransparency = 1
	words.Font = Enum.Font.FredokaOne
	words.Text = text
	words.TextColor3 = color
	words.TextScaled = true
	words.Parent = gui
	gui.Parent = on
end

--- TERRAIN -------------------------------------------------------------------

local function buildTerrain(
	level: Levels.Level,
	track: Track.Track,
	look: Look.Look,
	pace: Pace
): Ground.Ground?
	local terrain = Workspace.Terrain
	terrain:Clear()
	pcall(function()
		terrain:SetMaterialColor(look.ground, look.groundColor)
	end)
	local ground = Ground.new(level, track)

	local minX, maxX = Track.range(track.xs)
	local minZ, maxZ = Track.range(track.zs)

	-- Flat open country, in tiles.
	local margin, tile = 700, 512
	local top = math.floor(ground.farY / 4) * 4
	for x = math.floor((minX - margin) / tile) * tile, maxX + margin, tile do
		for z = math.floor((minZ - margin) / tile) * tile, maxZ + margin, tile do
			terrain:FillBlock(
				CFrame.new(x + tile / 2, top - 6, z + tile / 2),
				Vector3.new(tile, 12, tile),
				look.ground
			)
			if not pace() then
				return nil
			end
		end
	end

	-- The sculpted corridor either side of the road.
	local CHUNK = 64
	local across = CHUNK / 4
	local edgeX, edgeZ = Ground.REACH, Ground.REACH
	for cx = math.floor((minX - edgeX) / CHUNK), math.floor((maxX + edgeX) / CHUNK) do
		for cz = math.floor((minZ - edgeZ) / CHUNK), math.floor((maxZ + edgeZ) / CHUNK) do
			local x0, z0 = cx * CHUNK, cz * CHUNK
			if (Ground.nearest(ground, x0 + CHUNK / 2, z0 + CHUNK / 2)) > Ground.REACH + CHUNK then
				continue
			end
			local heights = table.create(across * across, 0)
			local low: number, high: number = math.huge, -math.huge
			for ix = 1, across do
				for iz = 1, across do
					local h = Ground.height(ground, x0 + ix * 4 - 2, z0 + iz * 4 - 2, look.bank)
					h = math.max(h, top)
					heights[(ix - 1) * across + iz] = h
					low = math.min(low, h)
					high = math.max(high, h)
				end
			end
			if high > top + 0.2 then
				local y0 = math.floor((math.min(low, top + 4) - 8) / 4) * 4
				local y1 = math.ceil((high + 5) / 4) * 4
				local tall = (y1 - y0) // 4
				local materials = table.create(across)
				local occupancy = table.create(across)
				for ix = 1, across do
					local matX, occX = table.create(tall), table.create(tall)
					for iy = 1, tall do
						local matY, occY = table.create(across), table.create(across)
						local floor = y0 + (iy - 1) * 4
						for iz = 1, across do
							local fill = math.clamp((heights[(ix - 1) * across + iz] - floor) / 4, 0, 1)
							matY[iz] = if fill > 0 then look.ground else M.Air
							occY[iz] = fill
						end
						matX[iy], occX[iy] = matY, occY
					end
					materials[ix], occupancy[ix] = matX, occX
				end
				local region = Region3.new(Vector3.new(x0, y0, z0), Vector3.new(x0 + CHUNK, y1, z0 + CHUNK))
				terrain:WriteVoxels(region, 4, materials, occupancy)
			end
			if not pace() then
				return nil
			end
		end
	end
	return ground
end

--- ROAD ----------------------------------------------------------------------

local function buildRoad(
	level: Levels.Level,
	track: Track.Track,
	look: Look.Look,
	folder: Folder,
	pace: Pace
): boolean
	local s, index = 0, 0
	while s < track.totalS - 1 do
		-- Grow the piece while the road stays straight and even.
		local length = SEGMENT
		local _, slope = Track.surface(track, s + 1)
		local _, _, _, heading = Track.at(track, s)
		while length < LONGEST and s + length + SEGMENT <= track.totalS do
			local _, _, _, headingThen = Track.at(track, s + length + SEGMENT)
			local _, slopeThen = Track.surface(track, s + length + SEGMENT - 1)
			if math.abs(headingThen - heading) > 0.05 or math.abs(slopeThen - slope) * length > 0.2 then
				break
			end
			length += SEGMENT
		end
		length = math.min(length, track.totalS - s)
		index += 1

		local function strip(
			d: number,
			width: number,
			up: number,
			thick: number,
			color: Color3,
			material: Enum.Material
		)
			local x0, y0, z0, h0 = Track.toWorld(track, s, d)
			local x1, y1, z1, h1 = Track.toWorld(track, s + length, d)
			local a, b = Vector3.new(x0, y0, z0), Vector3.new(x1, y1, z1)
			local span = (b - a).Magnitude
			-- Overlap on bends so the outside edge has no gaps.
			local extra = math.abs(h1 - h0) * width * 0.5 + 0.1
			local lift = up + (index % 2) * 0.02 -- neighbours never share a plane, so no flicker
			part(
				Vector3.new(width, thick, span + extra),
				CFrame.lookAt((a + b) / 2, b) * CFrame.new(0, lift - thick / 2, 0),
				color,
				material,
				folder
			)
		end

		strip(0, level.halfWidth * 2, 0, 2, look.roadColor, look.road)
		local bend = math.abs(Track.curveAt(track, s + length / 2)) > 1 / 420
		local edge = if bend and index % 2 == 0 then look.edgeAlt else look.edge
		for _, side in { -1, 1 } do
			strip(side * (level.halfWidth - 0.6), 1.6, 0.3, 1, edge, look.edgeMaterial)
			local out = side * (level.halfWidth + level.shoulder)
			if look.fence == "Rail" then
				strip(out, 0.6, 3.4, 1.5, look.fenceColor, M.Metal)
			elseif look.fence == "Neon" then
				strip(out, 1.2, 2.6, 2.8, Color3.fromRGB(40, 42, 62), M.Concrete)
				strip(out, 0.8, 3.1, 0.5, look.fenceColor, M.Neon)
			elseif look.fence == "Logs" then
				strip(out, 0.9, 3.2, 0.9, look.fenceColor, M.Wood)
			else
				strip(out, 0.2, 3.3, 0.2, look.fenceColor, M.Metal)
				strip(out, 0.2, 2, 0.2, look.fenceColor, M.Metal)
			end
		end
		if look.dashes and index % 2 == 1 then
			strip(0, 0.9, 0.16, 1, Color3.fromRGB(240, 240, 240), M.SmoothPlastic)
		end
		s += length
		if not pace() then
			return false
		end
	end

	-- Fence posts.
	if look.fence ~= "Neon" then
		local every = if look.fence == "Wire" then 26 else 22
		for at = 0, track.totalS, every do
			for _, side in { -1, 1 } do
				local out = side * (level.halfWidth + level.shoulder + 0.5)
				local size = if look.fence == "Rail"
					then Vector3.new(0.5, 4, 0.5)
					else Vector3.new(0.9, 4.4, 0.9)
				part(
					size,
					roadFrame(track, at, out, 1.6),
					look.fenceColor,
					if look.fence == "Rail" then M.Metal else M.Wood,
					folder
				)
			end
			if not pace() then
				return false
			end
		end
	end
	return true
end

local function buildGate(
	track: Track.Track,
	level: Levels.Level,
	at: number,
	words: string,
	color: Color3,
	folder: Folder
)
	local wide = (level.halfWidth + level.shoulder) * 2
	local frame = roadFrame(track, at, 0, 0)
	for _, side in { -1, 1 } do
		part(
			Vector3.new(3, 26, 3),
			frame * CFrame.new(side * wide / 2, 13, 0),
			Color3.fromRGB(28, 29, 38),
			M.Metal,
			folder
		)
	end
	local banner =
		part(Vector3.new(wide + 3, 8, 2), frame * CFrame.new(0, 24, 0), color, M.SmoothPlastic, folder)
	banner.Name = "Banner"
	label(words, Enum.NormalId.Back, Color3.fromRGB(255, 255, 255), banner)
	label(words, Enum.NormalId.Front, Color3.fromRGB(255, 255, 255), banner)
	local squares = math.floor(level.halfWidth * 2 / 5)
	for row = 0, 1 do
		for column = 0, squares - 1 do
			local dark = (row + column) % 2 == 0
			part(
				Vector3.new(5, 1, 5),
				frame * CFrame.new((column - (squares - 1) / 2) * 5, -0.35, (row - 0.5) * 5),
				if dark then Color3.fromRGB(26, 26, 32) else Color3.fromRGB(248, 248, 250),
				M.SmoothPlastic,
				folder
			)
		end
	end
end

--- Arrow boards on the outside of every real bend, before you need them.
local function buildSigns(level: Levels.Level, track: Track.Track, folder: Folder)
	local nextAllowed = 0
	for s = 60, track.finishS, 24 do
		local curve = Track.curveAt(track, s)
		if math.abs(curve) > 1 / 300 and s > nextAllowed then
			local outside = math.sign(curve) -- a left bend (positive) has its outside on the right
			local frame = roadFrame(track, s, outside * (level.halfWidth + level.shoulder + 3), 0)
			local board = part(
				Vector3.new(11, 4.4, 0.5),
				frame * CFrame.Angles(0, -outside * 0.5, 0) * CFrame.new(0, 6, 0),
				Color3.fromRGB(255, 196, 40),
				M.SmoothPlastic,
				folder
			)
			board.Name = "ArrowSign"
			label(if curve > 0 then "<<<" else ">>>", Enum.NormalId.Back, Color3.fromRGB(28, 29, 38), board)
			nextAllowed = s + 70
		end
	end
end

local function buildExtras(layout: Layout.Layout, track: Track.Track, look: Look.Look, folder: Folder)
	for index, slick in layout.slicks do
		for blob = 0, 2 do
			local size = slick.radius * (if blob == 0 then 1.9 else 1.25)
			local offset = CFrame.Angles(0, index + blob * 2.4, 0)
				* CFrame.new(blob * slick.radius * 0.5, 0, 0)
			local puddle = part(
				Vector3.new(0.3, size, size),
				roadFrame(track, slick.s, slick.d, 0.05 + blob * 0.015)
					* offset
					* CFrame.Angles(0, 0, math.pi / 2),
				look.slick,
				look.slickMaterial,
				folder
			)
			puddle.Shape = Enum.PartType.Cylinder
			puddle.Name = "Slick"
			if look.slickMaterial == M.Glass then
				puddle.Reflectance = 0.25
			end
		end
	end
	for _, ramp in layout.ramps do
		local frame = roadFrame(track, ramp.s - Layout.RAMP_LENGTH / 2, ramp.d, Layout.RAMP_HEIGHT / 2)
		local wedge = Instance.new("WedgePart")
		wedge.Name = "Ramp"
		wedge.Size = Vector3.new(ramp.half * 2, Layout.RAMP_HEIGHT, Layout.RAMP_LENGTH)
		-- A wedge is tall at its back (+Z); turned round, it climbs the way you drive.
		wedge.CFrame = frame * CFrame.Angles(0, math.pi, 0)
		wedge.Color = Color3.fromRGB(150, 104, 62)
		wedge.Material = M.WoodPlanks
		wedge.Anchored = true
		wedge.CanCollide = false
		wedge.CanTouch = false
		wedge.CanQuery = false
		wedge.Parent = folder
		local tilt = math.atan(Layout.RAMP_HEIGHT / Layout.RAMP_LENGTH)
		for stripe = -1, 1 do
			part(
				Vector3.new(ramp.half * 2, 0.3, 1.6),
				frame * CFrame.Angles(tilt, 0, 0) * CFrame.new(0, 0.05, stripe * 5.5),
				Color3.fromRGB(255, 196, 40),
				M.SmoothPlastic,
				folder
			)
		end
	end
	for _, pad in layout.boosts do
		for chevron = 0, 3 do
			for _, side in { -1, 1 } do
				part(
					Vector3.new(7, 0.3, 1.5),
					roadFrame(track, pad.s - 4 + chevron * 4, pad.d, 0.06)
						* CFrame.new(side * 2.6, 0, 0)
						* CFrame.Angles(0, -side * 0.6, 0),
					Color3.fromRGB(60, 236, 255),
					M.Neon,
					folder
				)
			end
		end
	end
end

local function buildScenery(
	level: Levels.Level,
	track: Track.Track,
	look: Look.Look,
	ground: Ground.Ground,
	folder: Folder,
	pace: Pace
): boolean
	local rng = Rng.new(level.seed * 7 + 3)
	local function rand(low: number, high: number): number
		return Rng.range(rng, low, high)
	end
	local fence = level.halfWidth + level.shoulder
	for s = 20, track.totalS, look.sceneryEvery do
		for _, side in { -1, 1 } do
			local name = Rng.pick(rng, look.scenery)
			local wide = if name == "Arch" then 46 elseif name == "Tower" or name == "Stand" then 24 else 13
			local out = fence + wide + (Rng.next(rng) ^ 1.6) * 95
			if
				name == "Stand"
				or name == "Lamp"
				or name == "Flag"
				or name == "RoadSign"
				or name == "Billboard"
			then
				out = fence + math.min(wide, 14)
			end
			local x, _, z, heading = Track.toWorld(track, s + rand(-14, 14), side * out)
			local distance = Ground.nearest(ground, x, z)
			-- Not on, or leaning over, another stretch of the course.
			if distance > fence + math.min(wide, 14) - 3 then
				local y = math.max(Ground.height(ground, x, z, look.bank), ground.farY)
				-- Face the road: -Z points back towards it.
				local facing = CFrame.new(x, y - 0.6, z) * CFrame.Angles(0, heading + side * math.pi / 2, 0)
				if name ~= "Stand" and name ~= "Lamp" and name ~= "Billboard" and name ~= "Tower" then
					facing *= CFrame.Angles(0, rand(-0.6, 0.6), 0)
				end
				if name == "RoadSign" then
					facing = CFrame.new(x, y - 0.6, z) * CFrame.Angles(0, heading + math.pi, 0)
				end
				Props.build(name, facing, rand).Parent = folder
			end
			if not pace() then
				return false
			end
		end
	end

	-- The horizon.
	local minX, maxX = Track.range(track.xs)
	local minZ, maxZ = Track.range(track.zs)
	local around = 2 * ((maxX - minX) + (maxZ - minZ)) + 3200
	local count = math.clamp(math.floor(around / 230), 24, 70)
	local cx, cz = (minX + maxX) / 2, (minZ + maxZ) / 2
	local halfX, halfZ = (maxX - minX) / 2 + 560, (maxZ - minZ) / 2 + 560
	for index = 0, count - 1 do
		-- Walk round a rectangle just outside the course.
		local lap = index / count * 4
		local side, along = math.floor(lap), (lap % 1) * 2 - 1
		local x = if side == 0
			then along * halfX
			elseif side == 1 then halfX
			elseif side == 2 then -along * halfX
			else -halfX
		local z = if side == 0
			then -halfZ
			elseif side == 1 then along * halfZ
			elseif side == 2 then halfZ
			else -along * halfZ
		local spot = CFrame.new(cx + x, ground.farY, cz + z) * CFrame.Angles(0, rand(0, 6.28), 0)
		local shade = look.backdropColor:Lerp(look.haze, rand(0, 0.28))
		if look.backdrop == "Hills" then
			local size = rand(280, 460)
			local hill = part(
				Vector3.new(size, size, size),
				spot * CFrame.new(0, -size * 0.34, 0),
				shade,
				M.Grass,
				folder
			)
			hill.Shape = Enum.PartType.Ball
		elseif look.backdrop == "City" then
			local tall = rand(120, 360)
			part(
				Vector3.new(rand(70, 130), tall, rand(70, 130)),
				spot * CFrame.new(0, tall / 2, 0),
				shade,
				M.Concrete,
				folder
			)
			local glow = if index % 2 == 0 then look.edge else look.edgeAlt
			part(Vector3.new(60, 4, 136), spot * CFrame.new(0, tall * 0.7, 0), glow, M.Neon, folder)
		elseif look.backdrop == "Peaks" then
			local tall = rand(220, 420)
			for _, turn in { 0, math.pi } do
				local slope = Instance.new("WedgePart")
				slope.Size = Vector3.new(rand(240, 340), tall, 190)
				slope.CFrame = spot * CFrame.Angles(0, turn, 0) * CFrame.new(0, tall / 2 - 10, -95)
				slope.Color = shade
				slope.Material = M.Rock
				slope.Anchored = true
				slope.CanCollide = false
				slope.CastShadow = false
				slope.Parent = folder
				local cap = Instance.new("WedgePart")
				cap.Size = Vector3.new(slope.Size.X * 1.01, tall * 0.3, 190 * 0.3 + 2)
				cap.CFrame = spot * CFrame.Angles(0, turn, 0) * CFrame.new(0, tall * 0.85 - 8, -29)
				cap.Color = Color3.fromRGB(240, 245, 252)
				cap.Material = M.Snow
				cap.Anchored = true
				cap.CanCollide = false
				cap.CastShadow = false
				cap.Parent = folder
			end
		else
			local tall, wide = rand(90, 230), rand(160, 320)
			part(
				Vector3.new(wide, tall, wide * 0.7),
				spot * CFrame.new(0, tall / 2, 0),
				shade,
				M.Sandstone,
				folder
			)
			part(
				Vector3.new(wide * 1.3, tall * 0.4, wide),
				spot * CFrame.new(6, tall * 0.2, 4),
				shade:Lerp(Color3.new(0, 0, 0), 0.12),
				M.Sandstone,
				folder
			)
		end
		if not pace() then
			return false
		end
	end
	return true
end

--- Build a level. Returns nil if `isCancelled` became true part-way.
function LevelBuilder.build(level: Levels.Level, isCancelled: () -> boolean): World?
	local look = Look[level.biome]
	local track = Track.build(level)
	local layout = Layout.build(level, track)
	local folder = Instance.new("Folder")
	folder.Name = "Course"
	folder.Parent = Workspace
	local pace = makePace(isCancelled)

	local world = setmetatable({
		level = level,
		track = track,
		layout = layout,
		look = look,
		folder = folder,
		coins = {},
		props = {},
		movers = {},
		spin = 0,
	}, LevelBuilder) :: any

	local function giveUp()
		folder:Destroy()
		return nil
	end

	local ground = buildTerrain(level, track, look, pace)
	if not ground then
		return giveUp()
	end
	if not buildRoad(level, track, look, folder, pace) then
		return giveUp()
	end
	buildGate(
		track,
		level,
		0,
		if level.closed then "MAGPYE  -  START / FINISH" else "MAGPYE",
		look.card,
		folder
	)
	if not level.closed then
		buildGate(track, level, track.finishS, "FINISH", Color3.fromRGB(226, 58, 54), folder)
	end
	buildSigns(level, track, folder)
	buildExtras(layout, track, look, folder)

	for _, obstacle in layout.obstacles do
		local rng = Rng.new(level.seed + obstacle.id)
		local model = Props.build(
			obstacle.kind,
			LevelBuilder.obstacleFrame(track, obstacle, 0),
			function(low, high)
				return Rng.range(rng, low, high)
			end
		)
		model.Parent = folder
		local prop = { model = model, obstacle = obstacle, gone = false }
		world.props[obstacle.id] = prop
		if obstacle.amp > 0 then
			table.insert(world.movers, prop)
		end
		if not pace() then
			return giveUp()
		end
	end

	for _, coin in layout.coins do
		local shiny = coin.value > 1
		local base = CFrame.new(coin.x, coin.y + 3, coin.z)
		local p = part(
			if shiny then Vector3.new(2.9, 2.9, 2.9) else Vector3.new(0.6, 4, 4),
			base,
			if shiny then SHINY else GOLD,
			if shiny or look.edgeMaterial == M.Neon then M.Neon else M.SmoothPlastic, -- glowing at night
			folder
		)
		if not shiny then
			p.Shape = Enum.PartType.Cylinder
			p.Reflectance = 0.15
		end
		p.Name = if shiny then "Shiny" else "Coin"
		world.coins[coin.id] = { part = p, coin = coin, base = base, taken = false }
	end
	if not pace() then
		return giveUp()
	end

	if not buildScenery(level, track, look, ground, folder, pace) then
		return giveUp()
	end
	return world
end

--- Where an obstacle stands, or has got to, `t` seconds into the run.
function LevelBuilder.obstacleFrame(track: Track.Track, obstacle: Layout.Obstacle, t: number): CFrame
	local d = Layout.obstacleD(obstacle, t)
	local frame = roadFrame(track, obstacle.s, d, 0)
	if obstacle.amp == 0 then
		if obstacle.kind == "Bones" then
			return frame * CFrame.Angles(0, math.pi, 0) -- skull towards the driver
		end
		return frame
	end
	local speed = obstacle.amp * obstacle.rate * math.cos(obstacle.rate * t + obstacle.phase)
	if obstacle.kind == "Kangaroo" then
		local hop = math.abs(math.sin(t * 7 + obstacle.phase))
		local turn = if speed > 0 then -math.pi / 2 else math.pi / 2
		return frame
			* CFrame.new(0, hop * 4, 0)
			* CFrame.Angles(0, turn, 0)
			* CFrame.Angles((hop - 0.5) * 0.3, 0, 0)
	elseif obstacle.kind == "Tumbleweed" then
		local hop = math.abs(math.sin(t * 4 + obstacle.phase)) * 2
		return frame * CFrame.new(0, 3.2 + hop, 0) * CFrame.Angles(0, 0, -d / 3.2) * CFrame.new(0, -3.2, 0)
	elseif obstacle.kind == "RollingLog" then
		-- Turned end-on, so it rolls across the road.
		return frame
			* CFrame.new(0, 1.9, 0)
			* CFrame.Angles(0, 0, -d / 1.9)
			* CFrame.Angles(0, math.pi / 2, 0)
			* CFrame.new(0, -1.9, 0)
	end
	return frame
end

--- Animate what is near the car. `t` is the run clock, `s` how far it has got.
function LevelBuilder.update(self: World, dt: number, t: number, s: number)
	self.spin += dt * 3.2
	local turn = CFrame.Angles(0, self.spin, 0)
	local bob = math.sin(self.spin * 1.3) * 0.3
	local parts: { BasePart }, frames: { CFrame } = {}, {}
	for _, item in self.coins do
		if not item.taken and item.coin.s > s - 60 and item.coin.s < s + NEAR then
			table.insert(parts, item.part)
			if item.coin.value > 1 then
				table.insert(
					frames,
					item.base * CFrame.new(0, bob, 0) * turn * CFrame.Angles(0.785, 0, 0.615)
				)
			else
				table.insert(frames, item.base * turn)
			end
		end
	end
	if #parts > 0 then
		Workspace:BulkMoveTo(parts, frames, Enum.BulkMoveMode.FireCFrameChanged)
	end
	for _, prop in self.movers do
		if not prop.gone and prop.obstacle.s > s - 60 and prop.obstacle.s < s + NEAR then
			prop.model:PivotTo(LevelBuilder.obstacleFrame(self.track, prop.obstacle, t))
		end
	end
end

function LevelBuilder.takeCoin(self: World, coinId: number)
	local item = self.coins[coinId]
	if item and not item.taken then
		item.taken = true
		item.part.Transparency = 1
	end
end

--- Burst an obstacle into its parts, thrown the way the car was going.
function LevelBuilder.smash(self: World, obstacleId: number, velocity: Vector3)
	local prop = self.props[obstacleId]
	if not prop or prop.gone then
		return
	end
	prop.gone = true
	local wreck = prop.model:Clone()
	for _, p in prop.model:GetDescendants() do
		if p:IsA("BasePart") then
			p.Transparency = 1
		end
	end
	wreck.Parent = self.folder
	for _, p in wreck:GetDescendants() do
		if p:IsA("BasePart") then
			p.Anchored = false
			p.AssemblyLinearVelocity = velocity * 0.7
				+ Vector3.new(math.random(-24, 24), math.random(26, 60), math.random(-24, 24))
			p.AssemblyAngularVelocity =
				Vector3.new(math.random(-9, 9), math.random(-9, 9), math.random(-9, 9))
		end
	end
	Debris:AddItem(wreck, 2)
end

--- Put back every coin and obstacle, ready for another go.
function LevelBuilder.reset(self: World)
	for _, item in self.coins do
		item.taken = false
		item.part.Transparency = 0
	end
	for _, prop in self.props do
		if prop.gone then
			prop.gone = false
			for _, p in prop.model:GetDescendants() do
				if p:IsA("BasePart") then
					p.Transparency = 0
				end
			end
		end
	end
end

function LevelBuilder.destroy(self: World)
	self.folder:Destroy()
end

return LevelBuilder
