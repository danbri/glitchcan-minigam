#!/usr/bin/env bash
# Ship only articulated Ana task solvers. Run from lucidleangoose.
set -eu
build() {
  cargo build --locked --release --features hands --manifest-path "rummage/$1/Cargo.toml" --target wasm32-unknown-unknown
  cp "rummage/$1/target/wasm32-unknown-unknown/release/${1//-/_}.wasm" "docs/studies/$2"
}
build ana-page ana-push/walk-hands.wasm
build dance-page dance/dance-hands.wasm
build ana-bin rummage/ana-hands.wasm
