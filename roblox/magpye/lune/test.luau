--!strict
-- lune run test : run every spec in tests/. Exits 1 on any failure, or if it finds none.
local fs = require("@lune/fs")
local process = require("@lune/process")

local only = process.args[1]
local passed, failed = 0, 0
local files = fs.readDir("tests")
table.sort(files)
for _, file in files do
	local name = string.match(file, "^(.+)%.spec%.luau$")
	if name and (not only or only == name) then
		local spec = (require)(`../tests/{name}.spec`) :: { [string]: () -> () }
		local titles = {}
		for title in spec do
			table.insert(titles, title)
		end
		table.sort(titles)
		for _, title in titles do
			local ok, err = pcall(spec[title])
			if ok then
				passed += 1
			else
				failed += 1
				print(`FAIL  {name}: {title}\n      {err}`)
			end
		end
	end
end
print(`{passed} passed, {failed} failed`)
if failed > 0 or passed == 0 then
	process.exit(1)
end
