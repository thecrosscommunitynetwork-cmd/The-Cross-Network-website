--!strict
-- CarSim - how the car drives. Plain numbers in, plain numbers out.
--
-- This is an arcade car, not a physics chassis: it cannot flip, get wedged or be
-- flung, it feels the same on a phone as on a PC, and because it never touches
-- an Instance the exact code that runs in the game is what the test bots drive.

local GameConfig = require("../Config/GameConfig")
local Levels = require("../Config/Levels")
local Track = require("./Track")

local C = GameConfig.Car

local CarSim = {}

export type Input = { throttle: number, steer: number, brake: boolean, drift: boolean }

export type Car = {
	x: number,
	y: number, -- height of the wheels
	z: number,
	heading: number,
	speed: number, -- forwards
	slide: number, -- sideways, right positive
	climb: number, -- upwards, only while airborne
	wheel: number, -- smoothed steering, -1 to 1
	s: number,
	d: number,
	airborne: boolean,
	pitch: number, -- slope under the car, for display
	boost: number, -- seconds left
	slick: number, -- seconds left
	scraping: boolean,
}

local MAX_STEP = 1 / 60

function CarSim.new(track: Track.Track, s: number, d: number): Car
	local x, y, z, heading = Track.toWorld(track, s, d)
	return {
		x = x,
		y = y,
		z = z,
		heading = heading,
		speed = 0,
		slide = 0,
		climb = 0,
		wheel = 0,
		s = s,
		d = d,
		airborne = false,
		pitch = 0,
		boost = 0,
		slick = 0,
		scraping = false,
	}
end

--- Shortest signed turn from `a` to `b`.
function CarSim.angleTo(a: number, b: number): number
	return (b - a + math.pi) % (2 * math.pi) - math.pi
end

--- Turn rate in radians per second at a given speed, wheel hard over.
function CarSim.turnRate(speed: number): number
	return C.TurnRate * math.clamp(math.abs(speed) / 30, 0, 1) / (1 + math.abs(speed) / C.TurnFade)
end

--- Tightest bend the car can hold at a given speed, in studs.
function CarSim.turnRadius(speed: number): number
	return speed / CarSim.turnRate(speed)
end

local function advance(car: Car, input: Input, level: Levels.Level, track: Track.Track, dt: number)
	local steer = math.clamp(input.steer, -1, 1)
	local blend = 1 - math.exp(-C.WheelSpeed * dt)
	car.wheel += (steer - car.wheel) * blend

	local onSlick = car.slick > 0 and not car.airborne
	local onShoulder = math.abs(car.d) > level.halfWidth and not car.airborne
	local drifting = input.drift and car.speed > 40

	-- Speed.
	local top = level.maxSpeed
	if onShoulder then
		top *= C.ShoulderSpeed
	elseif onSlick then
		top *= C.SlickSpeed
	end
	if car.boost > 0 then
		top += C.BoostExtra
	end
	if not car.airborne then
		if input.brake then
			if car.speed > 0 then
				car.speed = math.max(0, car.speed - C.Brake * dt)
			else
				car.speed = math.max(-C.ReverseSpeed, car.speed - C.Accel * 0.6 * dt)
			end
		elseif car.speed > top then
			car.speed += (top - car.speed) * (1 - math.exp(-2.4 * dt))
		elseif input.throttle > 0 then
			local push = if car.boost > 0 then 2.4 else 1
			local ratio = math.max(car.speed, 0) / top
			car.speed =
				math.min(top, car.speed + C.Accel * push * input.throttle * (1.12 - ratio * ratio) * dt)
		elseif car.speed > 0 then
			car.speed = math.max(0, car.speed - C.Coast * dt)
		else
			car.speed = math.min(0, car.speed + C.Coast * 2 * dt)
		end
	end

	-- Steering. The car turns first and its momentum follows, which is the slide.
	local rate = CarSim.turnRate(car.speed)
	if drifting then
		rate *= C.DriftTurn
	end
	if onSlick then
		rate *= C.SlickTurn
	end
	if car.airborne then
		rate *= 0.35
	end
	local turn = -car.wheel * rate * dt
	if car.speed < 0 then
		turn = -turn
	end

	-- Let go of the wheel and the car eases back into line with the road.
	if math.abs(steer) < 0.1 and car.speed > 20 and not car.airborne then
		local _, _, _, roadHeading = Track.at(track, car.s)
		local off = CarSim.angleTo(car.heading, roadHeading)
		turn += math.clamp(off, -level.assist * dt, level.assist * dt)
	end

	car.heading += turn
	local cosTurn, sinTurn = math.cos(turn), math.sin(turn)
	local speed = car.speed * cosTurn - car.slide * sinTurn
	local slide = car.speed * sinTurn + car.slide * cosTurn
	car.speed, car.slide = speed, slide

	-- Grip pulls the slide out; most of what it takes goes back into speed.
	if not car.airborne then
		local grip = if onSlick then C.SlickGrip elseif drifting then C.DriftGrip else C.Grip
		local before = car.speed * car.speed + car.slide * car.slide
		car.slide *= math.exp(-grip * dt)
		if car.speed > 0 then
			local after = car.speed * car.speed + car.slide * car.slide
			car.speed = math.sqrt(car.speed * car.speed + (before - after) * C.KeepSpeed)
		end
	end

	-- Move. Forward is (-sin, -cos), right is (cos, -sin).
	local sinH, cosH = math.sin(car.heading), math.cos(car.heading)
	car.x += (-sinH * car.speed + cosH * car.slide) * dt
	car.z += (-cosH * car.speed - sinH * car.slide) * dt
	car.s, car.d = Track.project(track, car.x, car.z, car.s, 64)

	-- The fence: slide along it, never through it, and never stuck on it.
	car.scraping = false
	local limit = level.halfWidth + level.shoulder - C.Radius
	if math.abs(car.d) > limit then
		car.scraping = true
		local side = math.sign(car.d)
		local _, _, _, roadHeading = Track.at(track, car.s)
		car.x, _, car.z = Track.toWorld(track, car.s, side * limit)
		car.d = side * limit
		local off = CarSim.angleTo(car.heading, roadHeading)
		local noseIn = math.sin(off) * side
		local intoFence = noseIn * car.speed + math.cos(off) * car.slide * side
		if intoFence > 0 then
			car.speed *= math.exp(-(0.6 + intoFence * 0.05) * dt)
		end
		if math.cos(off) * car.slide * side > 0 then
			car.slide = 0
		end
		-- Swing the nose just clear of the fence, and ONLY when it points at it.
		-- Straightening a car that is already steering away glues it there.
		if noseIn > -0.06 and car.speed > 0 and math.abs(off) < 2.4 then
			car.heading += math.clamp(off + side * 0.08, -3.2 * dt, 3.2 * dt)
		end
	end

	-- Height.
	local ground, slope = Track.surface(track, car.s)
	if car.airborne then
		car.climb -= C.Gravity * dt
		car.y += car.climb * dt
		if car.y <= ground then
			car.y = ground
			car.climb = 0
			car.airborne = false
		end
	else
		car.y = ground
	end
	car.pitch = if car.airborne
		then math.atan2(car.climb * 0.45, math.max(car.speed, 40))
		else math.atan(slope) * math.cos(CarSim.angleTo(car.heading, select(4, Track.at(track, car.s))))

	car.boost = math.max(0, car.boost - dt)
	car.slick = math.max(0, car.slick - dt)
end

--- Advance by dt seconds. Long frames are split so a slow phone drives the same car.
function CarSim.step(car: Car, input: Input, level: Levels.Level, track: Track.Track, dt: number)
	local steps = math.max(1, math.ceil(dt / MAX_STEP - 1e-6))
	for _ = 1, steps do
		advance(car, input, level, track, dt / steps)
	end
end

function CarSim.jump(car: Car, level: Levels.Level, lift: number)
	car.airborne = true
	car.y += lift
	car.climb = C.JumpSpeed * math.clamp(car.speed / level.maxSpeed, 0.35, 1.15)
end

--- Put the car back in the middle of the road, facing the right way.
function CarSim.recover(car: Car, track: Track.Track)
	local fresh = CarSim.new(track, car.s, math.clamp(car.d, -8, 8))
	for key, value in fresh :: any do
		(car :: any)[key] = value
	end
end

return CarSim
