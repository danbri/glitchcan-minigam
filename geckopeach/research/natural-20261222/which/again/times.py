import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from lib import *
ours=lambda i: wav(S+'oo/%s/bdl-%s.wav'%(i[-4:],i[4:])) if os.path.exists(S+'oo/%s/bdl-%s.wav'%(i[-4:],i[4:])) else wav(W+'which/ours/%s.wav'%i)
cache={}
def meas(n,x,t):
    if n not in cache: a,s=letters(x,t); cache[n]=(np.array([q[1] for q in a]),f0(x),s)
    return cache[n]
O={}
for k in ('HH1','HH2','HO1','HO2','HX1','HX2','OH1','OH2','OO1','OO2','K1','K2'):
    i=P[k]['id']; t=P[k]['text']; tc,(ft,ff),sc=meas(k,mp3(k),t); row={}
    for n,x in (('recording',raw('bdl',i)),('ours',ours(i)),('slt',raw('slt',i)),('rms',raw('rms',i))):
        tr,(gt,gf),s=meas(n+i,x,t); a=np.polyfit(tr,tc,1); e=tc-np.polyval(a,tr)
        g=np.interp(ft,tc,tr); v=np.interp(g,gt,np.where(np.isnan(gf),0,gf)); near=gf[np.clip(np.round(g/.01).astype(int),0,len(gf)-1)]; ok=~np.isnan(ff)&~np.isnan(near)
        A=12*np.log2(ff[ok]); B=12*np.log2(near[ok]); A-=np.median(A); B-=np.median(B); row[n]=(1000*np.sqrt((e**2).mean()),1000*np.abs(e).max(),float(np.corrcoef(A,B)[0,1]),float(np.abs(A-B).mean()))
    O[k]=row; print('%-4s ctc %.2f median f0 %.1f'%(k,sc,np.nanmedian(ff)),' | '.join('%s: times rms %3.0f ms max %3.0f, pitch r %.2f diff %.2f st'%(n,*v) for n,v in row.items()),flush=True)
json.dump(O,open(S+'v2.json','w'))
