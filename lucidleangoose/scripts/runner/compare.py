"""Package the actor and compare matched training runs against subject 16."""
import sys
from train import np,json,Path,root,standard,transitions,roll,holdout,bank,metrics

test=standard(transitions(np.asarray(holdout['frames'])))
def compare(actor):
    rows=[]
    for kg in (74,110):
        for pace in (2.4,2.65,2.9):
            a=roll(actor,kg,pace,n=1200)
            row=metrics(a)
            assert row.get('completed',True)
            # Symmetric Chamfer in standardised transition space. Every
            # motion has to account for coverage as well as precision.
            z=standard(transitions(a[240::4,:6]))
            d=((z[:,None,:]-test[None,:,:])**2).mean(axis=2)
            rows.append(dict(kg=kg,pace=pace,**row,heldOut=.5*(d.min(0).mean()+d.min(1).mean())))
    return rows

def summary(path):
    data=json.loads(Path(path).read_text())
    assert np.array_equal(data.pop('bank'),bank)
    if 'initial' in data:
        # Select the same 90% interpolation in both arms of the experiment.
        # Selected on CPU contact error and peak load, without mocap scoring.
        data['beforeInterpolation']=data['actor']
        data['actor']=(.9*np.asarray(data['actor'])+.1*np.asarray(data['initial']['actor'])).round(7).tolist()
    data['results']=compare(data['actor'])
    data['heldOutMean']=float(np.mean([r['heldOut'] for r in data['results']]))
    print(path,data['heldOutMean'])
    return data

if __name__=='__main__':
    full,ablated=map(summary,sys.argv[1:])
    assert full['ampWeight']>0 and ablated['ampWeight']==0
    assert (full['rounds'],full['size'])==(ablated['rounds'],ablated['size'])
    report={'testClip':holdout['id'],'seed':8179,'historyColumns':['generation','best loss','median loss','mean real score','mean elite score'],
            'withPrior':full,'withoutPrior':ablated}
    path=root/'docs/people-body/run-training.json'
    path.write_text(json.dumps(report,indent=1)+'\n')
    policy=root/'src/engine/characters/run-policy.json'
    policy.write_text(json.dumps({'actor':full['actor'],'bank':bank.tolist()})+'\n')
