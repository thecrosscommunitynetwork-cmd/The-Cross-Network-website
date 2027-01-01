--!strict
-- The courses themselves: drivable, fair, and harder each time.
local Bot = require("../lune/Bot")
local GameConfig = require("../src/shared/Config/GameConfig")
local Layout = require("../src/shared/Core/Layout")
local Levels = require("../src/shared/Config/Levels")
local CarSim = require("../src/shared/Core/CarSim")
local Track = require("../src/shared/Core/Track")

local function each(check: (Levels.Level, Track.Track, Layout.Layout) -> ())
	for _, level in Levels do
		local track = Track.build(level)
		check(level, track, Layout.build(level, track))
	end
end

return {
	["six levels: two track, two off-road, one desert, one outback"] = function()
		local kinds = {}
		for index, level in Levels do
			assert(level.id == index, "ids must match their place in the list")
			table.insert(kinds, level.kind)
		end
		assert(table.concat(kinds, ",") == "TRACK,TRACK,OFF-ROAD,OFF-ROAD,DESERT,OUTBACK")
	end,

	["loops meet themselves without being bent out of shape"] = function()
		each(function(level, track)
			if level.closed then
				assert(
					track.closureError < track.finishS * 0.09,
					`{level.name} misses by {track.closureError}`
				)
				local x0, _, z0 = Track.at(track, 0)
				local x1, _, z1 = Track.at(track, track.finishS)
				assert(math.abs(x0 - x1) + math.abs(z0 - z1) < 12, `{level.name} does not join up`)
			end
		end)
	end,

	["no course runs into itself"] = function()
		each(function(level, track)
			local need = 2 * (level.halfWidth + level.shoulder) + 30
			for i = 1, track.count, 2 do
				for j = i + 60, track.count, 2 do
					if level.closed and (j - i) * Track.STEP > track.finishS - 500 then
						continue
					end
					local dx, dz = track.xs[i] - track.xs[j], track.zs[i] - track.zs[j]
					assert(dx * dx + dz * dz > need * need, `{level.name} overlaps at {i * 8} and {j * 8}`)
				end
			end
		end)
	end,

	["every bend can be held at three quarters of top speed"] = function()
		each(function(level, track)
			local radius = CarSim.turnRadius(level.maxSpeed * 0.75)
			for i = 1, track.count do
				assert(math.abs(track.curves[i]) * radius < 1, `{level.name}: bend too tight at {i * 8}`)
			end
		end)
	end,

	["no row of obstacles blocks the whole road"] = function()
		each(function(level, _, layout)
			for _, gap in layout.gaps do
				for _, obstacle in layout.obstacles do
					if obstacle.amp == 0 and math.abs(obstacle.s - gap.s) < 1 then
						local room = math.abs(obstacle.d - gap.d) - obstacle.radius - GameConfig.Car.Radius
						assert(room >= level.clearance - 0.01, `{level.name}: gap at {gap.s} is only {room}`)
					end
				end
			end
		end)
	end,

	["every coin is on the road, and numbered by its place in the list"] = function()
		each(function(level, track, layout)
			assert(#layout.coins > 60, `{level.name} has only {#layout.coins} coins`)
			for index, coin in layout.coins do
				assert(coin.id == index)
				assert(math.abs(coin.d) < level.halfWidth and coin.s < track.finishS)
			end
		end)
	end,

	["the same seed gives the same layout"] = function()
		for _, level in Levels do
			local a = Layout.build(level, Track.build(level))
			local b = Layout.build(level, Track.build(level))
			assert(#a.coins == #b.coins and #a.obstacles == #b.obstacles)
			for index, coin in a.coins do
				assert(coin.x == b.coins[index].x and coin.z == b.coins[index].z)
			end
		end
	end,

	["a strong driver gets round every level with three stars"] = function()
		for _, level in Levels do
			local report = Bot.run(level.id, Bot.Expert, 1)
			assert(report.finished, `{level.name} was not finished`)
			assert(
				report.result.hits <= 2,
				`{level.name}: {report.result.hits} hits, is there a way through?`
			)
			assert(report.result.stars == 3, `{level.name}: only {report.result.stars} stars`)
		end
	end,

	["holding the throttle and hoping still finishes, and opens level 2"] = function()
		for seed = 1, 12 do
			local report = Bot.run(1, Bot.Novice, seed)
			assert(report.finished and report.result.stars >= 1, "level 1 must be impossible to fail")
		end
	end,

	["an ordinary driver can open every level within a few tries"] = function()
		for _, level in Levels do
			local opened = 0
			for seed = 1, 20 do
				if Bot.run(level.id, Bot.Casual, seed).result.stars >= 1 then
					opened += 1
				end
			end
			assert(opened >= 5, `{level.name}: one star in only {opened} of 20 tries`)
		end
	end,

	["each level is harder than the one before"] = function()
		local previous = 0
		for _, level in Levels do
			local hits, studs = 0, 0
			for seed = 1, 30 do
				hits += Bot.run(level.id, Bot.Casual, seed).result.hits
				studs += Track.build(level).finishS
			end
			local rate = hits / studs * 1000
			assert(
				rate > previous,
				string.format("%s: %.2f hits per 1000 studs, was %.2f", level.name, rate, previous)
			)
			previous = rate
		end
	end,
}
