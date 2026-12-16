# both-judge errors for phones: python3 both.py dir PH,PH
import json,sys,collections
d=sys.argv[1]; phs=sys.argv[2].split(',')
E=json.load(open(d+'/errors.json'))
c=collections.Counter(); ex=collections.Counter()
for r in E:
    if r['p'] not in phs: continue
    a,b=r['whisper-small'],r['parakeet-tdt']
    if a[0]!='ok' and b[0]!='ok':
        c[(r['p'],r['v'],r['c'])]+=1; ex[(r['p'],r['w'],str(a[1]),str(b[1]))]+=1
print(d, sum(c.values()), dict(c))
for k,v in ex.most_common(25): print('  ',v,k)
