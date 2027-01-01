--!strict
-- Rng - a small seeded generator (mulberry32).
--
-- The server and every client build the same coins and obstacles from the same
-- seed, so the layout never has to be sent over the network. Random.new would do
-- that inside Roblox, but it does not exist in Lune, where the layouts are tested.

local Rng = {}

export type Rng = { state: number }

function Rng.new(seed: number): Rng
	return { state = seed % 4294967296 }
end

--- 32-bit multiply without losing the low bits to double rounding.
local function mul32(a: number, b: number): number
	local aHigh = a // 65536
	local aLow = a % 65536
	return ((aHigh * b) % 65536 * 65536 + aLow * b) % 4294967296
end

--- Next value in [0, 1).
function Rng.next(rng: Rng): number
	rng.state = (rng.state + 0x6D2B79F5) % 4294967296
	local t = rng.state
	t = mul32(bit32.bxor(t, bit32.rshift(t, 15)), bit32.bor(t, 1))
	t = bit32.bxor(t, (t + mul32(bit32.bxor(t, bit32.rshift(t, 7)), bit32.bor(t, 61))) % 4294967296)
	return bit32.bxor(t, bit32.rshift(t, 14)) / 4294967296
end

function Rng.range(rng: Rng, low: number, high: number): number
	return low + (high - low) * Rng.next(rng)
end

--- Whole number in [low, high], both ends included.
function Rng.int(rng: Rng, low: number, high: number): number
	return low + math.floor(Rng.next(rng) * (high - low + 1))
end

function Rng.pick<T>(rng: Rng, list: { T }): T
	return list[Rng.int(rng, 1, #list)]
end

return Rng
