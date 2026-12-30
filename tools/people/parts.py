from people import *
KEYS=['M','F','Mh','Fh']+[g+str(k) for g in 'MF' for k in range(1,6)]
SLOT={n:i for i,n in enumerate('skin lip hair top trim shirt legs boots sole leather pack metal white iris black glove hat'.split())}
LAYER={'jacket':0,'hoodie':1,'vest':2,'overalls':3,'shirt':4,'misc':5,'hairA':6,'hairB':7,'hairC':8,'skin':9}
KIND={'skin':0,'cloth':1,'hair':2,'eye':3}
_y0=FIT['M'](BODY['M'],W0)[:,1]
for g in 'MF': # the skull and the hair stay the same on a heavier body
    k=smooth((_y0-1.46)/.08); VAR[g+'h']=BODY[g]+(HEAVY[g]-BODY[g])*(1-k*(1-FACEMASK))[:,None]
PARTS={}
def tris(q): # quads (or triangles written as quads) -> triangles
    q=np.asarray(q); a=q[:,[0,1,2]]; b=q[:,[0,2,3]]; b=b[(b[:,1]!=b[:,2])&(b[:,2]!=b[:,0])]; return np.concatenate([a,b])
def add(name,pos,uv,vmap,tri,slot,layer,kind,W,keys=('M','F','Mh','Fh'),shade=None,tag=None):
    """pos: {key:(n,3)}; vmap: vertex -> point; tri: into vertices"""
    tri=np.asarray(tri); used=np.unique(tri); r=np.full(len(vmap),-1); r[used]=np.arange(len(used)); tri=r[tri]; vmap=np.asarray(vmap)[used]; uv=np.asarray(uv,float)[used]
    slot=np.full(len(used),slot) if np.isscalar(slot) else np.asarray(slot)[used]; shade=np.full(len(used),1. if shade is None else shade) if shade is None or np.isscalar(shade) else np.asarray(shade)[used]
    up=np.unique(vmap); q=np.full(len(W),-1); q[up]=np.arange(len(up)); vmap=q[vmap]; W=W[up]; pos={k:pos[k][up] for k in keys}
    o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w=w/w.sum(1,keepdims=True); w=np.round(w*255).astype(int); w[:,0]+=255-w.sum(1); o[w==0]=0
    PARTS[name]=dict(pos=pos,uv=uv,vmap=vmap,tri=tri,slot=slot,shade=shade,layer=layer,kind=kind,bone=o,weight=w,tag=tag)
def join(q,t): # one vertex per (point, texture point)
    q=np.asarray(q).ravel(); t=np.asarray(t).ravel(); k,i=np.unique(q*100000+t,return_inverse=True); return k//100000,k%100000,i.reshape(-1,4)
def blend(P,W,s): # neighbours move alike, also across a seam that nobody sewed
    from scipy.spatial import cKDTree
    d,i=cKDTree(P).query(P,k=60,distance_upper_bound=s*2.6); k=np.exp(-(np.where(np.isinf(d),9,d)/s)**2/2); return (np.vstack([W,W[:1]*0])[i]*k[...,None]).sum(1)/k.sum(1,keepdims=True)
def fitted(c,keys,soft=0):
    W=c.weights(W0)
    if soft:
        P=FIT['M'](c.fit(VAR['M']),W); W=blend(P,W,soft); low=1-smooth((P[:,1]-.80)/.09) # every trouser leg follows its own leg
        for n in ('thigh','shin','foot','toe'):
            for S_,O_,sg in (('R','L',-1),('L','R',1)):
                m=(P[:,0]*sg<0)*low*W[:,B[n+S_]]; W[:,B[n+O_]]+=m; W[:,B[n+S_]]-=m
        m=low*(W[:,B['hips']]); own=np.where(P[:,0]<0,B['thighR'],B['thighL']); W[np.arange(len(P)),own]+=m; W[:,B['hips']]-=m
    return {k:FIT[k[0]](c.fit(VAR[k]),W) for k in keys},W
rect=lambda uv,x,y,w,h:np.stack([x+uv[:,0]*w,y+(1-uv[:,1])*h],1)
# ---------- skin
def skinuv(u,v): # from the texture of the model (v downwards) to ours
    U=np.full(len(u),np.nan); V=U.copy()
    k=(u>.63)&(v<.86); a=1-np.interp(v[k],[.18,.335,.698,.855],[0,.137,.863,1.]); U[k]=a; V[k]=(u[k]-.638)*2048/1024
    k=(u<=.78)&(v<.30)&(u<.77); U[k]=u[k]/.765*500/1024; V[k]=(752+(v[k]-.02)/.255*170)/1024
    k=(v>.79)&(u>.355)&(u<.766); U[k]=(504+(u[k]-.355)/.415*520)/1024; V[k]=(752+(v[k]-.795)/.2*251)/1024
    k=(u<.158)&(v>.355)&(v<.465); U[k]=u[k]/.155*155/1024; V[k]=(924+(v[k]-.36)/.1*100)/1024
    return np.stack([U,V],1)
SUIT={'jacket':'male_casualsuit05','hoodie':'male_casualsuit02','vest':'male_casualsuit06','overalls':'male_worksuit01','shirt':'male_casualsuit03'}
CL={w:clo(f'clothes/{n}/{n}') for w,n in SUIT.items()}; SHOE=clo('clothes/shoes01/shoes01')
BQ=np.array([q for q,g in zip(base()[2],base()[4]) if g=='body']); BT=np.array([q for q,g in zip(base()[3],base()[4]) if g=='body']); BUV=base()[1].copy(); BUV[:,1]=1-BUV[:,1]
def build():
    pos={k:FIT[k[0]](VAR[k],W0) for k in KEYS}; m=BUV[BT].mean(1); hand=W0[:,[i for i,(n,_) in enumerate(BONES) if n[:4]=='hand' or n[0]=='f' and n[1].isdigit()]].sum(1)
    ok=~((m[:,0]>.75)&(m[:,1]>.85)) & ~((m[:,1]>.855)&(m[:,0]<.355)) & ~((m[:,1]>.6)&(m[:,0]>.24)&(m[:,0]<.45)&(m[:,1]<.86)); ok|=(hand[BQ]>.3).all(1); ok&=~np.isnan(skinuv(*BUV[BT].reshape(-1,2).T)[:,0].reshape(-1,4)).any(1)
    vis={}
    for w,c in CL.items():
        d=c.delete|SHOE.delete; vis[w]=ok&~d[BQ].all(1); q,W=fitted(c,['M']); q=q['M']
        for S_ in 'RL': # how far down the arm does the sleeve go?
            a,e=FIT['M'].J['arm'+S_],FIT['M'].J['fore'+S_]; x=unit(e-a); arm=lambda W:W[:,B['arm'+S_]]+W[:,B['del'+S_]]+W[:,B['fore'+S_]]+W[:,B['tw'+S_]]; hem=((q-a)@x)[arm(W)>.6].max(); t=(pos['M']-a)@x; vis[w]&=~((t<hem-.03)&(arm(W0)>.35))[BQ].all(1); far=((t>hem-.04)&((arm(W0)+hand)>.6)&(np.sign(pos['M'][:,0])==(-1 if S_=='R' else 1)))[BQ].all(1); print(w,S_,'opened again',(far&ok&~vis[w]).sum(),'no picture',(far&~ok).sum()); vis[w]|=far&ok # the wrist shows inside a wide cuff
    common=np.logical_and.reduce(list(vis.values())); isH=(hand[BQ]>.5).all(1)&ok; print('hand faces without a picture',((hand[BQ]>.5).all(1)&~ok).sum(),[m[(hand[BQ]>.5).all(1)&~ok].min(0).round(3).tolist(),m[(hand[BQ]>.5).all(1)&~ok].max(0).round(3).tolist()] if ((hand[BQ]>.5).all(1)&~ok).any() else ''); y=pos['M'][BQ][:,:,1].mean(1); head=common&~isH&(y>1.44)
    def skin(name,f,keys,tag=None):
        q,t,i=join(BQ[f],BT[f]); add(name,pos,skinuv(*BUV[t].T),q,tris(i),0,LAYER['skin'],0,W0,keys,tag=tag)
    skin('head',head,KEYS); skin('hands',isH,['M','F','Mh','Fh'])
    for w in vis:
        f=vis[w]&~head&~isH
        if f.sum(): skin('skin_'+w,f,['M','F','Mh','Fh'],w)
    # eyes, lashes and brows move with the face
    c=clo('eyes/high-poly/high-poly'); p,W=fitted(c,KEYS); I=islands(c.ft,len(c.uv)); k=np.array([c.uv[c.ft[I==j]].reshape(-1,2)[:,1].max()>.2 for j in I]); q,t,i=join(c.f[k],c.ft[k]); add('eyes',p,rect(c.uv[t],.75,.75,.25,.25),q,tris(i),SLOT['iris'],LAYER['hairC'],3,W,KEYS)
    for n,(x,yy) in dict(eyelashes01=(.5,.75)).items():
        c=clo(f'eyelashes/{n}/{n}'); p,W=fitted(c,KEYS); k=p['M'][c.f][:,:,1].mean(1)>FIT['M'].J['eyeL'][1]-.002; q,t,i=join(c.f[k],c.ft[k]); add('lashes',p,rect(c.uv[t],x,yy,.25,.25),q,tris(i),SLOT['black'],LAYER['hairC'],2,W,KEYS)
    for j,n in enumerate(['001','002','009','010']):
        c=clo(f'eyebrows/eyebrow{n}/eyebrow{n}'); p,W=fitted(c,KEYS); q,t,i=join(c.f,c.ft); add('brow%d'%j,p,rect(c.uv[t],.5+.25*(j%2),.25*(j//2),.25,.25),q,tris(i),SLOT['hair'],LAYER['hairC'],2,W,KEYS)
    # clothes
    for w,c in CL.items():
        p,W=fitted(c,KEYS[:4],.016); I=islands(c.ft,len(c.uv)); ids=list(dict.fromkeys(I)); num=np.array([ids.index(i) for i in I])
        legs={'jacket':[19,20],'hoodie':[0,1],'vest':[4,5],'overalls':[],'shirt':[9,10]}[w]; shirt={'jacket':[15,16,17,18],'vest':[0,1,2,3],'overalls':[0]}.get(w,[]); trim={'jacket':[0,1,5,6,8,11,14]}.get(w,[])
        if w=='jacket': shirt=[k for k in range(len(ids)) if ISLAND_STRIPE[k]]; trim=[k for k in trim if k not in shirt]
        if w=='vest': legs=[k for k in range(len(ids)) if c.uv[c.ft[num==k].ravel()][:,1].mean()<.55 and (num==k).sum()>150]; shirt=[k for k in range(len(ids)) if k not in legs]
        s=np.full(len(c.f),SLOT['legs' if w=='overalls' and False else 'top']); s[np.isin(num,legs)]=SLOT['legs']; s[np.isin(num,shirt)]=SLOT['shirt']; s[np.isin(num,trim)]=SLOT['trim']
        if w=='overalls': k=[k for k in range(len(ids)) if (num==k).sum()<150 and k not in(2,3)]; s[np.isin(num,k)]=SLOT['metal']
        faces=np.ones(len(c.f),bool)
        if legs: # trousers under the hem of what is worn over them are never seen
            P=p['M']; isleg=np.isin(num,legs); top=np.unique(c.f[~isleg]); tk=top[(W[top][:,[B[n+x] for n in('arm','del','fore','tw','hand') for x in 'RL']].sum(1)<.3)]; bins=36; az=lambda q:((np.arctan2(q[:,0],q[:,2])/np.pi*.5+.5)*bins).astype(int)%bins
            hem=np.full(bins,9.); np.minimum.at(hem,az(P[tk]),P[tk][:,1]); hem=np.maximum.reduce([hem,np.roll(hem,1),np.roll(hem,-1)]); faces=~(isleg&(P[c.f][:,:,1]>(hem[az(P)]+.055)[c.f]).all(1))
        if w=='jacket': # pockets lie on the cloth, not in it
            pk=np.unique(c.f[np.isin(num,[4,5,7,8,10,11,13,14])]); base_=np.unique(c.f[np.isin(num,[2,3,9])]); from scipy.spatial import cKDTree
            T=tris(c.f[np.isin(num,[2,3,9])])
            for k_ in p:
                Q=p[k_]; N=np.zeros_like(Q); n_=np.cross(Q[T[:,1]]-Q[T[:,0]],Q[T[:,2]]-Q[T[:,0]]); [np.add.at(N,T[:,j],n_) for j in range(3)]; N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]; near=base_[cKDTree(Q[base_]).query(Q[pk])[1]]; Q[pk]+=N[near]*.0045
        c_f,c_ft,s=c.f[faces],c.ft[faces],s[faces]
        q,t,i=join(c_f,c_ft); vs=np.zeros(len(q),int); vs[i.ravel()]=np.repeat(s,4); add('suit_'+w,p,rect(c.uv[t],0,0,1,1),q,tris(i),vs,LAYER[w],1,W,KEYS[:4],tag=w)
    c=SHOE; p,W=fitted(c,KEYS[:4]); I=islands(c.ft,len(c.uv)); q,t,i=join(c.f,c.ft); u=c.uv[c.ft].mean(1); s=np.where((u[:,0]>.8)&(u[:,1]>.7),SLOT['shirt'],np.where(u[:,1]>.68,SLOT['sole'],SLOT['boots'])); vs=np.zeros(len(q),int); vs[i.ravel()]=np.repeat(s,4); add('shoes',p,rect(c.uv[t],0,0,.5,.5),q,tris(i),vs,LAYER['misc'],1,W,KEYS[:4])
    # hair
    for n,(l,x,yy) in dict(short02=('hairA',0,0),short01=('hairA',.5,0),short04=('hairA',0,.5),short03=('hairA',.5,.5),long01=('hairB',0,0),ponytail01=('hairB',.5,0),bob02=('hairB',0,.5),afro01=('hairB',.5,.5),braid01=('hairC',0,0)).items():
        c=clo(f'hair/{n}/{n}'); p,W=fitted(c,['M','F']); q,t,i=join(c.f,c.ft); add('hair_'+n,p,rect(np.clip(c.uv[t],0,1),x,yy,.5,.5),q,tris(i),SLOT['hair'],LAYER[l],2,W,['M','F'])
    return pos
from PIL import Image
_c=CL['jacket']; _I=islands(_c.ft,len(_c.uv)); _ids=list(dict.fromkeys(_I)); _im=np.asarray(Image.open(OLD+'clothes/male_casualsuit05/male_casualsuit05_diffuse.png').convert('RGB')).astype(float); ISLAND_STRIPE=[]
for _i in _ids:
    _u=_c.uv[_c.ft[_I==_i]].mean(1); _p=_im[np.clip(((1-_u[:,1])*_im.shape[0]).astype(int),0,_im.shape[0]-1),np.clip((_u[:,0]*_im.shape[1]).astype(int),0,_im.shape[1]-1)].mean(0); ISLAND_STRIPE.append(_p[0]>_p[1]*1.25)
if __name__=='__main__':
    build(); t=0
    for n,p in PARTS.items(): print(f"{n:16s} points {len(p['bone'])} vertices {len(p['uv'])} triangles {len(p['tri'])} slots {np.unique(p['slot'])}")
    print(ISLAND_STRIPE)
