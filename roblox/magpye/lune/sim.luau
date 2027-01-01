--!strict
-- lune run sim : drive every level with every bot and print the balance table.
local Bot = require("./Bot")
local Layout = require("../src/shared/Core/Layout")
local Levels = require("../src/shared/Config/Levels")
local Track = require("../src/shared/Core/Track")

print("level                  len  rows obst coins | bot     time  hits coins  score  stars scrape")
for id, level in Levels do
	local track = Track.build(level)
	local layout = Layout.build(level, track)
	for _, who in { "Expert", "Casual", "Novice" } do
		local time, hits, coins, score, stars, scrape = 0, 0, 0, 0, 0, 0
		local RUNS = if who == "Expert" then 1 else 10 -- the expert always drives the same run
		for seed = 1, RUNS do
			local report = Bot.run(id, (Bot :: any)[who], seed)
			assert(report.finished, `{level.name}: {who} bot never finished`)
			time += report.result.time / RUNS
			hits += report.result.hits / RUNS
			coins += report.result.coins / RUNS
			score += report.result.score / RUNS
			stars += report.result.stars / RUNS
			scrape += report.scrapes / RUNS
		end
		print(
			string.format(
				"%-21s %5d %4d %4d %5d | %-7s %5.1f %5.1f %5.0f %6.0f %5.1f %6.1f",
				level.name,
				track.finishS,
				#layout.gaps,
				#layout.obstacles,
				layout.totalValue,
				who,
				time,
				hits,
				coins,
				score,
				stars,
				scrape
			)
		)
	end
end
