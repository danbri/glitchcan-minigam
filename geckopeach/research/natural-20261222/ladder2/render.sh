# Fitted controls of fitrec.py, rendered by the page's code:   bash render.sh <folder of fitrec.py> <id,id,...>      writes <folder>/js/<id>.wav
set -e
H=$(cd "$(dirname "$0")" && pwd)
for i in ${2//,/ }; do python3 "$H/../../../tools/export-net.py" "$1/$i.pkl" "$1/$i.bin" --bits 8 > /dev/null; done
python3 "$H/dumprec.py" "$1/in.json" "$2" "$1"
node "$H/sayrec.mjs" "$1/{id}.bin" "$1/in.json" "$1/js"
