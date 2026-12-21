R=/home/user/wt-source2; W=/tmp/claude-0/s/771556418488/scratchpad/src2
J=$1; shift
for d in "$@"; do nice -n 15 python3 -I $R/geckopeach/research/prosody2-20261216/scripts/judge2.py $R $d $J clean,tel; echo judged $J $d; done
