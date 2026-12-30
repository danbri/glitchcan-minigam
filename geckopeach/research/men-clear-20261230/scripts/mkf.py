import json,sys,copy
F=json.load(open('/home/user/wt-men2/geckopeach/research/real-readers-20261229/scripts/forms.json')); B=F['presentreal2']
def v(**k):
    d=copy.deepcopy(B); h=k.pop('hiss',{}); d['hiss'].update(h)
    for a,b in k.items():
        if b is None: d.pop(a,None)
        else: d[a]=b
    return d
