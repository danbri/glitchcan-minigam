export OMP_NUM_THREADS=1 TF_CPP_MIN_LOG_LEVEL=2
nice -n 10 python3 fitrec.py /home/user/wt-diff-dl/ladder2/fit-B bdl-b0147,bdl-b0143,bdl-b0146,bdl-b0126 --steps 400 --const --times
