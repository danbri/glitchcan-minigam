set -e
cd /tmp/claude-0/s/088318727467/scratchpad/docwt/lucidleangoose
for k in suit skin underwear; do echo "== cage $k"; nice -n 8 node scripts/sdf-body/cage.mjs 34 $k 2>&1 | tail -3; done
for s in layers/body-bones layers/chest-numbers layers/body-muscles-bake sdf-body/fat sdf-body/measures garments/mesh-file; do echo "== $s"; nice -n 8 node scripts/$s.mjs 2>&1 | tail -4 | cut -c1-400; done
echo "== bones in the skin"; d=$(mktemp -d -p /tmp/claude-0/s/088318727467/scratchpad); nice -n 8 node scripts/sdf-body/bones.mjs $d | tail -2; cd scripts/sdf-body; cp ../../public/characters/ana-head.json $d/head.json; nice -n 8 python3 bones.py $d 1.0 | tail -30
echo DONE; date -u +%T
