#!/bin/sh
# Run from lucidleangoose with the wasm32-unknown-unknown target installed.
set -eu
for crate in ana-bin dance-page ana-page; do
  cargo build --locked --release --features paths --manifest-path "rummage/$crate/Cargo.toml" --target wasm32-unknown-unknown
done
cp rummage/ana-bin/target/wasm32-unknown-unknown/release/ana_bin.wasm docs/studies/rummage/ana-paths.wasm
cp rummage/dance-page/target/wasm32-unknown-unknown/release/dance_page.wasm docs/studies/dance/dance-paths.wasm
cp rummage/ana-page/target/wasm32-unknown-unknown/release/ana_page.wasm docs/studies/ana-push/walk-paths.wasm
