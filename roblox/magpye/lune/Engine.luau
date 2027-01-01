-- Engine - a small stand-in for Roblox, so the REAL client and server scripts can
-- be run together, headless, from the built Magpye.rbxl.
--
-- It is strict on purpose. Setting a property that does not exist, or with the
-- wrong type, is an error, checked against Roblox's own class database. Remote
-- arguments and saved data are checked for the shapes Roblox would mangle. Time
-- is virtual, so a three-minute race runs in seconds and always the same way.
--
-- What it does not do: physics, rendering, sound, real input devices.

local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")

local DB = roblox.getReflectionDatabase()
local CFrame, Vector2, Vector3, Enum = roblox.CFrame, roblox.Vector2, roblox.Vector3, roblox.Enum

local Engine = {
	clock = 0,
	latency = 0.05,
	problems = {} :: { string }, -- errors and warnings from game code
	log = {} :: { string },
	storage = {} :: { [string]: { [string]: any } },
	storeDown = false,
	keys = {} :: { [any]: boolean },
	gamepad = {} :: { any },
	playing = {} :: { [string]: number }, -- sound name -> times played
	terrain = { blocks = {}, voxels = {}, colors = {} },
	side = "harness",
}

local data: { [any]: any } = setmetatable({}, { __mode = "k" }) :: any
local sides: { [thread]: string } = setmetatable({}, { __mode = "k" }) :: any
local queue: { { at: number, seq: number, run: () -> () } } = {}
local seq = 0
local sinceFrame = 0

local function problem(text: string)
	table.insert(Engine.problems, `[{string.format("%.2f", Engine.clock)}s {Engine.side}] {text}`)
end

-- THREADS AND TIME ------------------------------------------------------------

local function resume(co: thread, ...)
	local before = Engine.side
	Engine.side = sides[co] or before
	local ok, err = coroutine.resume(co, ...)
	if not ok then
		problem(`ERROR {err}\n{debug.traceback(co)}`)
	end
	Engine.side = before
end

local function spawn(fn: any, ...): thread
	local co = if type(fn) == "thread" then fn else coroutine.create(fn)
	sides[co] = sides[co] or Engine.side
	resume(co, ...)
	return co
end

local function after(seconds: number, fn: () -> ())
	seq += 1
	table.insert(queue, { at = Engine.clock + seconds, seq = seq, run = fn })
end

local function wait(seconds: number?): number
	local co = coroutine.running()
	local began = Engine.clock
	after(math.max(seconds or 0, 0), function()
		resume(co, Engine.clock - began)
	end)
	return coroutine.yield()
end

local taskLibrary = {
	wait = wait,
	spawn = spawn,
	defer = function(fn: any, ...)
		local args = table.pack(...)
		local side = Engine.side
		after(0, function()
			Engine.side = side
			spawn(fn, table.unpack(args, 1, args.n))
			Engine.side = "harness"
		end)
	end,
	delay = function(seconds: number, fn: any, ...)
		local args = table.pack(...)
		local side = Engine.side
		after(seconds, function()
			Engine.side = side
			spawn(fn, table.unpack(args, 1, args.n))
			Engine.side = "harness"
		end)
	end,
	cancel = function() end,
}

-- SIGNALS ---------------------------------------------------------------------

local Signal = {}
Signal.__index = Signal
local function newSignal()
	return setmetatable({ handlers = {} }, Signal)
end
function Signal.Connect(self, fn)
	assert(type(fn) == "function", "Connect needs a function")
	local held = { fn = fn, side = Engine.side, Connected = true }
	function held.Disconnect()
		held.Connected = false
		local at = table.find(self.handlers, held)
		if at then
			table.remove(self.handlers, at)
		end
	end
	table.insert(self.handlers, held)
	return held
end
function Signal.Once(self, fn)
	local held
	held = Signal.Connect(self, function(...)
		held.Disconnect()
		fn(...)
	end)
	return held
end
function Signal.Wait(self)
	local co = coroutine.running()
	Signal.Once(self, function(...)
		resume(co, ...)
	end)
	return coroutine.yield()
end
function Signal.fire(self, ...)
	for _, held in table.clone(self.handlers) do
		if held.Connected then
			local before = Engine.side
			Engine.side = held.side
			spawn(held.fn, ...)
			Engine.side = before
		end
	end
end

-- CLASSES ---------------------------------------------------------------------

local EVENTS = {
	Instance = { "ChildAdded", "ChildRemoved", "Destroying", "AncestryChanged" },
	RemoteEvent = { "OnServerEvent", "OnClientEvent" },
	Players = { "PlayerAdded", "PlayerRemoving" },
	Player = { "CharacterAdded", "CharacterRemoving" },
	RunService = { "Heartbeat", "PreSimulation", "PostSimulation", "PreRender", "PreAnimation" },
	UserInputService = { "InputBegan", "InputEnded", "InputChanged" },
	GuiObject = { "InputBegan", "InputEnded", "InputChanged" },
	GuiButton = { "Activated" },
}

type Info = { type: string, write: boolean, read: boolean, default: any }
type Class = { props: { [string]: Info }, events: { [string]: boolean }, ancestors: { [string]: boolean } }
local classes: { [string]: Class } = {}

local function classOf(name: string): Class
	local held = classes[name]
	if held then
		return held
	end
	local made: Class = { props = {}, events = {}, ancestors = {} }
	local defaults = {}
	local at: string? = name
	while at do
		local class = DB:GetClass(at)
		assert(class, `Roblox has no class called {at}`)
		made.ancestors[at] = true
		for event in EVENTS[at] or {} do
			made.events[EVENTS[at][event]] = true
		end
		for key, value in class.DefaultProperties do
			if defaults[key] == nil then
				defaults[key] = value
			end
		end
		for key, property in class.Properties do
			if not made.props[key] then
				local how = property.Scriptability
				made.props[key] = {
					type = property.Datatype,
					read = how == "ReadWrite" or how == "Read",
					write = how == "ReadWrite" or how == "Write",
					default = nil,
				}
			end
		end
		at = class.Superclass
	end
	for key, property in made.props do
		property.default = defaults[key]
	end
	classes[name] = made
	return made
end

local TYPES: { [string]: string } = {
	String = "string",
	Content = "string",
	ContentId = "string",
	Bool = "boolean",
	Float32 = "number",
	Float64 = "number",
	Int32 = "number",
	Int64 = "number",
	Color3 = "Color3",
	Color3uint8 = "Color3",
	Vector2 = "Vector2",
	Vector3 = "Vector3",
	CFrame = "CFrame",
	OptionalCFrame = "CFrame",
	UDim = "UDim",
	UDim2 = "UDim2",
	NumberRange = "NumberRange",
	NumberSequence = "NumberSequence",
	ColorSequence = "ColorSequence",
	Rect = "Rect",
}

local meta = {}
local methods: { [string]: { [string]: any } } = {}

local function isInstance(value: any): boolean
	return type(value) == "table" and getmetatable(value) == meta
end

local function checkType(class: string, key: string, wanted: string, value: any)
	local enumName = string.match(wanted, "^Enum%.(%w+)$")
	local fits
	if enumName then
		fits = typeof(value) == "EnumItem" and string.find(tostring(value), `Enum.{enumName}.`, 1, true) == 1
	elseif wanted == "Ref" then
		fits = value == nil or isInstance(value)
	elseif TYPES[wanted] then
		fits = typeof(value) == TYPES[wanted]
		if fits and TYPES[wanted] == "number" then
			fits = value == value and math.abs(value) ~= math.huge
		end
	else
		error(`{class}.{key} is a {wanted}, which Engine does not know`, 3)
	end
	if not fits then
		error(`{class}.{key} wants a {wanted}, got {typeof(value)} {tostring(value)}`, 3)
	end
end

local function new(class: string, name: string?): any
	local item = setmetatable({}, meta)
	data[item] = {
		class = class,
		info = classOf(class),
		props = { Name = name or class },
		children = {},
		parent = nil,
		signals = {},
		attributes = {},
		changed = {},
		destroyed = false,
	}
	return item
end

local function signalOf(item: any, name: string)
	local d = data[item]
	local held = d.signals[name]
	if not held then
		held = newSignal()
		d.signals[name] = held
	end
	return held
end

local function setParent(item: any, parent: any)
	local d = data[item]
	if d.destroyed and parent ~= nil then
		error(`{d.props.Name} was destroyed, so its Parent is locked`, 3)
	end
	if parent ~= nil and not isInstance(parent) then
		error(`Parent wants an Instance, got {typeof(parent)}`, 3)
	end
	if d.parent then
		local siblings = data[d.parent].children
		local at = table.find(siblings, item)
		if at then
			table.remove(siblings, at)
		end
	end
	d.parent = parent
	if parent then
		table.insert(data[parent].children, item)
		signalOf(parent, "ChildAdded"):fire(item)
	end
end

local function isA(item: any, class: string): boolean
	return data[item].info.ancestors[class] == true
end

local function descendants(item: any, into: { any })
	for _, child in data[item].children do
		table.insert(into, child)
		descendants(child, into)
	end
	return into
end

local function inside(item: any, ancestor: any): boolean
	local at = data[item].parent
	while at do
		if at == ancestor then
			return true
		end
		at = data[at].parent
	end
	return false
end

--- A part's place: worked out from its weld, if it is welded to something.
local function placeOf(item: any): any
	local d = data[item]
	if d.weld then
		local weld = data[d.weld]
		if weld and not weld.destroyed and weld.props.Part0 then
			return placeOf(weld.props.Part0) * (weld.props.C0 or CFrame.new())
		end
	end
	-- The server sees a car its driver owns a moment late.
	if d.history and Engine.side == "server" then
		local late = d.history[1]
		for _, entry in d.history do
			if entry.at <= Engine.clock - Engine.latency * 2 then
				late = entry
			end
		end
		return late.cf
	end
	return d.props.CFrame or CFrame.new()
end
Engine.placeOf = placeOf

--- Roblox's rule: PrimaryPart, else a pivot that was set, else the middle of the box.
local function pivotOf(model: any): any
	local d = data[model]
	if isA(model, "BasePart") then
		return placeOf(model)
	elseif d.props.PrimaryPart then
		return placeOf(d.props.PrimaryPart)
	elseif d.props.WorldPivot then
		return d.props.WorldPivot
	end
	local low, high = Vector3.new(1e9, 1e9, 1e9), Vector3.new(-1e9, -1e9, -1e9)
	for _, item in descendants(model, {}) do
		if isA(item, "BasePart") then
			local cf, half = placeOf(item), item.Size / 2
			local reach = Vector3.new(
				math.abs(cf.RightVector.X) * half.X
					+ math.abs(cf.UpVector.X) * half.Y
					+ math.abs(cf.LookVector.X) * half.Z,
				math.abs(cf.RightVector.Y) * half.X
					+ math.abs(cf.UpVector.Y) * half.Y
					+ math.abs(cf.LookVector.Y) * half.Z,
				math.abs(cf.RightVector.Z) * half.X
					+ math.abs(cf.UpVector.Z) * half.Y
					+ math.abs(cf.LookVector.Z) * half.Z
			)
			low = low:Min(cf.Position - reach)
			high = high:Max(cf.Position + reach)
		end
	end
	return CFrame.new((low + high) / 2)
end

-- Values that Roblox works out rather than stores.
local computed: { [string]: (any) -> any } = {
	CFrame = placeOf,
	Position = function(item)
		return if isA(item, "BasePart") then placeOf(item).Position else data[item].props.Position
	end,
	AssemblyMass = function()
		return 60
	end,
	ClassName = function(item)
		return data[item].class
	end,
	Parent = function(item)
		return data[item].parent
	end,
}

meta.__index = function(item, key)
	local d = data[item]
	if key == "Name" then
		return d.props.Name
	end
	local stored = d.props[key]
	local work = computed[key]
	if
		work
		and (key ~= "CFrame" or d.info.ancestors.BasePart)
		and not (key == "Position" and not d.info.ancestors.BasePart)
	then
		return work(item)
	end
	if stored ~= nil then
		return stored
	end
	for class in d.info.ancestors do
		local set = methods[class]
		if set and set[key] then
			return set[key]
		end
	end
	if d.info.events[key] then
		return signalOf(item, key)
	end
	local property = d.info.props[key]
	if property and property.read and property.default ~= nil then
		return property.default
	end
	for _, child in d.children do
		if data[child].props.Name == key then
			return child
		end
	end
	if property and property.read then
		return if property.type == "Vector3" then Vector3.zero else nil
	elseif property then
		error(`{d.class}.{key} cannot be read by a script`, 2)
	end
	error(`{key} is not a valid member of {d.class} "{d.props.Name}"`, 2)
end

meta.__newindex = function(item, key, value)
	local d = data[item]
	if key == "Parent" then
		setParent(item, value)
		return
	end
	local property = d.info.props[key]
	if not property then
		error(`{key} is not a valid member of {d.class} "{d.props.Name}"`, 2)
	elseif not property.write and Engine.side ~= "harness" then
		error(`{d.class}.{key} cannot be written by a script`, 2)
	end
	checkType(d.class, key, property.type, value)
	if key == "CFrame" or key == "Position" or key == "AssemblyLinearVelocity" then
		if Engine.side == "client" and d.owned ~= nil and d.owned ~= Engine.player then
			error(`the client moved {d.props.Name} without owning it`, 2)
		end
	end
	if key == "Position" and d.info.ancestors.BasePart then
		d.props.CFrame = CFrame.new(value)
	else
		d.props[key] = value
	end
	if key == "CFrame" and d.history then
		table.insert(d.history, { at = Engine.clock, cf = value })
		while #d.history > 20 do
			table.remove(d.history, 1)
		end
	end
	if key == "Part1" and d.class == "Weld" and value then
		data[value].weld = item
	end
	if d.changed[key] then
		d.changed[key]:fire()
	end
end
meta.__tostring = function(item)
	return data[item].props.Name
end

-- METHODS ---------------------------------------------------------------------

local function checkPlain(value: any, where: string, seen: number?)
	local depth = seen or 0
	assert(depth < 8, `{where}: nested too deep, or a loop`)
	if type(value) == "table" and not isInstance(value) then
		assert(getmetatable(value) == nil, `{where}: a table with a metatable loses it`)
		local count, strings = 0, 0
		for key, inner in value do
			count += 1
			if type(key) == "string" then
				strings += 1
			else
				assert(type(key) == "number", `{where}: a {type(key)} key is lost`)
			end
			checkPlain(inner, `{where}.{tostring(key)}`, depth + 1)
		end
		assert(strings == 0 or strings == count, `{where}: mixed number and text keys lose some`)
		assert(strings > 0 or count == #value, `{where}: a list with gaps is cut short`)
	elseif type(value) == "number" then
		assert(value == value and math.abs(value) < math.huge, `{where}: not a real number`)
	else
		assert(type(value) ~= "function" and type(value) ~= "thread", `{where}: cannot send a {type(value)}`)
	end
end
local function copy(value: any): any
	if type(value) ~= "table" or isInstance(value) then
		return value
	end
	local out = {}
	for key, inner in value do
		out[key] = copy(inner)
	end
	return out
end
local function send(where: string, ...)
	local args = table.pack(...)
	for index = 1, args.n do
		checkPlain(args[index], `{where} argument {index}`)
		args[index] = copy(args[index])
	end
	return args
end

methods.Instance = {
	IsA = function(self, class)
		classOf(class) -- a misspelt class is an error here, not a quiet false
		return isA(self, class)
	end,
	GetChildren = function(self)
		return table.clone(data[self].children)
	end,
	GetDescendants = function(self)
		return descendants(self, {})
	end,
	FindFirstChild = function(self, name, deep)
		for _, child in if deep then descendants(self, {}) else data[self].children do
			if data[child].props.Name == name then
				return child
			end
		end
		return nil
	end,
	FindFirstChildOfClass = function(self, class)
		for _, child in data[self].children do
			if data[child].class == class then
				return child
			end
		end
		return nil
	end,
	WaitForChild = function(self, name, limit)
		local began = Engine.clock
		while true do
			local found = self:FindFirstChild(name)
			if found then
				return found
			end
			if limit and Engine.clock - began >= limit then
				return nil
			end
			if Engine.clock - began > 30 then
				error(`WaitForChild("{name}") would wait for ever on {data[self].props.Name}`, 2)
			end
			wait()
		end
	end,
	SetAttribute = function(self, name, value)
		data[self].attributes[name] = value
	end,
	GetAttribute = function(self, name)
		return data[self].attributes[name]
	end,
	GetPropertyChangedSignal = function(self, name)
		local d = data[self]
		assert(d.info.props[name], `{d.class} has no property {name}`)
		d.changed[name] = d.changed[name] or newSignal()
		return d.changed[name]
	end,
	IsDescendantOf = inside,
	Destroy = function(self)
		for _, child in table.clone(data[self].children) do
			child:Destroy()
		end
		setParent(self, nil)
		data[self].destroyed = true
	end,
	Clone = function(self)
		local map = {}
		local function twin(item)
			local d = data[item]
			local made = new(d.class, d.props.Name)
			map[item] = made
			for key, value in d.props do
				data[made].props[key] = value
			end
			for key, value in d.attributes do
				data[made].attributes[key] = value
			end
			for _, child in d.children do
				setParent(twin(child), made)
			end
			return made
		end
		return twin(self)
	end,
}
methods.PVInstance = {
	GetPivot = pivotOf,
	PivotTo = function(self, target)
		assert(typeof(target) == "CFrame", "PivotTo wants a CFrame")
		local move = target * pivotOf(self):Inverse()
		if isA(self, "BasePart") then
			self.CFrame = target
			return
		end
		for _, item in descendants(self, {}) do
			if isA(item, "BasePart") and not data[item].weld then
				item.CFrame = move * placeOf(item)
			end
		end
		if not data[self].props.PrimaryPart then
			data[self].props.WorldPivot = target
		end
	end,
}
methods.BasePart = {
	CanSetNetworkOwnership = function(self)
		return not self.Anchored, if self.Anchored then "anchored" else nil
	end,
	SetNetworkOwner = function(self, player)
		assert(Engine.side == "server", "SetNetworkOwner is server-only")
		assert(not self.Anchored, "an anchored part has no network owner")
		data[self].owned = player
		data[self].history = { { at = Engine.clock, cf = placeOf(self) } }
	end,
}
methods.Seat = {
	Sit = function(self, humanoid)
		assert(isInstance(humanoid) and isA(humanoid, "Humanoid"), "Sit wants a Humanoid")
		humanoid.Sit = true
		data[self].props.Occupant = humanoid
		-- The avatar is carried along with the car.
		local root = data[humanoid].parent.HumanoidRootPart
		local weld = new("Weld", "SeatWeld")
		weld.Part0 = self
		weld.Part1 = root
		weld.C0 = CFrame.new(0, 1.7, 0.2)
		weld.Parent = self
	end,
}
methods.Humanoid = {
	SetStateEnabled = function(_, state, on)
		assert(typeof(state) == "EnumItem" and type(on) == "boolean", "SetStateEnabled(state, boolean)")
	end,
}
methods.Workspace = {
	GetServerTimeNow = function()
		return 1_700_000_000 + Engine.clock
	end,
	BulkMoveTo = function(_, parts, frames)
		assert(#parts == #frames, "BulkMoveTo lists differ in length")
		for index, item in parts do
			data[item].props.CFrame = frames[index]
		end
	end,
}
methods.Terrain = {
	Clear = function()
		Engine.terrain = { blocks = {}, voxels = {}, colors = {} }
	end,
	SetMaterialColor = function(_, material, color)
		Engine.terrain.colors[material.Name] = color
	end,
	FillBlock = function(_, cf, size, material)
		assert(typeof(material) == "EnumItem", "FillBlock wants a material")
		table.insert(Engine.terrain.blocks, { cf = cf, size = size, material = material.Name })
	end,
	WriteVoxels = function(_, region, resolution, materials, occupancy)
		assert(resolution == 4, "WriteVoxels only takes a resolution of 4")
		local size = region.Size / 4
		local low = (region.CFrame.Position - region.Size / 2) / 4
		for _, n in { low.X, low.Y, low.Z } do
			assert(math.abs(n - math.round(n)) < 1e-3, "the region is not on the voxel grid")
		end
		for _, list in { materials, occupancy } do
			assert(#list == size.X and #list[1] == size.Y and #list[1][1] == size.Z, "voxel lists do not fit")
		end
		table.insert(Engine.terrain.voxels, { x = low.X * 4, y = low.Y * 4, z = low.Z * 4, occ = occupancy })
	end,
}
methods.Players = {
	GetPlayers = function(self)
		local out = {}
		for _, child in data[self].children do
			if data[child].class == "Player" then
				table.insert(out, child)
			end
		end
		return out
	end,
	GetPlayerByUserId = function(self, userId)
		for _, player in self:GetPlayers() do
			if player.UserId == userId then
				return player
			end
		end
		return nil
	end,
	GetNameFromUserIdAsync = function(_, userId)
		wait(0.1)
		return `Racer{userId}`
	end,
}
methods.RunService = {
	IsServer = function()
		return Engine.side == "server"
	end,
	IsClient = function()
		return Engine.side == "client"
	end,
	IsStudio = function()
		return false
	end,
}
methods.RemoteEvent = {
	FireServer = function(self, ...)
		assert(Engine.side == "client", "FireServer is client-only")
		local args = send(data[self].props.Name, ...)
		after(Engine.latency, function()
			signalOf(self, "OnServerEvent"):fire(Engine.player, table.unpack(args, 1, args.n))
		end)
	end,
	FireClient = function(self, player, ...)
		assert(Engine.side == "server", "FireClient is server-only")
		assert(isInstance(player) and isA(player, "Player"), "FireClient wants a Player first")
		local args = send(data[self].props.Name, ...)
		if player == Engine.player then
			after(Engine.latency, function()
				signalOf(self, "OnClientEvent"):fire(table.unpack(args, 1, args.n))
			end)
		end
	end,
}
methods.RemoteEvent.FireAllClients = function(self, ...)
	assert(Engine.side == "server", "FireAllClients is server-only")
	if Engine.player then
		self:FireClient(Engine.player, ...)
	end
end
methods.UserInputService = {
	IsKeyDown = function(_, key)
		assert(typeof(key) == "EnumItem", "IsKeyDown wants a KeyCode")
		return Engine.keys[key.Name] == true
	end,
	GetFocusedTextBox = function()
		return nil
	end,
	GetGamepadState = function()
		return Engine.gamepad
	end,
}
methods.GuiService = {
	GetGuiInset = function()
		return Vector2.new(0, 58), Vector2.zero
	end,
}
methods.StarterGui = {
	SetCoreGuiEnabled = function(_, kind, on)
		assert(typeof(kind) == "EnumItem" and type(on) == "boolean", "SetCoreGuiEnabled(kind, boolean)")
	end,
}
methods.Debris = {
	AddItem = function(_, item, seconds)
		after(seconds, function()
			if not data[item].destroyed then
				item:Destroy()
			end
		end)
	end,
}
methods.Sound = {
	Play = function(self)
		assert(self.SoundId ~= "", "a sound with no id was played")
		data[self].props.IsPlaying = true
		local name = data[self].props.Name
		Engine.playing[name] = (Engine.playing[name] or 0) + 1
	end,
	Stop = function(self)
		data[self].props.IsPlaying = false
	end,
}
methods.TweenService = {
	Create = function(_, item, _, goal)
		for key, value in goal do
			checkType(data[item].class, key, data[item].info.props[key].type, value)
		end
		return {
			Play = function()
				for key, value in goal do
					item[key] = value
				end
			end,
		}
	end,
}
methods.DataModel = {
	GetService = function(self, name)
		classOf(name)
		local found = self:FindFirstChild(name)
		if not found then
			found = new(name, name)
			setParent(found, self)
		end
		return found
	end,
	BindToClose = function(_, fn)
		Engine.onClose = fn
	end,
}

-- STORES ----------------------------------------------------------------------

local function tripStore()
	wait(0.12)
	if Engine.storeDown then
		error("502: API Services rejected request with error", 0)
	end
end
local function openStore(name: string, ordered: boolean)
	Engine.storage[name] = Engine.storage[name] or {}
	local held = Engine.storage[name]
	local store = {}
	local function check(value)
		checkPlain(value, `store {name}`)
		if ordered then
			assert(type(value) == "number" and value % 1 == 0, "an ordered store only takes whole numbers")
		end
	end
	function store.GetAsync(_, key)
		tripStore()
		return copy(held[key])
	end
	function store.UpdateAsync(_, key, change)
		tripStore()
		local value = change(copy(held[key]))
		check(value)
		held[key] = copy(value)
		return value
	end
	function store.GetSortedAsync(_, ascending, size)
		assert(ordered and not ascending and size <= 100, "bad GetSortedAsync")
		tripStore()
		local rows = {}
		for key, value in held do
			table.insert(rows, { key = key, value = value })
		end
		table.sort(rows, function(a, b)
			return a.value > b.value
		end)
		return {
			GetCurrentPage = function()
				return table.move(rows, 1, math.min(size, #rows), 1, {})
			end,
		}
	end
	return store
end
methods.DataStoreService = {
	GetDataStore = function(_, name)
		return openStore(name, false)
	end,
	GetOrderedDataStore = function(_, name)
		return openStore(name, true)
	end,
}

-- RUNNING SCRIPTS -------------------------------------------------------------

local loaded: { [string]: { [any]: any } } = { server = {}, client = {} }
local environments: { [any]: any } = {}

local function pathOf(item: any): string
	local names = {}
	local at = item
	while at and data[at].class ~= "DataModel" do
		table.insert(names, 1, data[at].props.Name)
		at = data[at].parent
	end
	return table.concat(names, ".")
end

local runScript
local function requireFrom(from: any, target: any): any
	local module = target
	if type(target) == "string" then
		module = data[from].parent
		for step in string.gmatch(target, "[^/]+") do
			if step == ".." then
				module = data[module].parent
			elseif step ~= "." then
				module = module:FindFirstChild(step)
				assert(module, `{pathOf(from)} requires "{target}", which does not exist`)
			end
		end
	end
	assert(isInstance(module) and data[module].class == "ModuleScript", `{pathOf(from)}: bad require`)
	local cache = loaded[Engine.side]
	if cache[module] == nil then
		cache[module] = "loading"
		cache[module] = runScript(module)
	end
	assert(cache[module] ~= "loading", `{pathOf(module)} requires itself in a circle`)
	return cache[module]
end

function runScript(item: any): any
	local osLibrary = setmetatable({
		clock = function()
			-- Creeps forward within a frame, so time-sliced code really does slice.
			sinceFrame += 0.00005
			return Engine.clock + sinceFrame
		end,
	}, { __index = os })
	local environment = {
		game = Engine.game,
		workspace = Engine.game:GetService("Workspace"),
		script = item,
		task = taskLibrary,
		os = osLibrary,
		Instance = {
			new = function(class, parent)
				assert(parent == nil, "set Parent last, not through Instance.new")
				classOf(class)
				return new(class)
			end,
		},
		require = function(target)
			return requireFrom(item, target)
		end,
		print = function(...)
			table.insert(Engine.log, table.concat({ ... }, " "))
		end,
		warn = function(...)
			problem(`WARN {table.concat({ ... }, " ")}`)
		end,
		TweenInfo = {
			new = function(...)
				return { ... }
			end,
		},
	}
	for _, name in
		{
			"CFrame",
			"Color3",
			"ColorSequence",
			"Enum",
			"NumberRange",
			"NumberSequence",
			"NumberSequenceKeypoint",
			"Region3",
			"UDim",
			"UDim2",
			"Vector2",
			"Vector3",
		}
	do
		environment[name] = roblox[name]
	end
	environments[item] = environment
	local chunk = luau.load(data[item].props.Source, { debugName = pathOf(item), environment = environment })
	return chunk()
end

-- THE WORLD -------------------------------------------------------------------

--- Open a place file and get it to the moment before anyone presses Play.
function Engine.open(path: string)
	local place = roblox.deserializePlace(fs.readFile(path))
	local function bring(from: any): any
		local item = new(from.ClassName, from.Name)
		if from:IsA("LuaSourceContainer") then
			data[item].props.Source = from.Source
		end
		for _, child in from:GetChildren() do
			setParent(bring(child), item)
		end
		return item
	end
	Engine.game = bring(place)
	local space = Engine.game:GetService("Workspace")
	local camera = new("Camera", "Camera")
	camera.ViewportSize = Vector2.new(1280, 778)
	camera.Parent = space
	space.CurrentCamera = camera
	if not space:FindFirstChild("Terrain") then
		new("Terrain", "Terrain").Parent = space
	end
	Engine.game:GetService("UserInputService").PreferredInput = Enum.PreferredInput.KeyboardAndMouse
	Engine.game:GetService("UserInputService").GamepadEnabled = false
	Engine.game:GetService("GuiService").ReducedMotionEnabled = false
end

function Engine.addCharacter(player: any)
	local model = new("Model", player.Name)
	local root = new("Part", "HumanoidRootPart")
	root.Size = Vector3.new(2, 2, 1)
	root.Parent = model
	model.PrimaryPart = root
	local humanoid = new("Humanoid", "Humanoid")
	humanoid.Health = 100
	humanoid.Parent = model
	model.Parent = Engine.game:GetService("Workspace")
	player.Character = model
	signalOf(player, "CharacterAdded"):fire(model)
end

function Engine.removeCharacter(player: any)
	local model = player.Character
	signalOf(player, "CharacterRemoving"):fire(model)
	player.Character = nil
	model:Destroy()
end

function Engine.join(name: string, userId: number): any
	local players = Engine.game:GetService("Players")
	local player = new("Player", name)
	player.UserId = userId
	new("PlayerGui", "PlayerGui").Parent = player
	player.Parent = players
	signalOf(players, "PlayerAdded"):fire(player)
	Engine.addCharacter(player)
	return player
end

function Engine.leave(player: any)
	signalOf(Engine.game:GetService("Players"), "PlayerRemoving"):fire(player)
	setParent(player, nil)
end

function Engine.startServer()
	Engine.side = "server"
	spawn(function()
		runScript(Engine.game.ServerScriptService.Server)
	end)
	Engine.side = "harness"
end

function Engine.startClient(player: any)
	Engine.player = player
	data[Engine.game:GetService("Players")].props.LocalPlayer = player
	Engine.side = "client"
	spawn(function()
		runScript(Engine.game.StarterPlayer.StarterPlayerScripts.Client)
	end)
	Engine.side = "harness"
end

--- A module as one side of the game sees it, for looking inside.
function Engine.module(side: string, item: any): any
	return loaded[side][item]
end

function Engine.signal(item: any, name: string)
	return signalOf(item, name)
end

--- Pretend to be another player's client.
function Engine.fireAs(player: any, remote: string, ...)
	local item = Engine.game.ReplicatedStorage.MagpyeNet:FindFirstChild(remote)
	signalOf(item, "OnServerEvent"):fire(player, ...)
end

function Engine.frame(dt: number)
	Engine.clock += dt
	sinceFrame = 0
	local run = Engine.game:GetService("RunService")
	signalOf(run, "PreRender"):fire(dt)
	signalOf(run, "PreSimulation"):fire(dt)
	signalOf(run, "PostSimulation"):fire(dt)
	signalOf(run, "Heartbeat"):fire(dt)
	local due = {}
	for index = #queue, 1, -1 do
		if queue[index].at <= Engine.clock then
			table.insert(due, table.remove(queue, index))
		end
	end
	table.sort(due, function(a, b)
		return if a.at == b.at then a.seq < b.seq else a.at < b.at
	end)
	for _, item in due do
		item.run()
	end
end

--- Run until `done` says so. Returns false if it took longer than `limit` seconds.
function Engine.untilTrue(limit: number, done: () -> boolean, each: (() -> ())?): boolean
	local began = Engine.clock
	while not done() do
		if Engine.clock - began > limit then
			return false
		end
		if each then
			each()
		end
		Engine.frame(1 / 60)
	end
	return true
end

function Engine.run(seconds: number)
	local stop = Engine.clock + seconds
	while Engine.clock < stop do
		Engine.frame(1 / 60)
	end
end

function Engine.raw(item: any): any
	return data[item]
end

return Engine
