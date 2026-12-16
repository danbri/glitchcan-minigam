#!/usr/bin/env bash
# Render 49 poses from the exported SDF. Use the return path for a loop.
# Run from lucidleangoose. Requires FFmpeg with libx264.
set -eu
out=docs/studies/05-figures
dir=$(mktemp -d)
echo "Rendering in $dir"
seq 0 48 | xargs -n 1 -P "${JOBS:-3}" sh -c '
  node --no-warnings scripts/figure-chalk.mjs lift "$0/$1.png" 400 "$1" && echo "Frame $1"
' "$dir"
ffmpeg -v error -y -framerate 24 -i "$dir/%d.png" -filter_complex \
 '[0:v]split[a][b];[a]tpad=stop_mode=clone:stop=7[up];[b]reverse,tpad=stop_mode=clone:stop=7[down];[up][down]concat=n=2:v=1:a=0[v]' \
 -map '[v]' -c:v libx264 -threads 3 -crf 16 -pix_fmt yuv420p -movflags +faststart "$out/lift.mp4"
cp "$dir/35.png" "$out/lift.png"
ffprobe -v error -select_streams v -show_entries stream=width,height,nb_frames,duration "$out/lift.mp4"
# Keep the source frames out of the repository.
echo "Frames in $dir"
