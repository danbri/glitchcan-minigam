"""Our forms against three women, at the same loudness: af_heart in the same texts, slt and clb from ../data/people.json.
  python3 compare.py <out of irregular.py> <forms ...>"""
import json,os,sys,numpy as np
O=json.load(open(sys.argv[1])); O|={n:v for n,v in json.load(open(os.path.dirname(os.path.abspath(__file__))+'/../data/people.json')).items() if n in ('slt','clb')}; N=sys.argv[2:]; W=['heart','slt','clb']; B=['.1-.5','.5-1','1-2','2-4','4-7.5']
print('irr: women min..max | voices; mean size of difference to heart, and distance outside the women')
for i in range(4):
    print('loud',[0,-6,-10,-15][i])
    for k in range(5):
        w=[O[n]['irr'][i][k] for n in W]; print('   %-6s %6.1f..%5.1f heart %5.1f |'%(B[k],min(w),max(w),w[0]),' '.join('%6.1f'%O[n]['irr'][i][k] for n in N))
    for m in ('1','3','10'): w=[O[n]['period'][m][i] for n in W]; print('   per %-3s%6.2f..%5.2f heart %5.2f |'%(m,min(w),max(w),w[0]),' '.join('%6.2f'%O[n]['period'][m][i] for n in N))
    for g in ('strength','strength_mid'): w=[O[n][g]['1'][i] for n in W]; print('   %-7s%5.2f..%5.2f heart %5.2f |'%(g[-7:],min(w),max(w),w[0]),' '.join('%6.2f'%O[n][g]['1'][i] for n in N))
for p in ('start','middle','end'):
    for k in range(5): w=[O[n]['irr_place'][p][k] for n in W]; print('  %-7s%-6s%6.1f..%5.1f heart %5.1f |'%(p,B[k],min(w),max(w),w[0]),' '.join('%6.1f'%O[n]['irr_place'][p][k] for n in N))
for j,l in enumerate(('loud','weak')):
    for k in range(2,5): w=[O[n]['beat'][j][k] for n in W]; print('  beat %s %-6s%5.2f..%5.2f |'%(l,B[k],min(w),max(w)),' '.join('%6.2f'%O[n]['beat'][j][k] for n in N))
for n in N:
    a=np.array(O[n]['irr']); h=np.array(O['heart']['irr']); w=np.array([O[q]['irr'] for q in W]); out=np.maximum(0,np.maximum(a-w.max(0),w.min(0)-a)); print(n,'diff to heart %.2f'%abs(a-h).mean(),'outside the women %.2f'%out.mean(),'most over %.1f'%(a-w.max(0)).max(),{k:(round(v['no_pitch'],2),round(v['level'],1)) for k,v in O[n]['last'].items()})
