--!strict
-- Track - turns a level's list of straights and bends into a centre line, and
-- converts between world positions and "track space".
--
-- Track space is (s, d): s = studs driven along the centre line, d = studs to
-- the right of it. Every rule in the game (coins, obstacles, walls, progress,
-- the finish) is written in track space, which is why none of it needs a
-- physics engine and all of it can be tested without Studio.
--
-- Headings are Roblox yaw: heading 0 looks down -Z and turning left increases it.

local Levels = require("../Config/Levels")

local Track = {}

Track.STEP = 8 -- studs between stored samples
Track.RUN_OFF = 200 -- road kept after the finish line, to brake on

local FINE = 2 -- integration step, studs
local BLUR = 60 -- bends ease in and out over about this many studs

export type Track = {
	count: number,
	xs: { number },
	ys: { number },
	zs: { number },
	headings: { number },
	curves: { number }, -- signed, 1 / radius; positive = left
	finishS: number, -- studs from the start line to the finish line
	totalS: number, -- finishS plus the run-off
	closureError: number, -- how far a loop missed itself by before it was closed
}

local function blur(values: { number }, width: number): { number }
	local half = width // 2
	local count = #values
	local prefix = table.create(count + 1, 0)
	for i = 1, count do
		prefix[i + 1] = prefix[i] + values[i]
	end
	local out = table.create(count, 0)
	for i = 1, count do
		-- Values past either end count as straight road, so the total turn is kept.
		local low = math.max(i - half, 1)
		local high = math.min(i + half, count)
		out[i] = (prefix[high + 1] - prefix[low]) / (2 * half + 1)
	end
	return out
end

--- Lowest and highest of the first `last` values (all of them by default).
function Track.range(values: { number }, last: number?): (number, number)
	local low = values[1]
	local high = values[1]
	for i = 2, last or #values do
		low = math.min(low, values[i])
		high = math.max(high, values[i])
	end
	return low, high
end

--- Ground height for a level at a world position. Rolling sine hills.
function Track.hillHeight(level: Levels.Level, x: number, z: number): number
	local lx = x - level.originX
	local lz = z - level.originZ
	local y = level.baseY
	for _, hill in level.hills do
		local along = lx * math.cos(hill.angle) + lz * math.sin(hill.angle)
		y += hill.amp * math.sin(along * 2 * math.pi / hill.length + hill.phase)
	end
	return y
end

function Track.build(level: Levels.Level): Track
	local curvature: { number } = {}
	local function add(studs: number, value: number)
		for _ = 1, math.max(1, math.round(studs / FINE)) do
			table.insert(curvature, value)
		end
	end
	for _, piece in level.path do
		if piece.turn == 0 then
			add(piece.size, 0)
		else
			local radians = math.rad(piece.turn)
			add(math.abs(radians) * piece.size, if radians > 0 then 1 / piece.size else -1 / piece.size)
		end
	end
	if not level.closed then
		add(Track.RUN_OFF, 0)
	end

	local width = math.round(BLUR / FINE)
	curvature = blur(blur(curvature, width), width)

	local n = #curvature
	local px = table.create(n + 1, 0)
	local pz = table.create(n + 1, 0)
	local heading = level.startHeading
	for i = 1, n do
		heading += curvature[i] * FINE
		px[i + 1] = px[i] - math.sin(heading) * FINE
		pz[i + 1] = pz[i] - math.cos(heading) * FINE
	end

	local closureError = 0
	if level.closed then
		-- Spread the gap between the end and the start evenly around the lap.
		local ex, ez = px[n + 1], pz[n + 1]
		closureError = math.sqrt(ex * ex + ez * ez)
		for i = 1, n + 1 do
			local share = (i - 1) / n
			px[i] -= ex * share
			pz[i] -= ez * share
		end
		-- Drive a little way into the next lap after the line.
		for i = 2, math.round(Track.RUN_OFF / FINE) + 1 do
			table.insert(px, px[i])
			table.insert(pz, pz[i])
		end
	end

	-- Centre the course on the level's origin so the ground can be a tidy box.
	local minX, maxX = Track.range(px)
	local minZ, maxZ = Track.range(pz)
	local shiftX = level.originX - (minX + maxX) / 2
	local shiftZ = level.originZ - (minZ + maxZ) / 2

	-- Resample at an even STEP.
	local xs: { number }, zs: { number } = { px[1] + shiftX }, { pz[1] + shiftZ }
	local travelled = 0
	local nextAt = Track.STEP
	local finishTravelled = 0
	for i = 2, #px do
		local dx, dz = px[i] - px[i - 1], pz[i] - pz[i - 1]
		local span = math.sqrt(dx * dx + dz * dz)
		while span > 0 and travelled + span >= nextAt do
			local t = (nextAt - travelled) / span
			table.insert(xs, px[i - 1] + dx * t + shiftX)
			table.insert(zs, pz[i - 1] + dz * t + shiftZ)
			nextAt += Track.STEP
		end
		travelled += span
		if i == n + 1 then
			finishTravelled = travelled
		end
	end

	local count = #xs
	local ys = table.create(count, 0)
	local headings = table.create(count, 0)
	local curves = table.create(count, 0)
	for i = 1, count do
		ys[i] = Track.hillHeight(level, xs[i], zs[i])
		local a, b = math.max(i - 1, 1), math.min(i + 1, count)
		headings[i] = math.atan2(-(xs[b] - xs[a]), -(zs[b] - zs[a]))
	end
	-- Unwrap, so interpolating between two samples never goes the long way round.
	for i = 2, count do
		local delta = headings[i] - headings[i - 1]
		headings[i] = headings[i - 1] + (delta + math.pi) % (2 * math.pi) - math.pi
	end
	for i = 2, count - 1 do
		curves[i] = (headings[i + 1] - headings[i - 1]) / (2 * Track.STEP)
	end

	local totalS = (count - 1) * Track.STEP
	return {
		count = count,
		xs = xs,
		ys = ys,
		zs = zs,
		headings = headings,
		curves = curves,
		finishS = if level.closed then finishTravelled else totalS - Track.RUN_OFF,
		totalS = totalS,
		closureError = closureError,
	}
end

local function locate(track: Track, s: number): (number, number)
	local at = math.clamp(s, 0, track.totalS) / Track.STEP
	local i = math.min(math.floor(at), track.count - 2)
	return i + 1, at - i
end

--- Centre-line position and heading at s: x, y, z, heading.
function Track.at(track: Track, s: number): (number, number, number, number)
	local i, t = locate(track, s)
	return track.xs[i] + (track.xs[i + 1] - track.xs[i]) * t,
		track.ys[i] + (track.ys[i + 1] - track.ys[i]) * t,
		track.zs[i] + (track.zs[i + 1] - track.zs[i]) * t,
		track.headings[i] + (track.headings[i + 1] - track.headings[i]) * t
end

--- World position of a track-space point: x, y, z, heading.
function Track.toWorld(track: Track, s: number, d: number): (number, number, number, number)
	local x, y, z, heading = Track.at(track, s)
	return x + math.cos(heading) * d, y, z - math.sin(heading) * d, heading
end

--- Road height and slope (rise per stud driven) at s.
function Track.surface(track: Track, s: number): (number, number)
	local i, t = locate(track, s)
	local rise = track.ys[i + 1] - track.ys[i]
	return track.ys[i] + rise * t, rise / Track.STEP
end

function Track.curveAt(track: Track, s: number): number
	local i, t = locate(track, s)
	return track.curves[i] + (track.curves[i + 1] - track.curves[i]) * t
end

--- Track-space position of a world point, searching `window` studs either side
--- of `hintS`. The hint is what keeps a car on its own stretch of road where a
--- course passes close to itself, and on the right lap of a closed loop.
function Track.project(track: Track, x: number, z: number, hintS: number, window: number): (number, number)
	local first = math.max(1, math.floor((hintS - window) / Track.STEP) + 1)
	local last = math.min(track.count - 1, math.ceil((hintS + window) / Track.STEP) + 1)
	local bestDistance = math.huge
	local bestS, bestD = hintS, 0
	for i = first, last do
		local ax, az = track.xs[i], track.zs[i]
		local dx, dz = track.xs[i + 1] - ax, track.zs[i + 1] - az
		local lengthSquared = dx * dx + dz * dz
		local t = math.clamp(((x - ax) * dx + (z - az) * dz) / lengthSquared, 0, 1)
		local ox, oz = x - (ax + dx * t), z - (az + dz * t)
		local distance = ox * ox + oz * oz
		if distance < bestDistance then
			bestDistance = distance
			bestS = (i - 1 + t) * Track.STEP
			-- Sign from the side of the road the point is on: right is positive.
			local side = dx * oz - dz * ox
			bestD = if side >= 0 then math.sqrt(distance) else -math.sqrt(distance)
		end
	end
	return bestS, bestD
end

return Track
