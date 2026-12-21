# render man 50 + UTMOS22 for tag/knobs
W=/tmp/claude-0/s/771556418488/scratchpad/src2; R=/home/user/wt-source2; S=$R/geckopeach/research/source2-20261221/scripts
T=$1; K=$2; V=${3:-man}; N=${4:-50}
D=$W/r$N/$T; [ -f $D/manifest.json ] || python3 -I $S/srender.py $D "$K" $V $N >/dev/null
[ -f $D/mos.json ] || nice -n 10 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/mos2.py $R $D
echo done $T
