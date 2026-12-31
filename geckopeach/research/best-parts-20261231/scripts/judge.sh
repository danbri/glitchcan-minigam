# judge.sh <name of the two score files> <name=folder> ...   UTMOS22, NISQA-TTS, DNSMOS (<name>-uqd.json), SCOREQ, DistillMOS (<name>-sd.json). L, SCOREQ, DISTILL, NISQA, REF, WORK come from the environment. One form takes less than 5 minutes.
o=$1; shift
for a in "$@"; do
  nice python3 $L/score.py $o-uqd.json u,q,d $a 2>&1 | grep -v -i warn
  nice python3 $L/judges2.py $o-sd.json $a 2>&1 | grep -v -i warn
done
