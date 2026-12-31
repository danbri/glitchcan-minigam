# Opinion of the folders of fair.py or say.mjs: bash judge.sh <score name> <name>=<folder> ...   -> <score name>-uqd.json, -sd.json (UTMOS22, DNSMOS; SCOREQ, DistillMOS). WHAT=u,q,d: also NISQA-TTS
o=$1; shift; L=$(dirname $0)/../../learned-correction-20261230/scripts
flock $LOCK nice python3 $L/score.py $o-uqd.json ${WHAT:-u,d} "$@" 2>&1 | grep -v -i warn; flock $LOCK nice python3 $L/judges2.py $o-sd.json "$@" 2>&1 | grep -v -i warn
