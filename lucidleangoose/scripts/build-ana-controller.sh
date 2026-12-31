#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
cargo build --locked --release --manifest-path rummage/ana-page/Cargo.toml --features unified --target wasm32-unknown-unknown
cp rummage/ana-page/target/wasm32-unknown-unknown/release/ana_page.wasm src/engine/ana/controller.wasm
