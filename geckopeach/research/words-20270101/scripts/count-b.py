import json,random,re
S='/tmp/claude-0/s/771556418488/scratchpad/words1/sets/'; J=json.load(open(S+'judge.json'))
import sys; WIDE=len(sys.argv)>1
W=set(map(int,'''4 5 6 7 9 15 16 17 20 22 24 27 34 35 41 42 43 47 49 51 56 61 63 65 69 71 74 84 95 97 99 100 101 102 105 107 108 112 114 118 119 123 128 129 131 132 140 143 144 147 148 151 153 158 159 161 162 174 180 182 184 189 192 193 198 205 206 209 210 213 215 216 218 220 221 222 224 225 227 229 230 238 240 243 247 249 250 252 254 255 257 261 262 263 268 274 275 276 282 284 285 291 292 294 295 296 298 299 302 304 307 309 311 315 319 320 322 324 327 329 330 337 341 347 354 358 359 363 369 377 385 387 391 394 395 397 402 412 416 421 423 434 448 454 468 484 486 491 493 496 501 507 509 514 517 523 526 531 538 540 541 542 543 549 553 565 567 577 579 588 601 605 609 612 614 619 620 622 623 625 626 628 630 632 636 640 641 643 645 648 649 654 662 670 681 684 687 699 705 710 717 719 722 730 734 738 744 746 757 758 761 764 767 768 777 784 789 790 793 796 800 803 806 817 823 825 840 841 846 847 849 854 864 865 866 868 871 878 879 881 884 886 888 902 911 913 923 927 932 933 934 935 938 966 968 970 972 974 975 977 978 979 980 981 993 994 996 997 1001 1008 1009 1012 1015 1017 1019 1020 1029 1031 1034 1039 1042 1044 1050 1051 1053 1058 1060 1062 1069 1070 1071 1073 1074 1077 1089 1094 1101 1105 1106 1107 1113 1115 1122 1125 1128 1134 1136 1142 1146 1156 1159 1165 1169 1177 1179 1183 1185 1186 1192 1193 1202 1209 1212 1219 1231 1248 1252 1256 1265 1266 1267 1269 1273 1276 1280 1283 1285 1292 1301 1312 1334 1338 1342 1346 1356 1358 1359 1364 1374 1385 1393 1395 1396 1401 1402 1403 1404 1407 1409 1412 1413 1422 1427 1430 1431 1432 1434 1439 1447 1462 1464 1469 1472 1475 1478 1479 1480 1482 1485'''.split()))
Sm=set(map(int,'''1 2 14 25 66 72 75 79 80 81 130 135 136 138 152 164 166 172 175 191 194 195 196 211 234 253 256 265 269 290 297 306 316 318 339 352 375 378 381 382 388 389 399 414 419 426 432 433 458 477 489 490 499 505 527 545 546 547 548 550 551 560 562 566 604 611 618 633 635 639 646 651 666 667 672 673 676 685 689 691 711 712 724 729 742 752 753 763 778 783 792 811 819 827 830 832 834 858 862 872 873 880 882 887 896 898 901 903 906 909 914 924 931 936 937 940 941 976 985 987 998 1011 1021 1023 1035 1036 1038 1045 1046 1055 1088 1093 1104 1109 1114 1132 1144 1150 1152 1174 1178 1182 1208 1226 1235 1245 1257 1288 1303 1320 1337 1347 1354 1355 1388 1389 1397 1437 1460 1483 1486 1487 1494 1498'''.split()))
W|={959,39,1135,1175,1204,1117}; Sm|={1319,1163,728,1484,1410,1222,1474,466,1087,96,1080,126,239}
# a form that is right at one place and wrong at the other
def wrong(i,k,c):
    if i==238: return 'close watch' not in c or 1
    if i==153: return 'from the bow' in c
    if i==1098: return 0
    if i==1413: return 'steroid' in c or 'ecstasy' in c or 1
    return i in W
B=json.load(open(S+'b.json')); T=json.load(open(S+'b-texts.json')); order=[(s,t) for s in ('cv','talk','news','story','said') for t in B[s]]
def txt(t): return t if isinstance(t,str) else t[1]
pos={}
for s,t in order: pos.setdefault(txt(t),s)
sets=[pos.get(t,'?') for t in T]
N={k:json.load(open(S+f'b-{k}.json')) for k in ('old','new')}
n=[sum(len(p['words']) for p in r) for r in N['new']]
F={k:[0]*len(T) for k in N}; small={k:0 for k in N}; rows=[]
for i,(w,s,v) in enumerate(J):
    for k,ti,ni,c,us,said,tag in v:
        x=wrong(i,k,c) or (WIDE and i in Sm); F[k][ti]+=bool(x); small[k]+=i in Sm
        if x: rows.append([k,sets[ti],w,s,c])
for k in N:
    for ti,r in enumerate(N[k]):
        for p in r:
            for w in p['words']:
                if w[0].lower()=='houses' and w[1].endswith('S AH0 Z'): F[k][ti]+=1; rows.append([k,sets[ti],'houses',w[1],''])
json.dump(rows,open(S+'b-wrong.json','w'))
def rate(k,I): return 1000*sum(F[k][i] for i in I)/sum(n[i] for i in I)
random.seed(1)
def boot(f,I): 
    z=sorted(f([random.choice(I) for _ in I]) for _ in range(500)); return (z[487]-z[12])/3.92
for name in ['cv','talk','news','story','cv+talk+story','all']:
    I=[i for i,s in enumerate(sets) if name=='all' or s in name.split('+')]
    print(name,len(I),'sentences',sum(n[i] for i in I),'words: old %.1f (%d) new %.1f (%d) difference %.1f +- %.1f; sentences with a fault old %.1f%% new %.1f%%'%(rate('old',I),sum(F['old'][i] for i in I),rate('new',I),sum(F['new'][i] for i in I),rate('new',I)-rate('old',I),boot(lambda q:rate('new',q)-rate('old',q),I),100*sum(F['old'][i]>0 for i in I)/len(I),100*sum(F['new'][i]>0 for i in I)/len(I)))
print('small',small, set(sets))
print('NEW wrong:', '; '.join(f'{w} {s.replace(" ",".")}' for k,_,w,s,c in rows if k=='new'))
