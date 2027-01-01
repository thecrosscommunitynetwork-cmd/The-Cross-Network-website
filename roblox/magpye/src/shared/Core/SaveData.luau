--!strict
-- SaveData - what a player keeps, and how two copies of it are combined.
--
-- Everything saved here only ever goes UP (best scores, stars, best times count
-- down but only improve). So instead of a session lock, a save MERGES with
-- whatever is already stored and keeps the better of each. Two servers saving at
-- once, a retry, or a save after a failed load can then never lose progress.

local SaveData = {}

export type Best = { score: number, stars: number, time: number }
export type Save = { version: number, best: { [string]: Best }, coins: number }

SaveData.VERSION = 1

function SaveData.new(): Save
	return { version = SaveData.VERSION, best = {}, coins = 0 }
end

local function cleanNumber(value: unknown, low: number, high: number, default: number): number
	if type(value) ~= "number" or value ~= value then
		return default
	end
	return math.clamp(value, low, high)
end

--- Turn whatever came out of the store into a valid Save. Never errors.
function SaveData.clean(raw: unknown): Save
	local save = SaveData.new()
	if type(raw) ~= "table" then
		return save
	end
	local source = raw :: { [string]: unknown }
	save.coins = math.floor(cleanNumber(source.coins, 0, 2 ^ 50, 0))
	if type(source.best) == "table" then
		for key, entry in source.best :: { [unknown]: unknown } do
			if type(key) == "string" and type(entry) == "table" then
				local fields = entry :: { [string]: unknown }
				save.best[key] = {
					score = math.floor(cleanNumber(fields.score, 0, 1e7, 0)),
					stars = math.floor(cleanNumber(fields.stars, 0, 3, 0)),
					time = cleanNumber(fields.time, 0, 3600, 3600),
				}
			end
		end
	end
	return save
end

function SaveData.merge(a: Save, b: Save): Save
	local out = SaveData.new()
	out.coins = math.max(a.coins, b.coins)
	for _, side in { a, b } do
		for key, best in side.best do
			local held = out.best[key]
			if held then
				held.score = math.max(held.score, best.score)
				held.stars = math.max(held.stars, best.stars)
				held.time = math.min(held.time, best.time)
			else
				out.best[key] = table.clone(best)
			end
		end
	end
	return out
end

function SaveData.bestFor(save: Save, levelId: number): Best?
	return save.best[tostring(levelId)]
end

--- Write a finished run in. Returns true if it is a new high score.
function SaveData.record(
	save: Save,
	levelId: number,
	score: number,
	stars: number,
	time: number,
	coins: number
): boolean
	local key = tostring(levelId)
	local held = save.best[key]
	save.coins += coins
	if not held then
		save.best[key] = { score = score, stars = stars, time = time }
		return true
	end
	local isBest = score > held.score
	held.score = math.max(held.score, score)
	held.stars = math.max(held.stars, stars)
	held.time = math.min(held.time, time)
	return isBest
end

--- Level 1 is always open. Each later level opens with one star on the one before.
function SaveData.isUnlocked(save: Save, levelId: number): boolean
	if levelId <= 1 then
		return true
	end
	local before = SaveData.bestFor(save, levelId - 1)
	return before ~= nil and before.stars >= 1
end

return SaveData
