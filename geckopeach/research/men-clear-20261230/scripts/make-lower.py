import sys; sys.argv=['x']; exec(open('forms.py').read().split("if __name__")[0])
def f(dh=2,**k):
    h={a:[b[0]+dh,b[1]+dh,*b[2:]] for a,b in LH.items()}
    return man(hiss=h,air=[7500,-15],**{**LOW,'larynx':.7,'reach':1.15,'pitch':.78,'gain':6,'pocket':[1.65,.6],**k})
S5=[[2100,5,1],[3700,1,2],[4900,12,2.5],[6750,-17,4]]
S6=[[1500,2,1],[2300,3,1.3],[4900,12,2.5],[6750,-17,4]]
O={"l5":f(pocket=[1.75,.7],source=[[1500,3,1],[2400,4,1.5],[4900,12,2.5],[6750,-17,4]]),"l6":f(throat=1.2,larynx=.85,gain=2.5,pocket=[1.8,.75],source=S6),"l7":f(throat=1.2,larynx=1,gain=1.5,pocket=[1.8,.8],source=S6)}
json.dump(O,open('lq.json','w'))
S7=[[1500,2,1],[2300,3,1.3],[4900,14,2.5],[6750,-17,4]]
O={'m1':f(dh=3,throat=1.2,larynx=.85,gain=3.3,pocket=[1.7,.75],source=S7)}
json.dump(O,open('lr.json','w'))
