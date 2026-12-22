#!/bin/sh
# Builds the WebAssembly that src/engine/characters/flesh.js loads. Run from this folder.
set -e
RUSTFLAGS="-C target-feature=+simd128" cargo build --release --lib --target wasm32-unknown-unknown --target-dir target/web
cp target/web/wasm32-unknown-unknown/release/flesh.wasm ../public/characters/flesh.wasm
ls -la ../public/characters/flesh.wasm
