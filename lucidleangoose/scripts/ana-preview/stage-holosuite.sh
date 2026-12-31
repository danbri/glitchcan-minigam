#!/usr/bin/env bash
# Weight updates change the hashed JS chunks and their entry point.
# Refuse a broader release if a binary or material changed as well.
set -euo pipefail
cd "$(dirname "$0")/../.."
build=dist/holosuite
room=../ana-preview/holosuite
test -s "$build/holosuite.html"
test -s "$build"/assets/holosuite-*.js
test -s "$room/index.html"
cmp src/engine/ana/controller.wasm "$build"/assets/controller-*.wasm
for file in "$build"/assets/*; do
  case "$file" in
    *.js|*-policy-*.bin) continue ;;
    *) cmp "$file" "$room/assets/${file##*/}" ;;
  esac
done
# This runs only in the publication checkout. Remove obsolete tracked
# chunks only when a newly hashed version of that same chunk exists.
for old in "$room"/assets/*.js; do
  if [[ ! -f "$build/assets/${old##*/}" ]]; then
    name=${old##*/}
    test -s "$build/assets/${name%-????????.js}"-????????.js
    git rm -q -- "$old"
  fi
done
cp "$build"/assets/*.js "$room/assets/"
cp "$build/holosuite.html" "$room/index.html"
