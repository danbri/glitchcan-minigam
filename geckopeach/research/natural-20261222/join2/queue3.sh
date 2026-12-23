#!/bin/bash
J=/home/user/wt-diff-dl/join2; cd $(dirname $0); B=pros=$J/pB.json; S='set={"spread":[0,0.6,0],"dips":1}'
./one.sh F0bs $J/bin/J1.bin $B "$S" shuffle=1; ./one.sh J0v $J/bin/J0.bin $B "$S"
echo ALL
