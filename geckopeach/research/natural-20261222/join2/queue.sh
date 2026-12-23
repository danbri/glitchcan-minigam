#!/bin/bash
J=/home/user/wt-diff-dl/join2; cd $(dirname $0); B=pros=$J/pB.json
OLD=1 ./one.sh K $J/bin/k8.bin; OLD=1 ./one.sh J0p $J/bin/J0.bin; ./one.sh J0m $J/bin/J0.bin pros=$J/pM.json
./one.sh F0 $J/bin/J1.bin $B 'set={"spread":[0,0.6,0.7],"dips":1}'; ./one.sh F0s $J/bin/J1.bin $B 'set={"spread":[0,0.6,0.7],"dips":1}' shuffle=1; ./one.sh J0v $J/bin/J0.bin $B 'set={"spread":[0,0.6,0.7],"dips":1}'
echo ALL
