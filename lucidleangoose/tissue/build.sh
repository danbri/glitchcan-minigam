#!/bin/sh
# Builds the WebAssembly that src/engine/characters/tissue.js loads. Run from this folder.
set -e
RUSTFLAGS="-C target-feature=+simd128" cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/tissue.wasm ../public/characters/tissue.wasm
