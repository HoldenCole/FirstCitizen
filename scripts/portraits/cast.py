"""The whole cast, in layers that fit each other: 36 men and 24 women in 12 bloodlines, bare-headed, at five or six ages, 12 small children,
   and one shared set of hair, beards, clothes and wreaths. Every skull has the same shape under the hair (only the face
   between the ears carries the genes), so any hair or beard sits on any face, and the game can mix and colour them.
   python cast.py OUT_DIR PART PARTS [only names...]     (skips layers already made, so it can be stopped and resumed)"""
import sys, time, zlib
from roman import *
LINES=12; MEN=3; WOMEN=2
AX=[('head/head-fat',.35),('head/head-scale-horiz',.35),('head/head-scale-vert',.3),('head/head-scale-depth',.2),('head/head-angle',.3,'in','out'),
('nose/nose-hump',.75),('nose/nose-greek',.4),('nose/nose-curve',.5,'concave','convex'),('nose/nose-width1',.5),('nose/nose-width2',.5),('nose/nose-width3',.55),('nose/nose-point',.6,'up','down'),('nose/nose-scale-vert',.45),('nose/nose-scale-depth',.5),('nose/nose-volume',.4),('nose/nose-flaring',.4),('nose/nose-point-width',.5),
('mouth/mouth-scale-horiz',.5),('mouth/mouth-upperlip-volume',.6),('mouth/mouth-lowerlip-volume',.6),('mouth/mouth-angles',.25,'up','down'),('mouth/mouth-trans',.35,'up','down'),('mouth/mouth-scale-depth',.3),('mouth/mouth-cupidsbow',.5),
('chin/chin-width',.6),('chin/chin-height',.5),('chin/chin-prominent',.6),('chin/chin-prognathism',.35),('chin/chin-bones',.5),('chin/chin-cleft',.4),('chin/chin-jaw-drop',.4),
('forehead/forehead-scale-vert',.4),('forehead/forehead-temple',.4),('forehead/forehead-trans',.35,'forward','backward'),('eyebrows/eyebrows-angle',.4,'up','down'),('eyebrows/eyebrows-trans',.5,'up','down'),('neck/neck-scale-horiz',.4),
('cheek/*-cheek-bones',.7),('cheek/*-cheek-volume',.5),('cheek/*-cheek-inner',.4),('eyes/*-eye-scale',.45),('eyes/*-eye-height2',.45),('eyes/*-eye-corner1',.35,'up','down'),('eyes/*-eye-corner2',.3,'up','down'),('eyes/*-eye-trans',.35,'in','out'),('eyes/*-eye-bag',.4),('eyes/*-eye-eyefold',.5,'up','down'),
('ears/*-ear-scale',.4),('ears/*-ear-wing',.6),('ears/*-ear-lobe',.5)]
SHAPE=['oval','round','rectangular','square','triangular','invertedtriangular','diamond']
# hair, eyes, skin tint and descent of the bloodlines: Italians mostly, two from Africa and the East, two fair
HUE={'black':(.012,.008,.006),'dark':(.03,.015,.008),'brown':(.06,.028,.012),'chestnut':(.10,.038,.014),'fair':(.24,.13,.05)}
BLOOD=[('dark','brown',(1,.97,.94),0),('black','brown',(.93,.87,.8),.12),('brown','brownlight',(1,.98,.97),0),('dark','grey',(1,.97,.95),0),('black','brown',(.66,.55,.47),.42),('chestnut','green',(1,.98,.98),0),
('dark','brown',(.95,.9,.84),.08),('fair','blue',(1,.99,1),0),('black','brown',(.8,.71,.62),.25),('brown','brown',(.98,.94,.9),0),('dark','bluegreen',(1,.96,.93),0),('black','brownlight',(.9,.83,.75),.1)]
def draw(r): return np.clip(r.normal(0,.62,len(AX)),-1.25,1.25)
def genes(sex,line,k):
    a=np.random.default_rng(700+line); b=np.random.default_rng(zlib.crc32(f'{sex}{line}.{k}'.encode())); kin=draw(a); own=draw(b); w=.6; v=(kin*w+own*(1-w)*1.9)*(1.1 if sex=='male' else .75); g={}
    for x,val in zip(AX,v):
        n,amp=x[:2]; lo,hi=(x[2],x[3]) if len(x)>2 else ('decr','incr')
        if sex=='female' and 'eyebrows-angle' in n: val=abs(val)*.6
        for side in (('l','r') if '*' in n else ('',)): g[n.replace('*',side)+'-'+(hi if val>0 else lo)]=min(1,abs(val)*amp*1.2)
    S1,S2=(SHAPE[int(x.integers(7))] for x in (a,b)); f1,f2=.3+.4*a.random(),.2+.35*b.random(); wt,mu,i=float(np.clip(b.normal(.5,.2),.12,.95)),float(b.uniform(.35,.7)),int(b.integers(11))
    if sex=='male':   # level or lifted brows: slanting down to the nose they make a villain of an honest man
        up=g.pop('eyebrows/eyebrows-angle-up',0); down=g.pop('eyebrows/eyebrows-angle-down',0); g['eyebrows/eyebrows-angle-up']=.3+.4*up+.15*down; g['eyebrows/eyebrows-trans-up']=max(g.pop('eyebrows/eyebrows-trans-up',0),.15); g.pop('eyebrows/eyebrows-trans-down',0)
        g['head/head-'+S1]=f1; g['head/head-'+S2]=f2; return g,wt,mu,[1,12,8,9,1,12,8,9,12,8,12][i]   # full brows: thin ones look plucked
    # a woman keeps the family's nose and mouth, but not a man's jaw, brow or scowl
    for n in g:
        if n.startswith(('chin/','head/','neck/','forehead/')): g[n]*=.45
        if n.startswith('nose/'): g[n]*=.7
    soft={'square':'round','rectangular':'oval','triangular':'diamond'}; g['head/head-'+soft.get(S1,S1)]=f1*.7; g['head/head-'+soft.get(S2,S2)]=f2*.6
    for n in [n for n in g if 'eyebrows-angle' in n]: g['eyebrows/eyebrows-angle-up']=.35+.25*g.pop(n)   # level brows: slanting ones scowl
    for n,w in WOMAN.items():
        m=n.replace('incr','~').replace('decr','incr').replace('~','decr'); x=g.pop(m,0) if m!=n else 0; w-=x
        g[n if w>=0 else m]=min(1,g.get(n if w>=0 else m,0)+abs(w))
    return g,min(wt,.7),mu*.45,SLIM[i]
WOMAN={'chin/chin-width-decr':.45,'chin/chin-bones-decr':.4,'chin/chin-height-decr':.2,'nose/nose-scale-vert-decr':.25,'nose/nose-volume-decr':.25,'nose/nose-width2-decr':.2,'mouth/mouth-upperlip-volume-incr':.3,'mouth/mouth-lowerlip-volume-incr':.35,
**{f'eyes/{s}-eye-scale-incr':.4 for s in 'lr'},**{f'eyes/{s}-eye-height2-incr':.25 for s in 'lr'},**{f'cheek/{s}-cheek-bones-incr':.25 for s in 'lr'},'eyebrows/eyebrows-trans-up':.2,'neck/neck-scale-horiz-decr':.3}
SLIM=[1,5,8,10,12,5,10,1,8,10,12]
DESCENT=[0,.12,0,0,.5,0,.08,0,.3,0,0,.12]
AGES=dict(i=dict(t=2),m=dict(c=8,y=19,a=30,b=43,d=57,e=71),f=dict(c=8,y=18,a=30,b=46,e=66)); TURN=17
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
kid=lambda age:'t' if age<4 else age<13
_R={}
def skull(sex,child):
    """the shape everyone shares, and how far each point may move with the genes: fully in the face, not at all under the hair"""
    if (sex,child) not in _R:
        hv=body(sex,2 if child=='t' else 8 if child else 30,{}); m=Man(hv,1); a,y=m.uvw(m.W); d=np.degrees(a); w=(1-smooth(d,58,90))*(1-smooth(y,.42,.8))*smooth(m.W[:,2],m.chin[2]-.62,m.chin[2]-.12)
        ear=np.array(sorted(EARS)); w[ear]=0; _R[sex,child]=(hv,w)
    return _R[sex,child]
def shape(sex,age,g={},weight=.5,muscle=.5,af=0):
    ref,w=skull(sex,kid(age)); hv=body(sex,age,g,weight,muscle,{'caucasian':1-af,'african':af} if af else None)
    # heads of different ages stand at different heights: line up the ears first
    e=sorted(EARS); hv=hv+(ref[e].mean(0)-hv[e].mean(0)); return ref+(hv-ref)*w[:,None]
def bodymat(sex,age):
    S=lambda a:glob.glob(D+f'skins/{a}_caucasian_{sex}/*.png')[0]; a,b,k=('young','middleage',min(1,max(0,(age-22)/20))) if age<42 else ('middleage','old',min(1,(age-42)/22)); return skin(S(a),(1,.97,.94),S(b),k)
def low_chin(m,age):
    """a small child has hardly a neck: look for his chin close under the mouth, where the profile turns back"""
    if age<4:
        P_=sorted((x for x in m.W[np.unique(m.tri)] if abs(x[0])<.05 and x[1]<m.ear[1]-.3 and m.mouth[2]-.75<x[2]<m.mouth[2]-.1),key=lambda x:-x[2]); f=min(x[1] for x in P_); m.chin=next((q for q in P_ if q[1]>f+.12 and q[2]<m.mouth[2]-.2),P_[-1])
def scene(hv,seed,sex,age,brow=1,size=(300,360)):
    reset(*size,samples=28); s=bpy.context.scene; s.render.film_transparent=True; s.render.image_settings.color_mode='RGBA'; m=Man(hv,seed); low_chin(m,age); hem=m.chin[2]-.16 if age<4 else -99   # a small child is only ever drawn from the chin up: his clothes begin there
    F_=[x for x in m.F if m.W[x[0],2].min()>hem]; m.body=mesh('b',hv,[x[0] for x in F_],BASE[1],[x[1] for x in F_],bodymat(sex,age),2); m.eyes=eyes(hv,'brown'); g=min(1,max(0,(age-45)/35)); m.fuzz=[]
    for q,c in((f'eyebrows/eyebrow{brow:03d}/eyebrow{brow:03d}',tuple(x*(1-g)+.33*g for x in (.035,.018,.01))),('eyelashes/eyelashes01/eyelashes01',(.02,.012,.008))):
        x,uv,F,Fu=fit(D+q+'.mhclo',hv); m.fuzz.append(mesh('e',x,F,uv,Fu,cut(D+q+'.png',c)))
    ref=skull(sex,kid(age))[0]; r=Man(ref,1); low_chin(r,age); m.ref=r; k=.84 if age<4 else .90 if age<13 else 1; stage((0,r.ear[1]-.3,r.top-1.55*k),3.85*k,TURN); return m
def shot(f): bpy.context.scene.render.filepath=f; bpy.ops.render.render(write_still=True)
def face(out,sx,l,k,a):
    sex='female' if sx=='f' else 'male'; age=AGES[sx][a]; g,wt,mu,brow=genes(sex,l,k)
    if a=='t': brow=10; g={n:w for n,w in g.items() if 'eyebrows/' not in n}; g['eyebrows/eyebrows-angle-up']=1.6; g['eyebrows/eyebrows-trans-up']=.8
    if a in 'ct': g={n:w*(.5 if a=='c' else .3) for n,w in g.items()}
    m=scene(shape(sex,age,g,wt+(.08 if age>40 else 0),mu,DESCENT[l]),l*31+k,sex,age,brow); shot(out+'.png')
    # the eyes alone, brown and blue, cut to a strip across the face
    m.body.is_holdout=True; m.fuzz[0].hide_render=True; s=bpy.context.scene; s.render.use_border=True; s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=.2,.72,.44,.68
    shot(out+'.brown.png'); old=m.eyes; bpy.data.objects.remove(old); m.eyes=eyes(m.hv,'lightblue'); shot(out+'.blue.png')
GREY=(.30,.29,.28)   # hair and cloth are made in neutral grey and coloured by the game
def long_hair(m,col,grey,L=.75,c=.25): crop(m,col,grey,.04,L,c,27000,-.9)
def loose(m,col,grey,n=26000):
    """a girl's hair, parted and falling behind the shoulders"""
    p,nn=m.roots(n,lambda p:(lambda a,y:y>line(a,0)-.02)(*m.uvw(p)),EARS); sg=np.where(p[:,0]>=0,1,-1.); k=16; q=p.copy(); nr=nn; out=[p-nn*.02]; lay=m.r.random(len(p)); L=(1.7+.5*m.r.random(len(p)))/k; ph=m.r.normal(0,.4,len(p)); cl=m.r.integers(0,len(p),len(p)//45); fr=np.array([np.argmin(((p[cl]-x)**2).sum(1)) for x in p])
    for i in range(1,k+1):
        t=i/k; front=np.clip((m.ear[1]+.2-q[:,1])/1.0,0,1); d=np.stack([sg*(1-t)*1.2*(np.abs(q[:,0])<.85),front*1.3+.12,np.full(len(q),-.5-1.5*t)],1); d=tang(d,nr)*(1-t*.6)+d*t*.6; d[:,0]+=.22*np.sin(t*11+ph+fr*.7); d/=np.linalg.norm(d,axis=1)[:,None]; q=q+d*L[:,None]; q=q+(q[cl][fr]-q)*.12; q,nr=m.near(q,(.04+.13*lay)*min(1,.4+t*3)); out.append(q)
    two('hair',np.stack(out,1),.0042,col,grey,m.r)
def crown(m,col,grey):
    """a plait wound round the head like a crown"""
    comb_back(m,col,grey,wave=.05); r=m.r; T=np.linspace(-math.pi,math.pi,90); c=np.array([[math.sin(t)*.83,m.ear[1]-.02-math.cos(t)*.93,m.eye[2]+m.h*(.86+.10*math.cos(t))] for t in T]); q,nn=m.near(c,np.full(90,.17)); P_=[]
    for s in range(3):
        ph=T*11+s*2.094; o=q+nn*(.075*np.sin(2*ph))[:,None]+np.array([0,0,1.])*(.085*np.cos(ph))[:,None]
        for _ in range(420): a=r.random()*6.28; w=.062*math.sqrt(r.random()); P_.append(o+nn*w*math.cos(a)+np.array([0,0,1.])*w*math.sin(a)+r.normal(0,.004,(90,3)))
    two('plait',np.array(P_),.0045,col,grey,r)
def lock(m,col,grey,c0,c1,size,turns,num=420,bow=.0):
    """one corkscrew curl hanging from c0 to c1"""
    r=m.r; T=np.linspace(0,1,46); c0,c1=np.array(c0,float),np.array(c1,float); c=c0+(c1-c0)*T[:,None]; c[:,0]+=np.sign(c0[0])*bow*np.sin(T*math.pi); P_=[]
    for _ in range(num):
        w=size*.55*math.sqrt(r.random()); a=r.random()*6.28; e=1-.18*r.random(); ph=T*turns*6.28; R=size*np.minimum(1,.35+T*3)*(1-.35*T)
        P_.append(c*1.0+np.stack([np.cos(ph)*R+w*math.cos(a),np.sin(ph)*R+w*math.sin(a),np.full(46,w*.6*math.sin(a+1))],1)*(1 if e else 1)+r.normal(0,.003,(46,3)))
    two('lock',np.array(P_),.0042,col,grey,r)
def ringlets(m,col,grey):
    """waved over the ears, small curls at the temples and two long ones on the neck, as Agrippina wore it"""
    comb_back(m,col,grey,wave=.38,vol=.15,bun=(.24,.32,.05)); e=m.ear; z=m.eye[2]
    for s in(1,-1):
        for i,(y,dz,L) in enumerate(((-.36,.34,.34),(-.26,.20,.36),(-.14,.10,.34))): x=m.near(np.array([[s*.8,e[1]+y,z+dz]]),np.array([.07]))[0][0]; lock(m,col,grey,x,x+np.array([s*.05,-.03,-L]),.055,2.6,300)
        for y,L in((.18,1.35),(.34,1.25)): x=np.array([s*.70,e[1]+y,e[2]-.02]); lock(m,col,grey,x,x+np.array([s*.06,-.28,-L-.3]),.066,6.5,460)
def melon(m,col,grey): comb_back(m,col,grey,part=False,vol=.2,melon=6.5,bun=(.25,.4,.62))
def low(m,col,grey): comb_back(m,col,grey,wave=.12,vol=.12,bun=(.30,.36,-.05),over=.11)
def plain(m,col,grey): comb_back(m,col,grey,vol=.035,bun=(.17,.25,.40),n=20000)
def topknot(m,col,grey): comb_back(m,col,grey,part=False,vol=.13,wave=.22,bun=(.25,.5,1.95),by=.42)
HAIR=dict(m=dict(curls=lambda m,c,g:crop(m,c,g,0,.33,.42),fringe=lambda m,c,g:crop(m,c,g,0,.36,.06,30000,1.3),crop=lambda m,c,g:crop(m,c,g,0,.11,.04,30000),locks=lambda m,c,g:crop(m,c,g,0,.46,.8),swept=lambda m,c,g:crop(m,c,g,.12,.44,.14,28000,-.9),long=long_hair,receding=lambda m,c,g:crop(m,c,g,.5,.27,.2),bald=lambda m,c,g:crop(m,c,g,.88,.2,.12)),
 f=dict(knot=lambda m,c,g:comb_back(m,c,g,wave=.05),nodus=lambda m,c,g:comb_back(m,c,g,part=False,wave=.05,nodus=1.25),tower=lambda m,c,g:comb_back(m,c,g,part=False,tower=1),waves=lambda m,c,g:comb_back(m,c,g,wave=.42,vol=.16),crown=crown,loose=loose,ringlets=ringlets,melon=melon,low=low,plain=plain,topknot=topknot),
 i=dict(down=lambda m,c,g:crop(m,c,g,.1,.20,.10,15000),curls=lambda m,c,g:crop(m,c,g,.05,.24,.5,17000)),b=dict(short=lambda m,c,g:crop(m,c,g,0,.30,.12),curls=lambda m,c,g:crop(m,c,g,0,.32,.6)),g=dict(knot=lambda m,c,g:comb_back(m,c,g,wave=.1),loose=loose))
BEARD=dict(stubble=dict(length=.05,curl=.05,n=17000),short=dict(length=.12,curl=.25,n=15000),full=dict(length=.27,curl=.6),long=dict(length=.55,curl=.45,n=17000))
def laurel(m,col):
    M,b,L=mat('leaf'); b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=.4; b.inputs['Metallic'].default_value=.0 if col[1]>col[0] else .9; V=[];F=[]
    for sg in(1,-1):
        for i in range(17):
            for lay in(0,1):
                t=.10+i*.155+lay*.07; c=np.array([sg*math.sin(t)*.80,m.ear[1]-.05-math.cos(t)*.95,m.eye[2]+m.h*(.62-.05*lay+.12*(1-math.cos(t))*.5)+lay*.05]); q,nn=m.near(c[None],np.array([.12+.03*lay])); q,nn=q[0],nn[0]; f=np.array([-sg*math.cos(t),-math.sin(t),.45-.9*lay+m.r.normal(0,.15)]); f=tang(f[None],nn[None])[0]; s=np.cross(nn,f); L0=.27; w=.062; n=len(V); lift=nn*.05
                for a,bb,h in((0,0,0),(.35,1,.6),(.35,-1,.6),(.7,.75,1.1),(.7,-.75,1.1),(1,0,1.6),(.5,0,1.5)): V.append(q+f*L0*a+s*w*bb+lift*h)
                F+=[(n,n+1,n+6),(n,n+6,n+2),(n+1,n+3,n+6),(n+6,n+4,n+2),(n+3,n+5,n+6),(n+6,n+5,n+4)]
    me=bpy.data.meshes.new('l'); me.from_pydata([tuple(v) for v in V],[],F); me.polygons.foreach_set('use_smooth',[True]*len(F)); o=bpy.data.objects.new('l',me); bpy.context.collection.objects.link(o); me.materials.append(M)
def smock(m,col):
    """a small child's tunic, closed high under the chin"""
    b=m.chin; ny=m.ear[1]+.05; k=lambda p: p[2]<b[2]-.02 and math.hypot(p[0]/.42,(p[1]-ny)/.42)>1 and p[2]>m.top-6 or (p[2]<b[2]-.13 and p[2]>m.top-6)
    cloth('smock',m,k,.05,folds((1,.15,.1),8,.035,3),col)
WHITE=(.76,.72,.64); GOLD=(.62,.40,.09)
def drape(m,col,seed=2,edge=None):
    b=m.chin; ny=m.ear[1]+.12; lim=lambda x: b[2]-1.75+x*1.15; k=lambda p: p[2]<lim(p[0]) and math.hypot(p[0]/.86,(p[1]-ny)/.86)>1 and p[2]<b[2]-.4 and p[2]>m.top-6
    cloth('drape',m,k,.2,folds((.68,.1,-.72),6.2,.11,seed),col,sub=4,band=(lambda v:(v[:,2]-lim(v[:,0])+.24)/.025,edge) if edge else None)
def cloak(m,col):
    b=m.chin; ny=m.ear[1]+.12; k=lambda p: math.hypot(p[0]/.9,(p[1]-ny)/.9)>1 and p[2]<b[2]-.4 and p[2]>m.top-6 and not(p[1]<ny+.1 and p[0]<.55 and p[2]<b[2]-.45+(p[0]-.0)*.2 and p[0]>-1.25)
    cloth('cloak',m,k,.22,folds((.9,.1,.3),5.4,.13,5),col,sub=4); import bpy as B; B.ops.mesh.primitive_uv_sphere_add(radius=.17,location=(-1.05,m.ear[1]-.42,b[2]-.62)); o=B.context.object; o.scale=(1,.4,1); M,bb,L=mat('pin'); bb.inputs['Base Color'].default_value=(*GOLD,1); bb.inputs['Metallic'].default_value=1; bb.inputs['Roughness'].default_value=.3; o.data.materials.append(M)
def veil(m,col,seed=4):
    """the palla drawn up over the back of the head: a hood of cloth hung from the crown and falling on the shoulders"""
    U,V=120,46; zc=m.ear[2]+.15; R=.97; Rz=m.top+.17-zc; front=m.ear[1]-.42; pts=[]; r=np.random.default_rng(seed); p1,p2,p3=r.random(3)*6.28
    for i in range(U+1):
        t=i/U*2-1; f=max(0,abs(t)-.5)*2; sg=1 if t>0 else -1
        for j in range(V+1):
            v=j/V; s=math.sqrt(max(.0,1-(v*.985)**2.3)); y=front+v*1.75+.10*math.sin(t*math.pi)**2-.55*f**1.5*(1-v); w=.045*math.sin(v*21+.9*math.sin(t*3+p1)+p2)+.025*math.sin(v*43+t*2+p3); w*=.35+.65*min(1,v*6)+f*.5
            if abs(t)<.5: a=t*math.pi; x=(R*s+w)*math.sin(a); z=zc+(Rz*s+w)*math.cos(a)
            else: x=sg*(R*s+w+.95*f**1.8+.05*math.sin(f*5)); z=zc-f*2.35
            pts.append((x,y,z))
    me=bpy.data.meshes.new('veil'); n=V+1; me.from_pydata(pts,[],[(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(U) for j in range(V)]); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); o=bpy.data.objects.new('veil',me); bpy.context.collection.objects.link(o); q=o.modifiers.new('t','SOLIDIFY'); q.thickness=.045; q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=1
    M,b,L=mat('veil'); b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=.85; b.inputs['Sheen Weight'].default_value=.3; b.inputs['Specular IOR Level'].default_value=.15; me.materials.append(M); N=M.node_tree.nodes; w=N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=60; bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.15; bp.inputs['Distance'].default_value=.02; L.new(w.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
def jewel(m,stone,gold=GOLD,hoop=False,string=True):
    """earrings, and a string at the neck"""
    def stuff(n,c,metal,rough):
        M,b,L=mat(n); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough; return M
    G=stuff('gold',gold,1,.28); S_=stuff('stone',stone[0],0,stone[1]); ops=bpy.ops.mesh; ear=m.W[sorted(EARS)]
    def bead(c,r,M):
        ops.primitive_uv_sphere_add(radius=r,location=tuple(map(float,c)),segments=20,ring_count=12); o=bpy.context.object; o.data.materials.append(M); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    for s in(1,-1):
        e=ear[ear[:,0]*s>0]; lobe=e[np.argmin(e[:,2])]+np.array([s*.03,-.03,.03]); bead(lobe,.028,G)
        if hoop: ops.primitive_torus_add(location=tuple(map(float,lobe+[s*.01,0,-.12])),major_radius=.11,minor_radius=.017,rotation=(math.pi/2,0,s*.5)); o=bpy.context.object; o.data.materials.append(G); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
        else: bead(lobe+[0,0,-.075],.05,S_); bead(lobe+[0,0,-.175],.058,S_)
    if string:
        T=np.linspace(-1.75,1.75,34); c=np.array([[math.sin(t)*.62,m.ear[1]+.02-math.cos(t)*.62,m.chin[2]-.60-.13*math.cos(t)] for t in T]); q,_=m.near(c,np.full(34,.035))
        for i,x in enumerate(q): bead(x,.046 if not hoop or i%4==0 else .026,S_ if not hoop or i%4==0 else G)
JEWEL=dict(pearls=lambda m:jewel(m,((.82,.78,.70),.22)),gold=lambda m:jewel(m,((.03,.22,.12),.15),hoop=True),glass=lambda m:jewel(m,((.05,.16,.30),.2),string=False))
CLOTHES=dict(m=dict(tunic=lambda m:dress(m,tunic=(.55,.55,.55)),toga=lambda m:dress(m,toga=(WHITE,None),tunic=(.70,.64,.52)),praetexta=lambda m:dress(m,toga=(WHITE,PURPLE),tunic=(.70,.64,.52)),picta=lambda m:dress(m,toga=(PURPLE,GOLD),tunic=(.17,.018,.06)),cloak=lambda m:cloak(m,(.55,.55,.55))),
 f=dict(stola=lambda m:dress(m,tunic=(.55,.55,.55)),palla=lambda m:drape(m,(.55,.55,.55)),mantle=lambda m:veil(m,(.55,.55,.55))),b=dict(tunic=lambda m:dress(m,tunic=(.55,.55,.55)),praetexta=lambda m:dress(m,toga=(WHITE,PURPLE),tunic=(.70,.64,.52))),g=dict(stola=lambda m:dress(m,tunic=(.55,.55,.55))),i=dict(tunic=lambda m:smock(m,(.55,.55,.55))))
WHO=dict(m=('male',36),f=('female',30),b=('male',8),g=('female',8),i=('male',2))
def layer(out,kind,who,name):
    """one part alone on clear glass, with the shadow it throws on the skin beneath it"""
    sex,age=WHO[who]; m=scene(shape(sex,age),11,sex,age); before=set(bpy.data.objects)
    if kind=='hair': HAIR[who][name](m,GREY,0)
    elif kind=='beard': beard(m,GREY,0,**BEARD[name])
    elif kind=='clothes': CLOTHES[who][name](m)
    elif kind=='jewel': JEWEL[name](m)
    elif kind=='wreath': laurel(m,dict(laurel=(.045,.10,.025),gold=(.75,.48,.10))[name])
    new=[o for o in bpy.data.objects if o not in before and o.type not in('LIGHT','CAMERA')]
    for o in new: o.visible_camera=False
    shot(out+'.with.png')
    for o in new: o.hide_render=True
    shot(out+'.bare.png')
    for o in new: o.hide_render=False; o.visible_camera=True
    for o in [m.body,m.eyes,*m.fuzz]: o.is_holdout=True
    shot(out+'.part.png'); P_=lambda q:np.asarray(Image.open(out+q).convert('RGBA')).astype(float)/255
    a,b,c=P_('.with.png'),P_('.bare.png'),P_('.part.png'); lum=lambda x:x[...,:3].mean(2); sh=np.clip(1-(lum(a)+.02)/(lum(b)+.02),0,1)*b[...,3]; sh[sh<.03]=0
    al=c[...,3]+sh*(1-c[...,3]); rgb=c[...,:3]*c[...,3:]/np.maximum(al,1e-6)[...,None]; Image.fromarray((np.dstack([rgb,al])*255).round().astype(np.uint8)).save(out+'.png')
    for q in('.with.png','.bare.png','.part.png'): os.remove(out+q)
from PIL import Image
def jobs():
    for who,h in HAIR.items():
        for n in h: yield ('hair',who,n)
    for n in BEARD: yield ('beard','m',n)
    for who,h in CLOTHES.items():
        for n in h: yield ('clothes',who,n)
    for n in('laurel','gold'): yield ('wreath','m',n)
    for n in JEWEL: yield ('jewel','f',n)
    for sx in 'mfi':
        for l in range(LINES):
            for k in range(MEN if sx=='m' else WOMEN if sx=='f' else 1):
                for a in AGES[sx]: yield (sx,l,k,a)
if __name__=='__main__':
    out,part,parts,only=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4:]; os.makedirs(out,exist_ok=True)
    J=[j for j in jobs() if not only or '_'.join(map(str,j)) in only]
    for i,j in enumerate(J):
        n='_'.join(map(str,j)); f=os.path.join(out,n); done=f+('.blue.png' if j[0] in 'mfi' else '.png')
        if i%parts!=part or os.path.exists(done): continue
        t=time.time()
        try: (face if j[0] in 'mfi' else layer)(f,*j); print('done',n,round(time.time()-t,1),flush=True)
        except Exception:
            import traceback; print('FAILED',j,flush=True); traceback.print_exc()
