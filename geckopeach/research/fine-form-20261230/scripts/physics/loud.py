"""The numbers of data/goals.md by loudness: python3 loud.py <pkl of real.py> [names]"""
import os,pickle,sys,numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..'); import real as R
O=pickle.load(open(sys.argv[1],'rb'));B=[(-4,99),(-8,-4),(-12,-8),(-16,-12),(-24,-16)]
for n in sys.argv[2:] or O:
    T=[R.table(list(O[n].values()),*b) for b in B];print(n,len(O[n]))
    for k in ('period','strength','form1','form2','noise0','noise1','noise2','noise3','noise4','noise5'): print('   %-9s'%k,' '.join('%7.2f'%t[k] for t in T))
