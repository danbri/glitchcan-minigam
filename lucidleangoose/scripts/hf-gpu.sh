#!/bin/bash
# Prepare a Hugging Face GPU job (image node:24-bookworm) for the Ana fast lab.
# The container has the NVIDIA kernel driver, but often no Vulkan user library, so fetch
# the one of the same driver version. Then run the command in the arguments.
# Use and costs: docs/people-body/proprioception/hf-gpu.md
set -e
HOME_DIR="$(cd "$(dirname "$0")/.." && pwd)"
V=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader | head -1)
nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader; nproc
apt-get update -qq && apt-get install -y -qq libvulkan1 vulkan-tools libx11-6 libxext6 libegl1 libgl1 xz-utils kmod >/dev/null 2>&1
mkdir -p /opt/nv /opt/dawn
if ! ls /usr/lib/x86_64-linux-gnu/libGLX_nvidia.so.* >/dev/null 2>&1; then
  cd /opt/nv
  for u in tesla/$V XFree86/Linux-x86_64/$V; do curl -fsSL -o d.run https://us.download.nvidia.com/$u/NVIDIA-Linux-x86_64-$V.run && break; done
  sh d.run -x --target x >/dev/null && rm d.run
  cp -n x/*.so.$V x/libnvidia-egl* /usr/lib/x86_64-linux-gnu/ 2>/dev/null || true
  ldconfig; ln -sf libGLX_nvidia.so.$V /usr/lib/x86_64-linux-gnu/libGLX_nvidia.so.0
fi
echo '{"file_format_version":"1.0.0","ICD":{"library_path":"libGLX_nvidia.so.0","api_version":"1.3.0"}}' > /opt/nv/icd.json
export VK_ICD_FILENAMES=/opt/nv/icd.json VK_DRIVER_FILES=/opt/nv/icd.json
vulkaninfo --summary 2>&1 | grep -E "deviceName|driverInfo|ERROR" || true
cd /opt/dawn && npm i --silent webgpu@0.6.2 >/dev/null 2>&1
export DAWN=/opt/dawn/node_modules/webgpu/index.js
cd "$HOME_DIR"
"$@"
