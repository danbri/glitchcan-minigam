import os,sys,json,random
B='/tmp/claude-0/s/771556418488/scratchpad/advcheck/'
os.environ['LOSS_WORK']=B+'w'; sys.path.insert(0,B+'wip/geckopeach/research/loss-20261221/scripts')
import lossrun
M=['utmos22']+[m%q for m in ('parakeet-tdt|%s|hyp','whisper-small|%s|hyp','moonshine-base|%s|hyp','hubert-large|%s') for q in ('clean','tel')]
S=json.load(open(B+'conf.json')); random.seed(3)
for v in ('girl','boy','woman'):
    F=json.load(open(B+'fp-%s.json'%v)); K=json.load(open(B+'wip/geckopeach/research/voices-20261222/confirm-%s.json'%v))
    J=[(n,s,i) for n in F for s in (0,1) for i in range(70) if F[n][s][i][0][0]=='a']
    J+=random.sample([(n,s,i) for n in ('new','G') for s in (0,1) for i in range(70) if F[n][s][i][0][0]!='a'],8)
    R=lossrun.Runner('x'+v,v)
    for n,s,i in J: R.eval(K[n],S[i],M,7+s)
    R.p.stdin.close(); print(v,len(J),'done',flush=True)
