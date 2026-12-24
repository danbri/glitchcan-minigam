#!/bin/bash
# See shots.mjs. PACKAGES: a folder outside the repository with "npm install webgpu jpeg-js pngjs" done in it; VULKAN: the folder with the software Vulkan driver of Chromium.
set -e
here=$(cd "$(dirname "$0")" && pwd); : "${PACKAGES:?folder with the packages webgpu, jpeg-js and pngjs}"
: "${VULKAN:=$(dirname "$(find /opt/pw-browsers -name vk_swiftshader_icd.json | head -1)")}"
export PACKAGES; out=$(realpath -m "$1"); shift; cp "$here/shots.mjs" "$PACKAGES/shots.mjs"; cd "$PACKAGES"
LD_LIBRARY_PATH=$VULKAN VK_ICD_FILENAMES=$VULKAN/vk_swiftshader_icd.json nice node --max-old-space-size=3000 shots.mjs "$here/../.." "$out" "$@"
