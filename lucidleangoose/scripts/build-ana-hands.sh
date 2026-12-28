#!/usr/bin/env bash
# Compatibility entry point. All live activities now use one articulated body.
exec bash "$(dirname "$0")/build-ana-controller.sh"
