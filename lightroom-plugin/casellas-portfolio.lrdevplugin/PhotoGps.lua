-- Coordenades GPS per al mapa de la web (/photos/map).
--
-- Les fotos publicades no porten GPS a l'EXIF (se'n treu a propòsit), així
-- que les coordenades van a part, a src/data/photo-gps.json. Aquest mòdul
-- recull operacions (set/remove) i les aplica amb scripts/photo-gps.mjs.
-- S'ha de cridar dins d'una async task (fa servir LrTasks.execute).

local LrFileUtils = import 'LrFileUtils'
local LrPathUtils = import 'LrPathUtils'
local LrTasks = import 'LrTasks'

local PhotoGps = {}

-- Clau al JSON: categoria[/subcategoria]/<nom net>.webp (igual que els webp).
function PhotoGps.key(category, subcategory, cleanStem)
	return category .. '/' .. (subcategory and (subcategory .. '/') or '') .. cleanStem .. '.webp'
end

-- ops: llista de { action = 'set'|'remove', key = ..., lat = ..., lon = ... }
--      o { action = 'keep', categories = 'cat1,cat2' } (treu la resta de categories)
function PhotoGps.apply(repoRoot, ops)
	if #ops == 0 then return true end
	local tmpDir = LrPathUtils.getStandardFilePath('temp')
	local opsFile = LrPathUtils.child(tmpDir, 'agit-gps-ops.txt')
	local errFile = LrPathUtils.child(tmpDir, 'agit-gps.err')

	local f = io.open(opsFile, 'w')
	if not f then return false end
	for _, op in ipairs(ops) do
		if op.action == 'set' then
			f:write(string.format('set\t%s\t%.6f\t%.6f\n', op.key, op.lat, op.lon))
		elseif op.action == 'keep' then
			f:write(string.format('keep\t%s\n', op.categories))
		else
			f:write(string.format('remove\t%s\n', op.key))
		end
	end
	f:close()

	local script = LrPathUtils.child(LrPathUtils.child(repoRoot, 'scripts'), 'photo-gps.mjs')
	local ok, exit = LrTasks.pcall(LrTasks.execute, string.format('""node" "%s" "%s" 2>>"%s""', script, opsFile, errFile))
	LrFileUtils.delete(opsFile)

	if not ok or exit ~= 0 then
		local stderr = ''
		if LrFileUtils.exists(errFile) then stderr = LrFileUtils.readFile(errFile) or '' end
		local log = io.open(LrPathUtils.child(LrPathUtils.child(repoRoot, 'scripts'), 'lightroom-sync.log'), 'a')
		if log then
			log:write(os.date('%Y-%m-%d %H:%M:%S') .. '  ERROR actualitzant photo-gps.json (codi '
				.. tostring(exit) .. ') ' .. stderr .. '\n')
			log:close()
		end
		LrFileUtils.delete(errFile)
		return false
	end
	LrFileUtils.delete(errFile)
	return true
end

return PhotoGps
