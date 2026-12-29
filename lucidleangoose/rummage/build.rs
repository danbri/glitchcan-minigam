fn main() {
    if std::env::var_os("CARGO_FEATURE_PATHS").is_none() {
        return;
    }
    let dir = "../src/engine/characters/muscle-body";
    println!("cargo:rerun-if-changed={dir}");
    println!("cargo:rerun-if-changed=../src/engine/ana/sinuses.js");
    println!("cargo:rerun-if-changed=../src/engine/ana/model.js");
    println!("cargo:rerun-if-changed=../src/engine/ana/model.json");
    println!("cargo:rerun-if-changed=paths.mjs");
    let file = std::path::PathBuf::from(std::env::var_os("OUT_DIR").unwrap()).join("table.rs");
    assert!(std::process::Command::new("node")
        .arg("paths.mjs")
        .arg(file)
        .status()
        .unwrap()
        .success());
}
