#!/bin/sh
# Builds the page's WebAssembly from the same source as practice. Run from this folder.
set -e
RUSTFLAGS="" cargo build --release --lib --target wasm32-unknown-unknown --target-dir target/web
cp target/web/wasm32-unknown-unknown/release/tonguegym.wasm ../docs/studies/tonguegym/tonguegym.wasm
ls -la ../docs/studies/tonguegym/tonguegym.wasm
