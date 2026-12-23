#!/bin/bash
# the next forms of README.md section 2, in the fixed order
J=/home/user/wt-diff-dl/join2; cd $(dirname $0); B=pros=$J/pB.json
./one.sh F0b $J/bin/J1.bin $B 'set={"spread":[0,0.6,0],"dips":1}'; ./one.sh F1 $J/bin/J1.bin $B 'set={"spread":[0,0.6,0.7],"dips":0.7}'
echo ALL
