--!strict
-- Ground - the shape of the land either side of a track.
--
-- Level with the road out to the fence, then easing away into open country. Kept
-- pure so the tests can prove the ground never pokes up through the road.

local Levels = require("../Config/Levels")
local Track = require("./Track")

local Ground = {}

Ground.REACH = 200 -- studs either side of the road that are sculpted
local CELL = 64
local STRIDE = 2 -- samples per segment (16 studs)

export type Ground = {
	level: Levels.Level,
	track: Track.Track,
	farY: number, -- height of the flat country beyond REACH
	cells: { [number]: { number } },
}

local function keyOf(cx: number, cz: number): number
	return (cx + 4096) * 8192 + (cz + 4096)
end

function Ground.new(level: Levels.Level, track: Track.Track): Ground
	local lowest = math.huge
	local cells: { [number]: { number } } = {}
	local around = math.ceil(Ground.REACH / CELL)
	for i = 1, track.count - STRIDE, STRIDE do
		lowest = math.min(lowest, track.ys[i])
		local cx, cz = math.floor(track.xs[i] / CELL), math.floor(track.zs[i] / CELL)
		for ox = -around, around do
			for oz = -around, around do
				local key = keyOf(cx + ox, cz + oz)
				local list = cells[key]
				if not list then
					list = {}
					cells[key] = list
				end
				table.insert(list, i)
			end
		end
	end
	return { level = level, track = track, farY = lowest - 7, cells = cells }
end

--- Distance to the nearest stretch of road and its height there.
--- math.huge when the point is out in open country.
function Ground.nearest(ground: Ground, x: number, z: number): (number, number)
	local list = ground.cells[keyOf(math.floor(x / CELL), math.floor(z / CELL))]
	if not list then
		return math.huge, ground.farY
	end
	local track = ground.track
	local best, height = math.huge, ground.farY
	for _, i in list do
		local ax, az = track.xs[i], track.zs[i]
		local dx, dz = track.xs[i + STRIDE] - ax, track.zs[i + STRIDE] - az
		local t = math.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
		local ox, oz = x - ax - dx * t, z - az - dz * t
		local distance = ox * ox + oz * oz
		if distance < best then
			best = distance
			height = track.ys[i] + (track.ys[i + STRIDE] - track.ys[i]) * t
		end
	end
	return math.sqrt(best), height
end

--- Height of the land at a point.
function Ground.height(ground: Ground, x: number, z: number, bank: number): number
	local distance, roadY = Ground.nearest(ground, x, z)
	local level = ground.level
	if distance < level.halfWidth - 1 then
		return roadY - 1.6 -- tucked under the road surface
	end
	local flat = level.halfWidth + level.shoulder + 8
	if distance <= flat then
		return roadY
	end
	local t = math.min(1, (distance - flat) / (Ground.REACH - flat - 24))
	local ease = t * t * (3 - 2 * t)
	-- Hillocks that swell and fade between the fence and the open country.
	local swell = math.sin(t * math.pi)
	local noise = math.noise(x / 90, z / 90, level.seed * 0.37)
	return roadY + (ground.farY - roadY) * ease + swell * bank * math.max(0, noise + 0.25)
end

return Ground
