# Bakes the people of Skyzando: real bodies, faces, clothes and hair, fitted to the game's skeleton
from mh import *
from isl import islands
smooth=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
# ---------- who they are
def mix(*ds):
    r={}
    for d in ds:
        for k,w in d.items(): r[k]=r.get(k,0)+w
    return r
both=lambda n,w:{f'{n.replace("@",s)}':w for s in 'lr'}
def person(g,race,old=0,muscle=0,heavy=0,**k):
    G={'M':'male','F':'female'}[g]; d={}
    for age,wa in (('young',1-old),('old',old)):
        if not wa: continue
        for r,w in race.items(): d[f'macrodetails/{r}-{G}-{age}']=wa*w
        a='macrodetails/universal-%s-%s-'%(G,age)
        if heavy>=0: base={'averagemuscle-averageweight':(1-muscle)*(1-heavy),'maxmuscle-averageweight':muscle*(1-heavy),'averagemuscle-maxweight':(1-muscle)*heavy,'maxmuscle-maxweight':muscle*heavy}
        else: base={'averagemuscle-averageweight':(1-muscle)*(1+heavy),'maxmuscle-averageweight':muscle*(1+heavy),'averagemuscle-minweight':-heavy}
        for n,w in base.items(): d[a+n]=d.get(a+n,0)+wa*w
    return d
CA,AF,AS={'caucasian':1},{'african':1},{'asian':1}
f_=lambda s:{(p.split('=')[0]):float(p.split('=')[1]) for p in s.split()}
def feat(s): # 'nose/nose-hump-incr=.4 eyes/@-eye-scale-incr=.3'
    r={}
    for k,w in f_(s).items():
        if '@' in k: r[k.replace('@','l')]=w; r[k.replace('@','r')]=w
        else: r[k]=w
    return r
FACES={'M':[
  mix(person('M',CA,muscle=.35),feat('chin/chin-width-incr=.2 chin/chin-prominent-incr=.25 mouth/mouth-scale-horiz-incr=.15 nose/nose-width2-decr=.2 cheek/@-cheek-bones-incr=.25 eyebrows/eyebrows-trans-down=.3')),
  mix(person('M',{'african':.82,'caucasian':.18},muscle=.35),feat('chin/chin-width-incr=.15 cheek/@-cheek-bones-incr=.3 head/head-oval=.3')),
  mix(person('M',AS,muscle=.35),feat('chin/chin-width-incr=.1 cheek/@-cheek-bones-incr=.2 head/head-oval=.25 nose/nose-width2-decr=.2')),
  mix(person('M',CA,old=.55,muscle=.35),feat('head/head-square=.35 nose/nose-hump-incr=.45 nose/nose-scale-horiz-incr=.25 chin/chin-cleft-incr=.4 eyebrows/eyebrows-trans-down=.5 cheek/@-cheek-volume-decr=.2 ears/@-ear-scale-incr=.3')),
  mix(person('M',{'african':.5,'caucasian':.5},muscle=.35),feat('head/head-rectangular=.35 mouth/mouth-lowerlip-volume-incr=.2 eyes/@-eye-scale-incr=.1 nose/nose-point-up=.2 cheek/@-cheek-bones-incr=.3')),
  mix(person('M',{'asian':.45,'caucasian':.55},muscle=.35),feat('head/head-invertedtriangular=.35 nose/nose-greek-incr=.4 nose/nose-scale-vert-incr=.2 cheek/@-cheek-volume-decr=.4 mouth/mouth-scale-horiz-decr=.15 chin/chin-height-incr=.2 ears/@-ear-wing-incr=.35'))],
 'F':[
  mix(person('F',CA),feat('head/head-oval=.3 eyes/@-eye-scale-incr=.12 cheek/@-cheek-bones-incr=.25 nose/nose-point-up=.2')),
  mix(person('F',{'african':.82,'caucasian':.18}),feat('head/head-oval=.35 cheek/@-cheek-bones-incr=.3 eyes/@-eye-scale-incr=.12')),
  mix(person('F',AS),feat('head/head-round=.2 cheek/@-cheek-bones-incr=.15 eyes/@-eye-scale-incr=.12')),
  mix(person('F',CA,old=.45),feat('head/head-square=.2 nose/nose-greek-incr=.3 cheek/@-cheek-volume-decr=.2 mouth/mouth-scale-horiz-incr=.2')),
  mix(person('F',{'african':.5,'caucasian':.5}),feat('head/head-diamond=.3 mouth/mouth-lowerlip-volume-incr=.25 mouth/mouth-upperlip-volume-incr=.2 eyes/@-eye-scale-incr=.15 nose/nose-width2-decr=.2')),
  mix(person('F',{'asian':.4,'caucasian':.6}),feat('head/head-triangular=.2 chin/chin-width-decr=.2 nose/nose-hump-incr=.2 nose/nose-scale-vert-incr=.15 mouth/mouth-scale-horiz-decr=.1 cheek/@-cheek-bones-incr=.3'))]}
SHAPE={'M':feat('torso/torso-vshape-incr=.25 neck/neck-scale-horiz-decr=.1'),'F':feat('breast/breast-point-decr=.8 breast/female-young-averagemuscle-averageweight-mincup-averagefirmness=.6')}
# ---------- the game's bones
BONES=[('hips',-1),('spine',0),('chest',1),('neck',2),('head',3),('armR',2),('foreR',5),('handR',6),('armL',2),('foreL',8),('handL',9),('thighR',0),('shinR',11),('footR',12),('thighL',0),('shinL',14),('footL',15),
  ('delR',2),('delL',2),('twR',6),('twL',9),('toeR',13),('toeL',16),('eyeR',4),('eyeL',4),('lids',4),('jaw',4),('smileR',4),('smileL',4),('brow',4)]
for s,h in (('R',7),('L',10)):
    for f in range(1,6):
        for k in range(1,4): BONES.append((f'f{f}{k}{s}', h if k==1 else len(BONES)-1))
B={n:i for i,(n,_) in enumerate(BONES)}; NB=len(BONES)
def boneweights():
    W=np.zeros((19158,NB)); w=rig()[1]
    def add(name,**to):
        a=np.array(w[name]); i=a[:,0].astype(int)
        for b,k in to.items(): np.add.at(W[:,B[b]],i,a[:,1]*k)
    for n in w:
        s=n[-1] if n[-2:] in('.L','.R') else ''; m=n[:-2] if s else n; o={'R':'R','L':'L','':''}[s]
        if m in('root','pelvis','spine05'): add(n,hips=1)
        elif m=='spine04': add(n,hips=.45,spine=.55)
        elif m=='spine03': add(n,spine=1)
        elif m=='spine02': add(n,spine=.45,chest=.55)
        elif m in('spine01','breast','clavicle'): add(n,chest=1)
        elif m=='shoulder01': add(n,chest=.55,**{'del'+o:.45})
        elif m=='upperarm01': add(n,**{'del'+o:1})
        elif m=='upperarm02': add(n,**{'arm'+o:1})
        elif m=='lowerarm01': add(n,**{'fore'+o:1})
        elif m=='lowerarm02': add(n,**{'tw'+o:1})
        elif m=='wrist' or m.startswith('metacarpal'): add(n,**{'hand'+o:1})
        elif m.startswith('finger'): add(n,**{f'f{m[6]}{m[8]}{o}':1})
        elif m.startswith('upperleg'): add(n,**{'thigh'+o:1})
        elif m.startswith('lowerleg'): add(n,**{'shin'+o:1})
        elif m=='foot': add(n,**{'foot'+o:1})
        elif m.startswith('toe'): add(n,**{'toe'+o:1})
        elif m=='neck01': add(n,chest=.45,neck=.55)
        elif m=='neck02': add(n,neck=1)
        elif m=='neck03': add(n,neck=.5,head=.5)
        elif m=='eye': add(n,**{'eye'+o:1})
        elif m=='orbicularis03': add(n,lids=1)
        elif m in('jaw','special04','oris02','oris01','oris06','oris07') or m.startswith('tongue'): add(n,**({'jaw':1} if m!='oris06' or s else {'head':1}))
        else: add(n,head=1)
    W/=np.maximum(W.sum(1,keepdims=True),1e-9)
    v=base()[0]
    def fake(t,bone,left=None,k=1):
        d=np.linalg.norm(target(t),axis=1); d=d/d.max()*k
        if left is not None: d=d*((v[:,0]>0) if left else (v[:,0]<0))
        h=W[:,B['head']]+W[:,B['jaw']]; d=np.minimum(d,h); r=1-d/np.maximum(h,1e-9); W[:,B['head']]*=r; W[:,B['jaw']]*=r; W[:,B[bone]]+=d
    e='expression/units/caucasian/'
    fake(e+'mouth-corner-puller','smileR',False,.95); fake(e+'mouth-corner-puller','smileL',True,.95)
    fake(e+'eyebrows-left-up','brow',None,.9); fake(e+'eyebrows-right-up','brow',None,.9)
    return W
# ---------- from MakeHuman's pose and size to ours
UP,FO,TH,SH=.28,.255,.43,.415
unit=lambda v:v/np.linalg.norm(v)
def frame(down,front): # a bone hangs along -y and bends towards +z
    y=-unit(down); z=unit(front-y*front.dot(y)); return np.stack([np.cross(y,z),y,z],1)
class Fit:
    def __init__(s,v):
        bf=np.unique(np.concatenate([q for q,g in zip(base()[2],base()[4]) if g=='body'])); y0=v[bf,1].min(); k=1.80/(v[bf,1].max()-y0); s.k0,s.y0=k,y0
        m=lambda n:(joint(v,n+'____head')-[0,y0,0])*k
        sh,hip=m('upperarm01.L'),m('upperleg01.L'); s.kt=(1.416-.93)/(sh[1]-hip[1]); s.yh=hip[1]; s.zh=hip[2]; s.zs=(sh[2]+.005/s.kt-hip[2])/(sh[1]-hip[1])
        s.J={}; s.R={}; P=s.pieces={}
        for S_,sg in (('R',-1),('L',1)):
            o='.'+S_; A,E,Wr=m('upperarm01'+o),m('lowerarm01'+o),m('wrist'+o); H,K,An=m('upperleg01'+o),m('lowerleg01'+o),m('foot'+o)
            a=s.torso(A[None])[0]; e=a+unit(E-A)*UP; w=e+unit(Wr-E)*FO; h=s.torso(H[None])[0]; kn=h+unit(K-H)*TH; an=kn+unit(An-K)*SH
            kn3=m('finger3-1'+o); kn2,kn5=m('finger2-1'+o),m('finger5-1'+o); hd=kn3-Wr; hz=kn2-kn5
            Ra=frame(E-A,np.array([0,0,1.])); Rf=frame(Wr-E,Ra[:,2]+unit(Wr-E)*0+np.array([0,.0,.0])); Rh=frame(hd,hz)
            ks=s.kt; hs=.93*ks
            s.lin(P,'arm'+S_,A,a,unit(E-A),UP/np.linalg.norm(E-A),ks); s.lin(P,'del'+S_,A,a,unit(E-A),UP/np.linalg.norm(E-A),ks); s.lin(P,'fore'+S_,E,e,unit(Wr-E),FO/np.linalg.norm(Wr-E),ks); s.lin(P,'tw'+S_,E,e,unit(Wr-E),FO/np.linalg.norm(Wr-E),ks); s.lin(P,'hand'+S_,Wr,w,unit(hd),hs,hs)
            s.lin(P,'thigh'+S_,H,h,unit(K-H),TH/np.linalg.norm(K-H),ks); s.lin(P,'shin'+S_,K,kn,unit(An-K),SH/np.linalg.norm(An-K),ks); s.lin(P,'foot'+S_,An,an,np.array([0,0,1.]),ks,ks)
            Rt=frame(K-H,np.array([0,0,1.])); Rs=frame(An-K,np.array([0,0,1.])); T1=m('toe2-1'+o); t=(T1-An); t[1]=0; Ro=np.stack([np.cross([0,1,0],unit(t)),[0,1,0],unit(t)],1)
            for n,p,r in (('arm',a,Ra),('del',a,Ra),('fore',e,Rf),('tw',e,Rf),('hand',w,Rh),('thigh',h,Rt),('shin',kn,Rs),('foot',an,Ro)): s.J[n+S_]=p; s.R[n+S_]=r
            tp=P['foot'+S_](T1[None])[0]; s.J['toe'+S_]=tp; s.R['toe'+S_]=Ro; s.pieces['toe'+S_]=P['foot'+S_]
            palm=Rh[:,0] # +x of the hand frame. right hand: towards the palm; left hand: away from it
            for f in range(1,6):
                js=[m(f'finger{f}-{k}'+o) for k in (1,2,3)]+[(joint(v,f'finger{f}-3{o}____tail')-[0,y0,0])*k]
                for q in (1,2,3):
                    n=f'f{f}{q}{S_}'; d=js[q]-js[q-1]; s.pieces[n]=P['hand'+S_]; s.J[n]=P['hand'+S_](js[q-1][None])[0]
                    y=-unit(d); ref=palm if f>1 else unit(palm*.35-sg*0-Rh[:,2]*0.0+(-Rh[:,2])*.9)*1.0
                    x=unit(ref-y*ref.dot(y)); s.R[n]=np.stack([x,y,np.cross(x,y)],1)
        for n,p in (('hips',(0,.95,0)),('spine',(0,1.07,0)),('chest',(0,1.23,0)),('neck',(0,1.49,-.012)),('head',(0,1.575,-.008))): s.J[n]=np.array(p); s.R[n]=np.eye(3)
        er,el=[s.torso(m('eye.'+q)[None])[0] for q in 'RL']; s.J.update(eyeR=er,eyeL=el,lids=(er+el)/2,jaw=s.torso(m('jaw')[None])[0],smileR=s.J['head'],smileL=s.J['head'],brow=s.J['head'])
        for n in ('eyeR','eyeL','lids','jaw','smileR','smileL','brow'): s.R[n]=np.eye(3)
    def torso(s,p):
        q=p.copy(); d=p[:,1]-s.yh; q[:,0]=p[:,0]*s.kt; q[:,1]=.93+d*s.kt; q[:,2]=(p[:,2]-s.zh-np.clip(d,0,.60)*s.zs)*s.kt
        q[:,1]-=.024*smooth((abs(q[:,0])-.055)/.12)*smooth((q[:,1]-1.20)/.18)*(1-smooth((q[:,1]-1.50)/.05)); return q # relaxed shoulders
    def lin(s,P,n,o,to,ax,ka,kc): P[n]=lambda p,o=o,to=to,ax=ax,ka=ka,kc=kc:(lambda d:to+d*kc+np.outer(d@ax,ax)*(ka-kc))(p-o)
    def __call__(s,v,W): # vertices of the MakeHuman world with weights -> ours
        p=(v-[0,s.y0,0])*s.k0; r=np.zeros_like(p); tw=np.zeros(len(p))
        for i,(n,_) in enumerate(BONES):
            w=W[:,i]; k=w>0
            if not k.any(): continue
            r[k]+=(s.pieces[n](p[k]) if n in s.pieces else s.torso(p[k]))*w[k,None]; tw+=w
        return r/np.maximum(tw[:,None],1e-9)
    def bones(s): return {n:dict(p=s.J[n],R=s.R[n]) for n,_ in BONES}
W0=boneweights()
BODY={g:body(mix(FACES[g][0],SHAPE[g])) for g in 'MF'}
HEAVY={g:body(mix(person(g,CA,muscle=.35 if g=='M' else 0,heavy=.55),{k:w for k,w in FACES[g][0].items() if not k.startswith('macro')},SHAPE[g])) for g in 'MF'}
FIT={g:Fit(BODY[g]) for g in 'MF'}
# the face may change, the skull under the hair and the collar may not
_uv=np.zeros((19158,2)); 
for q,t in zip(base()[2],base()[3]):
    for a,b in zip(q,t): _uv[a]=base()[1][b]
_y=FIT['M'](BODY['M'],W0)[:,1]; _d=np.hypot((_uv[:,0]-.885)/.175,((1-_uv[:,1])-.516)/.185)
FACEMASK=(1-smooth((_d-.72)/.38))*smooth((_y-1.485)/.06)*(_uv[:,0]>.63)
_eye=(W0[:,B['eyeR']]+W0[:,B['eyeL']])>.5
_g=np.zeros(19158,bool)
for q,g in zip(base()[2],base()[4]):
    if 'eye' in g: _g[q]=True
FACEMASK[_g|_eye]=1
# the inside of the lids and of the mouth lies elsewhere in the picture, but moves with the face around it
_P=BODY['M']; _in=(np.arange(19158)<13380)&(W0[:,B['head']]+W0[:,B['lids']]+W0[:,B['jaw']]>.5)&(_uv.any(1))
for _s in 'RL': FACEMASK=np.maximum(FACEMASK,_in*(1-smooth((np.linalg.norm(_P-_P[W0[:,B['eye'+_s]]>.5].mean(0),axis=1)-.20)/.14)))
_l=_in&(W0[:,B['jaw']]>.05)&(W0[:,B['jaw']]<.95); _c=_P[_l&(np.abs(_P[:,0])<.25)]; _c=np.array([0,np.median(_c[:,1]),_c[:,2].max()-.12])
FACEMASK=np.maximum(FACEMASK,_in*(1-smooth((np.linalg.norm((_P-_c)/np.array([.36,.26,.42]),axis=1)-.8)/.45)))
VAR={}
for g in 'MF':
    VAR[g]=BODY[g]; VAR[g+'h']=HEAVY[g]
    # another face comes from a body of another height: its head is laid over ours first (size, place and tilt)
    skull=(W0[:,B['head']]>.9)&(FACEMASK<.05)&(np.arange(19158)<13380)&(_uv[:,0]>.63)
    def over(v):
        a,b=v[skull],BODY[g][skull]; ca,cb=a.mean(0),b.mean(0); U,s,Vt=np.linalg.svd((a-ca).T@(b-cb)); D=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]); R=U@D@Vt; k=(s*np.diag(D)).sum()/((a-ca)**2).sum(); return (v-ca)@R*k+cb
    # and never swells through the hair at the temples
    _q=np.array([q[:4] for q in base()[2] if len(q)==4]); _q=_q[(_q<13380).all(1)]; _n=np.zeros((19158,3)); _c4=np.cross(BODY[g][_q[:,2]]-BODY[g][_q[:,0]],BODY[g][_q[:,3]]-BODY[g][_q[:,1]]); [np.add.at(_n,_q[:,j],_c4) for j in range(4)]; _n/=np.maximum(np.linalg.norm(_n,axis=1),1e-9)[:,None]
    _ey=BODY[g][W0[:,B['eyeR']]>.5].mean(0)[1]; _hair=smooth((BODY[g][:,1]-_ey+.12)/.22)*smooth((_d-.42)/.22)*(np.arange(19158)<13380)
    for k in range(1,6):
        dl=(over(body(mix(FACES[g][k],SHAPE[g])))-BODY[g])*FACEMASK[:,None]; ex=np.maximum((dl*_n).sum(1)-.004,0)*_hair; VAR[g+str(k)]=BODY[g]+dl-_n*ex[:,None]
