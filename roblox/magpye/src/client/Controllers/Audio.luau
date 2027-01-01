--!strict
-- Audio - plays sounds by name. Never errors: a missing sound is just silence.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")

local Sounds = require(ReplicatedStorage.Shared.Config.Sounds)

local Audio = {}

local made: { [string]: Sound } = {}

local function get(name: string): Sound?
	local info = Sounds[name]
	if not info or info.id == "" then
		return nil
	end
	local sound = made[name]
	if not sound then
		sound = Instance.new("Sound")
		sound.Name = name
		sound.SoundId = info.id
		sound.Volume = info.volume
		sound.PlaybackSpeed = info.pitch
		sound.Looped = info.looped == true
		sound.Parent = SoundService
		made[name] = sound
	end
	return sound
end

--- pitch is a multiplier on the sound's own pitch.
function Audio.play(name: string, pitch: number?)
	local sound = get(name)
	if sound then
		sound.PlaybackSpeed = Sounds[name].pitch * (pitch or 1)
		sound.TimePosition = 0
		sound:Play()
	end
end

--- Drive a loop: level 0 stops it, 1 is its full volume.
function Audio.loop(name: string, level: number, pitch: number?)
	local sound = get(name)
	if not sound then
		return
	end
	sound.Volume = Sounds[name].volume * math.clamp(level, 0, 1)
	sound.PlaybackSpeed = Sounds[name].pitch * (pitch or 1)
	if level > 0.01 and not sound.IsPlaying then
		sound:Play()
	elseif level <= 0.01 and sound.IsPlaying then
		sound:Stop()
	end
end

return Audio
