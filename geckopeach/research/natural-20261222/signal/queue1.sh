cd /home/user/wt-signal/geckopeach/research/natural-20261222/signal; W=/home/user/wt-diff-dl/signal; export TF_CPP_MIN_LOG_LEVEL=2
for s in 0 1; do nice -n 10 python3 train5.py $W/run/h$s --seed $s --hub 5.7 --layers 7 > $W/run/h$s.log 2>&1; nice -n 10 python3 train5.py $W/run/a$s --seed $s --layers 7 > $W/run/a$s.log 2>&1; done
echo TRAINED; for n in h0 a0 h1 a1; do ./eval5.sh $n $W/run/$n/ema.pkl; done; echo DONE
