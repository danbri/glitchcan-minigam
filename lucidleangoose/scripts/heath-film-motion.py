"""Check projected movement of the fixed roofline in the Titan recording.
Optional independent image check. Supply a frame directory used by
heath-camera-film.mjs. Alternatively supply the released MP4.
Requires Pillow and NumPy, plus ffmpeg for MP4.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def motion(a, b):
    # Ignore people and use an 8-pixel search in each direction.
    cost = [np.mean((b[:, 16:-16] - a[:, 16+k:784+k])**2) for k in range(-8, 9)]
    i = int(np.argmin(cost))
    assert 0 < i < 16
    left, mid, right = cost[i-1:i+2]
    # Quadratic fit about the discrete minimum in pixels.
    return i - 8 + (left-right)/(2*(left+right-2*mid))


def roofline(path):
    if path.is_dir():
        for index in range(120):
            with Image.open(path / f"titan{index:03d}.jpg") as frame:
                assert frame.size == (800, 640)
                yield np.asarray(frame.convert("L"), dtype=np.float32)[16:66]
    else:
        raw = subprocess.check_output([
            "ffmpeg", "-loglevel", "error", "-i", str(path),
            "-vf", "crop=800:50:0:16", "-pix_fmt", "gray", "-f", "rawvideo", "pipe:1"
        ])
        yield from np.frombuffer(raw, dtype=np.uint8).reshape((120, 50, 800)).astype(np.float32)


frames = list(roofline(Path(sys.argv[1])))
steps = [motion(a, b) for a, b in zip(frames, frames[1:])]
print("transitions,min_px,max_px,largest_change_px,reverse")
print(f"{len(steps)},{min(steps):.5f},{max(steps):.5f},"
      f"{max(abs(np.diff(steps))):.5f},{sum(x < 0 for x in steps)}")
assert min(steps) >= 0, "Camera reversed on the Titan crossing"
