# HO for the eight development sentences, and the machine scores of the tool: a description, no decision.   bash dev.sh
cd "$(dirname "$0")"; O=/home/user/wt-diff-dl/which/choice
nice -n 15 python3 -c "
from amount import *
o = '$O/psola-ours'; os.makedirs(o, exist_ok=True)
for i in DEV: sf.write(f'{o}/{i}.wav', make(i, *ours(i))[0], FS, 'FLOAT')"
nice -n 15 python3 ../speakers/score4.py --pair $O/rec $O/psola-same $O/psola-rms $O/psola-ours $O/world-same $O/world-rms
