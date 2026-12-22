"""Six test portraits: python sample.py 0 1 2 3 4 5 (written to the kit folder)."""
import sys, time
from roman import *
N={'nose/nose-hump-incr':.7,'chin/chin-prominent-incr':.4}; F={'nose/nose-greek-incr':.4}
WH=(.78,.74,.66)
X=[dict(age=44,genes=N,bg=(.07,.022,.016),grey=.2,hair=lambda m,c,g:crop(m,c,g,.45,.26,.15),clothes=dict(toga=(WH,PURPLE),stripe=(.0,.22))),
dict(age=69,genes={**N,'head/head-fat-decr':.5},grey=.85,hair=lambda m,c,g:crop(m,c,g,.85,.2,.1),clothes=dict(toga=(WH,None),stripe=(.0,.22))),
dict(age=48,genes={'nose/nose-greek-incr':.6,'head/head-square':.5},grey=.15,hair=lambda m,c,g:crop(m,c,g,0,.42,.8),face=dict(length=.3,curl=.7),clothes=dict(toga=(WH,PURPLE))),
dict(sex='female',age=26,genes=F,hair=lambda m,c,g:comb_back(m,c,g,wave=.0,nodus=1),clothes=dict(tunic=(.40,.11,.07))),
dict(sex='female',age=34,genes=F,hue=(.06,.025,.01),hair=lambda m,c,g:comb_back(m,c,g,part=False,tower=1),clothes=dict(tunic=(.10,.17,.24))),
dict(sex='female',age=55,genes=N,grey=.5,bg=(.03,.045,.045),hair=lambda m,c,g:comb_back(m,c,g,wave=.35),clothes=dict(tunic=(.30,.24,.10),toga=((.34,.10,.12),None)))]
for i in map(int,sys.argv[1:]):
    t=time.time()
    try: make(f'{R}sample_{i}.png',seed=i+3,samples=28,**X[i]); print('done',i,round(time.time()-t,1),flush=True)
    except Exception as e: import traceback; traceback.print_exc()
