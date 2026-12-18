#!/usr/bin/env bash
# Puts a planner core into the mod: planner-core.js, blocks.json and core.json, from the planner's repository
# (DruidicData/base-generator, tools/core-bundle), and theme.json (the website's colours) when the core has one. Checks every file against the SHA-256 in core.json.
#   tools/update-core.sh core-v1.9.0                      a release of the planner core (GitHub)
#   tools/update-core.sh ../Base-Generator/tools/core-bundle/out     a core built locally (node build.mjs)
set -euo pipefail
src="${1:?give a release tag (core-vX.Y.Z) or a folder}"
dest="$(cd "$(dirname "$0")/.." && pwd)/src/main/resources/assets/baseplanner/core"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
if [ -d "$src" ]; then
  cp "$src"/planner-core.js "$src"/blocks.json "$src"/core.json "$tmp"/
  [ -f "$src"/theme.json ] && cp "$src"/theme.json "$tmp"/ || true
else
  for f in planner-core.js blocks.json core.json; do
    curl -fsSL -o "$tmp/$f" "https://github.com/DruidicData/base-generator/releases/download/$src/$f"
  done
  curl -fsSL -o "$tmp/theme.json" "https://github.com/DruidicData/base-generator/releases/download/$src/theme.json" || rm -f "$tmp/theme.json"
fi
for f in planner-core.js blocks.json $( [ -f "$tmp/theme.json" ] && echo theme.json ); do
  want="$(grep -o "\"$f\": \"[0-9a-f]*\"" "$tmp/core.json" | grep -o '[0-9a-f]\{64\}')"
  got="$(sha256sum "$tmp/$f" | cut -d' ' -f1)"
  [ "$want" = "$got" ] || { echo "$f does not match core.json" >&2; exit 1; }
done
mkdir -p "$dest"
cp "$tmp"/* "$dest"/
grep '"plannerVersion"\|"commit"' "$dest/core.json"
