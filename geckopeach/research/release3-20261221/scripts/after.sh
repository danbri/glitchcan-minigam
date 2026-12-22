#!/bin/bash
# after.sh: after confirm.sh: rate test and ablation with the second CTC judge (and UTMOS22 for the rate test).
cd "$(dirname "$0")"; while pgrep -f confirm.sh >/dev/null; do sleep 5; done
nice -n 10 python3 run.py a search2 7 uh ../specs/rate.json; ./save.sh "rate test, second CTC judge and UTMOS22"
nice -n 10 python3 run.py a check 7 h ../specs/abl.json; ./save.sh "ablation, second CTC judge"
