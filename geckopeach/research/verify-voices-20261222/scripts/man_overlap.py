import json,sys
sys.path.insert(0,'wip/geckopeach/research/voices-20261222/scripts')
import common as c, importlib.util
s=importlib.util.spec_from_file_location('ls','wip/geckopeach/research/loss-20261221/scripts/sets.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
D={m.S150[i] for i in m.MAP+m.VAL[40:]+m._o[110:]}; L={m.S150[i] for i in m.LINE}
for k in ('check','design','line'): print(k,len(c.SETS[k]),'in man-step design',len(D&set(c.SETS[k])),'in man-step line search',len(L&set(c.SETS[k])))
