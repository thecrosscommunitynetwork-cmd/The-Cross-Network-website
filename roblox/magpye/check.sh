#!/usr/bin/env bash
# Every check that can run without Roblox Studio. Needs the tools in aftman.toml.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out

echo "== build";  rojo build -o Magpye.rbxl
echo "== tests";  lune run test
echo "== play"
mkdir -p out/play
pids=()
for levels in "1 2" "3 4" "5 6"; do
  # shellcheck disable=SC2086
  lune run play $levels >"out/play/${levels// /-}.txt" 2>&1 & pids+=($!)
done
played=0
for pid in "${pids[@]}"; do wait "$pid" || played=1; done
grep -hE "FAIL|ERROR|^Level|finished in|play-through" out/play/*.txt || true
[ "$played" = 0 ] || { echo "play-through failed, see out/play/"; exit 1; }
if command -v luau-lsp >/dev/null; then
  echo "== types"
  rojo sourcemap -o sourcemap.json
  defs="${ROBLOX_TYPES:-out/globalTypes.d.luau}"
  [ -f "$defs" ] || curl -fsSL -o "$defs" \
    https://raw.githubusercontent.com/JohnnyMorganz/luau-lsp/main/scripts/globalTypes.d.luau
  luau-lsp analyze --definitions=@roblox="$defs" --sourcemap=sourcemap.json --base-luaurc=.luaurc src
fi
echo "== lint";   selene src
echo "== format"; stylua --check src lune tests
echo "all checks passed"
