#!/bin/sh
# MP3 clips at -20 LUFS (peak at most -1.5 dB), mono, 64 kbit/s, as geckopeach/ci/clips.mjs does.   sh clips.sh <folder of WAV files> <folder for the clips> <suffix> <id> ...
from=$1; to=$2; name=$3; shift 3
for id do
  set -- $(ffmpeg -hide_banner -nostats -nostdin -i "$from/$id.wav" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | awk '/I:/{i=$2} /Peak:/{p=$2} END{print i, p}')
  gain=$(awk -v i="$1" -v p="$2" 'BEGIN{a=-20-i; b=-1.5-p; print (a<b)?a:b}')
  ffmpeg -hide_banner -loglevel error -nostdin -y -i "$from/$id.wav" -af "volume=${gain}dB,adelay=100" -ac 1 -c:a libmp3lame -b:a 64k -map_metadata -1 -id3v2_version 0 "$to/$id-$name.mp3"
done
