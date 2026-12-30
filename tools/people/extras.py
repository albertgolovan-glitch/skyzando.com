# what MakeHuman does not have: hats, hood, vest, beard, bun, backpack
from parts import *
import parts as PT
from scipy.spatial import cKDTree
class Surface: # rays against a mesh
    def __init__(s,P,T): s.a=P[T[:,0]]; s.e=P[T[:,1]]-s.a; s.f=P[T[:,2]]-s.a; s.P=P
    def far(s,O,D,default=np.nan): # distance to the outermost hit
        O=np.asarray(O,float); D=np.asarray(D,float); r=np.full(len(O),default,float)
        for i in range(0,len(O),64): # many rays at a time
            o,d=O[i:i+64,None],D[i:i+64,None]; p=np.cross(d,s.f[None]); q=(s.e[None]*p).sum(2); q=np.where(abs(q)<1e-12,1e-12,q); t=o-s.a[None]; u=(t*p).sum(2)/q; w=np.cross(t,s.e[None]); v=(w*d).sum(2)/q; h=(s.f[None]*w).sum(2)/q
            k=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(h>0); h=np.where(k,h,-1).max(1); r[i:i+64]=np.where(h>0,h,r[i:i+64])
        return r
def grid(n,m,wrap,ru=1,rv=1,rect_=(0,0,1,1)): # n rows of m columns: points, vertices (doubled where the picture repeats), triangles
    cols=m if wrap else m-1; pt=[];uv=[];ix={}
    def V(i,j,r,c):
        k=(i,j,r,c)
        if k not in ix: ix[k]=len(pt); pt.append(i*m+j%m); x0,y0,w,h=rect_; uv.append([x0+w*(.02+.96*(j/cols*ru-c)),y0+h*(.02+.96*(i/(n-1)*rv-r))])
        return ix[k]
    T=[]
    for i in range(n-1):
        for j in range(cols):
            c=min(int((j+.5)/cols*ru),ru-1); r=min(int((i+.5)/(n-1)*rv),rv-1); a,b,d,e=V(i,j,r,c),V(i,j+1,r,c),V(i+1,j+1,r,c),V(i+1,j,r,c); T+=[[a,b,d],[a,d,e]]
    return np.array(pt),np.array(uv),np.array(T)
KNIT,QUILT,CANVAS,LEATHER,PACK,STRAND=(.5,.5,.25,.25),(.75,.5,.25,.25),(.5,.25,.25,.25),(.75,.25,.25,.25),(0,.5,.5,.5),(0,.5,.5,.5)
def one(bone,n): W=np.zeros((n,NB)); W[:,B[bone]]=1; return W
class Mesh: # collects pieces that share a part
    def __init__(s): s.p={};s.uv=[];s.map=[];s.t=[];s.s=[];s.W=[];s.np=0;s.nv=0;s.sh=[]
    def put(s,pos,g,slot,W,shade=1):
        m,uv,T=g; n=len(next(iter(pos.values())))
        for k,v in pos.items(): s.p.setdefault(k,[]).append(v)
        s.map.append(m+s.np); s.uv.append(uv); s.t.append(T+s.nv); s.s.append(np.full(len(m),SLOT[slot]) if isinstance(slot,str) else slot); s.W.append(W); s.sh.append(np.full(len(m),shade) if np.isscalar(shade) else np.asarray(shade)[m]); s.np+=n; s.nv+=len(m)
    def save(s,name,layer='misc',kind=1,tag=None): 
        p={k:np.concatenate(v) for k,v in s.p.items()}; T=np.concatenate(s.t); m=np.concatenate(s.map); add(name,p,np.concatenate(s.uv),m,outward(p,m,T),np.concatenate(s.s),LAYER[layer],kind,np.concatenate(s.W),tuple(p),np.concatenate(s.sh),tag)
def outward(p,m,T): return T
def tube(path,r,m=8,flat=1,up=None): # rings along a path; r may be a list; flat squeezes across `up`
    path=np.asarray(path,float); n=len(path); r=np.broadcast_to(r,(n,)); t=np.gradient(path,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; out=[]
    for i in range(n):
        u=np.asarray(up[i] if up is not None else ([0,1,0] if abs(t[i][1])<.9 else [0,0,1]),float); u=unit(u-t[i]*u.dot(t[i])); s=np.cross(t[i],u); a=np.arange(m)/m*2*np.pi; out.append(path[i]+r[i]*(np.outer(np.cos(a),s)+np.outer(np.sin(a),u)*flat))
    return np.concatenate(out)
def flip(g): return g[0],g[1],g[2][:,::-1]
def signed(P,g): # make every triangle face away from the middle of the piece
    m,uv,T=g; q=P[m]; n=np.cross(q[T[:,1]]-q[T[:,0]],q[T[:,2]]-q[T[:,0]]); return flip(g) if (n*(q[T].mean(1)-P.mean(0))).sum()<0 else g
def extras(pos):
    HQ=(W0[BQ][:,:,[B[n] for n in('head','jaw','lids','brow','smileR','smileL','neck')]].sum(2)>.5).all(1); HT=tris(BQ[HQ])
    skull={g:Surface(pos[g],HT) for g in 'MF'}; C0={g:np.array([0,FIT[g].J['eyeL'][1]+.03,FIT[g].J['eyeL'][2]-.095]) for g in 'MF'}
    # ---- hats. The brim: a plane through the forehead that goes down to the nape
    EYE={g:FIT[g].J['eyeL'] for g in 'MF'}; brim={g:(np.array([0,EYE[g][1]+.052,EYE[g][2]]),unit(np.array([0,1,-.30]))) for g in 'MF'}
    up_=lambda g,P:(P-brim[g][0])@brim[g][1]
    def ray(g,D,k=0): r=skull[g].far(np.repeat(C0[g][None],len(D),0),D,.09); return r
    M=40
    def shell(g,rows,off): # rows: 0 at the brim .. 1 at the crown; off(t,a): how far from the skull
        P=[]; n=brim[g][1]; o=brim[g][0]-C0[g]; h=o@n
        for t in rows:
            a=np.arange(M)/M*2*np.pi; f=np.stack([np.sin(a),a*0,np.cos(a)],1); e=np.arcsin(np.clip(0,-1,1)); el=t*np.pi/2; f=f-np.outer(f@n,n); f/=np.linalg.norm(f,axis=1)[:,None]; D=f*np.cos(el)+n*np.sin(el)
            # start on the brim plane, not in the middle
            O=C0[g]+n*h*(1-t); r=skull[g].far(np.repeat(O[None],M,0),D,.09); q=nd_smooth(r); P.append(O+D*(q+off(t,a))[:,None])
        return np.concatenate(P)
    def nd_smooth(r): k=np.array([1,2,3,2,1])/9; return np.convolve(np.r_[r[-2:],r,r[:2]],k,'valid')
    def hat(name,build):
        m=Mesh(); build(m); m.save('hat_'+name)
    head1=lambda n:one('head',n); G='MF'
    def beanie(m):
        rows=np.r_[0,.02,.06,.12,.2,.32,.46,.6,.74,.86,.95,.995]; o=lambda t,a:.012+.012*np.sin(t*3)+.006*np.clip(-np.cos(a),0,1)*np.sin(t*np.pi)+.028*np.clip(t-.55,0,1)
        P={g:shell(g,rows,o) for g in G}; m.put(P,signed(P['M'],grid(len(rows),M,True,4,2,KNIT)),'hat',head1(len(P['M'])))
        n=9; t=np.linspace(0,1,n); prof=[(-.004+.0*x,.008) for x in [0]]+[(-.012,.012),(-.014,.019),(-.006,.024),(.012,.0255),(.030,.024),(.040,.020),(.041,.014),(.036,.010)] # the cuff
        def cuff(g):
            a=np.arange(M)/M*2*np.pi; nn=brim[g][1]; f=np.stack([np.sin(a),a*0,np.cos(a)],1); f-=np.outer(f@nn,nn); f/=np.linalg.norm(f,axis=1)[:,None]; out=[]
            for h,o in prof: O=brim[g][0]*[0,1,0]+np.array([0,0,C0[g][2]]); O=O+nn*((brim[g][0]-O)@nn+h+.004); r=nd_smooth(skull[g].far(np.repeat(O[None],M,0),f,.09)); out.append(O+f*(r+o)[:,None])
            return np.concatenate(out)
        P={g:cuff(g) for g in G}; m.put(P,signed(P['M'],grid(len(prof),M,True,5,1,KNIT)),'hat',head1(len(P['M'])),.93)
    def ringat(g,h,o,M=M,a=None):
        a=np.arange(M)/M*2*np.pi if a is None else a; nn=brim[g][1]; f=np.stack([np.sin(a),a*0,np.cos(a)],1); f-=np.outer(f@nn,nn); f/=np.linalg.norm(f,axis=1)[:,None]; O=brim[g][0]*[0,1,0]+np.array([0,0,C0[g][2]]); O=O+nn*((brim[g][0]-O)@nn+h); r=skull[g].far(np.repeat(O[None],len(a),0),f,.09); return O+f*((nd_smooth(r) if len(a)==M else r)+o)[:,None]
    def cap(m):
        rows=np.r_[0,.04,.12,.22,.34,.48,.62,.76,.88,.97]; o=lambda t,a:.0095+.010*np.sin(np.clip(t*2.2,0,np.pi/2))*np.clip(.6+.4*np.cos(a),0,1)+.008*np.clip(t-.5,0,1)
        P={g:shell(g,rows,o) for g in G}; m.put(P,signed(P['M'],grid(len(rows),M,True,3,1,CANVAS)),'hat',head1(len(P['M'])))
        P={g:np.concatenate([ringat(g,h,o) for h,o in((-.003,.005),(-.004,.0105),(.006,.0125),(.016,.0115))]) for g in G}; m.put(P,signed(P['M'],grid(4,M,True,3,1,CANVAS)),'hat',head1(len(P['M'])),.8)
        def bill(g,dy):
            a=np.linspace(-1.02,1.02,17); base_=ringat(g,.002,.008,17,a); out=[]
            for u in (0,.3,.6,.85,1.): L=.086*np.sqrt(np.clip(1-(abs(a)/1.06)**2.6,0,1)); q=base_.copy(); q[:,2]+=L*u; q[:,1]+=-.016*u*u-L*0-.0*u; q[:,1]-=(q[:,0]**2)*1.9*u; q[:,1]+=dy; out.append(q)
            return np.concatenate(out)
        t,b={g:bill(g,.0022) for g in G},{g:bill(g,-.0018) for g in G}; gr=grid(5,17,False,1,1,CANVAS); n=np.cross(t['M'][18]-t['M'][0],t['M'][17]-t['M'][0]); T0=gr[2][0]; q=t['M'][gr[0]]; nn=np.cross(q[T0[1]]-q[T0[0]],q[T0[2]]-q[T0[0]]); gu=gr if nn[1]>0 else flip(gr); m.put(t,gu,'hat',head1(85),.80); m.put(b,flip(gu),'hat',head1(85),.42)
    def helmet(m):
        rows=np.r_[0,.0,.05,.14,.25,.38,.52,.66,.80,.92,.99]; 
        def o(t,a): return .021+.006*np.sin(t*2.4)
        P={g:shell(g,rows,o) for g in G}
        for g in G: # smooth like a bowl; the rim turns out a little
            q=P[g].reshape(len(rows),M,3); q[0]=ringat(g,-.004,.010); 
        m.put(P,signed(P['M'],grid(len(rows),M,True,1,1,LEATHER)),'hat',head1(len(P['M'])))
        P={g:np.concatenate([ringat(g,h,o) for h,o in((-.006,.017),(-.007,.026),(-.001,.029),(.004,.026),(.005,.02))]) for g in G}; m.put(P,signed(P['M'],grid(5,M,True,2,1,LEATHER)),'leather',head1(len(P['M'])))
        for s in (-1,1):
            def strap(g): # past the ear and under the chin
                e=EYE[g]; pts=np.array([[s*.078,e[1]+.045,e[2]-.085],[s*.074,e[1]-.01,e[2]-.070],[s*.066,e[1]-.055,e[2]-.052],[s*.045,e[1]-.095,e[2]-.035],[s*.018,e[1]-.112,e[2]-.022],[0,e[1]-.115,e[2]-.018]]); q=[]
                for p in pts: O=np.array([0,p[1]+(.03 if p[1]<e[1]-.09 else 0),C0[g][2]+.01]); d=unit(p-O); q.append(O+d*(skull[g].far(O[None],d[None],.07)[0]+.004))
                return tube(q,.0075,6,.3,[unit(x-C0[g]) for x in q])
            P={g:strap(g) for g in G}; m.put(P,signed(P['M'],grid(6,6,True,1,1,LEATHER)),'leather',head1(36))
    def band(m):
        P={g:np.concatenate([ringat(g,h,o) for h,o in((-.013,.002),(-.014,.006),(-.004,.0085),(.012,.0085),(.021,.006),(.020,.002))]) for g in G}; m.put(P,signed(P['M'],grid(6,M,True,4,1,CANVAS)),'hat',head1(len(P['M'])))
        for x,L in ((-.012,.10),(.014,.075)): # the knot at the back
            def tail(g): p=ringat(g,.004,.010,1,np.array([np.pi]))[0]; return tube([p+[0,0,.004],p+[x*.7,-.008,-.012],p+[x*1.5,-L*.45,-.018],p+[x*1.8,-L,-.012]],[.007,.010,.011,.010],6,.28,[[0,0,1]]*4)
            P={g:tail(g) for g in G}; m.put(P,signed(P['M'],grid(4,6,True,1,1,CANVAS)),'hat',head1(24),.9)
    for n,f in (('beanie',beanie),('cap',cap),('helmet',helmet),('band',band)): hat(n,f)
    # ---- the hair gives way to a hat or a band
    for n,p in list(PARTS.items()):
        if not n.startswith('hair_'): continue
        for g in G:
            P=p['pos'][g]; s=up_(g,P); D=P-C0[g]; r=np.linalg.norm(D,axis=1); r0=skull[g].far(np.repeat(C0[g][None],len(P),0),D/r[:,None],.09); near=P[:,1]>EYE[g][1]-.10
            for k,lim in (('hat',.0045+np.clip(-s-.004,0,1)**1.0*.55),('band',.004+np.clip(abs(s-.004)-.016,0,1)*.7)):
                q=np.where((r>r0+lim)&near,r0+lim,r); p['pos'][g+k]=C0[g]+D/r[:,None]*q[:,None]
    PT.BRIM={g:[*np.round(brim[g][0],5).tolist(),*np.round(brim[g][1],5).tolist()] for g in G}
    HL=lambda a:np.interp(abs(a),[0,.55,1.0,1.25,1.42,1.62,1.95,2.2,2.6,np.pi],[.066,.062,.040,.005,-.012,.034,.030,-.030,-.078,-.086])
    m=Mesh(); cols=48; rows=[0,.0,.03,.08,.16,.26,.37,.48,.59,.70,.80,.89,.96,.995]; rg=np.random.default_rng(7); NZ=nd.gaussian_filter(rg.standard_normal((len(rows),cols)),(.35,.35),mode=('nearest','wrap')); NZ/=NZ.std(); NZ[-3:]=0; NZ[-4]*=.5
    for lay,(k0,k1) in enumerate(((.014,.0022),(.022,.0040),(.029,.0052),(.035,.0060))):
        def fro(g):
            out=[]; a=(np.arange(cols)/cols*2-1)*np.pi
            for i,t in enumerate(rows):
                h=HL(a); el=t*np.pi/2; f=np.stack([np.sin(a),a*0,np.cos(a)],1); D=f*np.cos(el)+np.array([0,1,0])*np.sin(el); O=np.stack([a*0,EYE[g][1]+h*(1-t)+.03*t,a*0+C0[g][2]+.01],1); r=nd_smooth(skull[g].far(O,D,.09)); th=0 if i==0 else k0*np.clip(.30+t*3.2+.25*np.clip(-np.cos(a),0,1),0,1)*(1-.10*np.cos(a)*(1-t)); out.append(O+D*(r+th+k1*NZ[i]*(i>1))[:,None])
            return np.concatenate(out)
        P={g:fro(g) for g in G}
        for g in G: P[g+'hat']=C0[g]+(P[g]-C0[g])*.86; P[g+'band']=P[g]
        m.put(P,signed(P['M'],grid(len(rows),cols,True,3,1,(.5,.755,.5,.24)) if lay==0 else grid(len(rows),cols,True,3+lay%2,3,(.5,.505,.5,.24))),'hair',head1(len(P['M'])),[.66,.84,1.04,1.22][lay])
    m.save('hair_afro01','hairB',2)
    # ---- a bun: the ponytail's cap with a ball
    p=PARTS['hair_ponytail01']; n=len(p['bone']); par=np.arange(n)
    def root(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for t in p['vmap'][p['tri']]:
        a,b,c=map(root,t); par[b]=a; par[root(c)]=a
    comp=np.array([root(i) for i in range(n)]); P=p['pos']['M']; keep=np.zeros(n,bool); lows=[]
    for c in np.unique(comp):
        q=P[comp==c]; tail=q[:,1].min()<EYE['M'][1]-.11 and q[:,2].min()<C0['M'][2]-.08
        if not tail: keep[comp==c]=True
        else: lows.append(q[q[:,1].argmax()])
    k=keep[p['vmap'][p['tri']]].all(1); W=np.zeros((n,NB)); np.put_along_axis(W,p['bone'],p['weight']/255,1); add('hair_bun',p['pos'],p['uv'],p['vmap'],p['tri'][k],p['slot'],p['layer'],2,W,tuple(p['pos'])); print('bun: tail tops',np.round(lows,3)[:4],'kept',k.sum(),'of',len(k))
    m=Mesh(); a,b=11,18
    def ball(g):
        c=np.array([0,EYE[g][1]+.035,0]); d=unit(np.array([0,.10,-1])); R=skull[g].far(np.array([[0,c[1],C0[g][2]]]),d[None],.1)[0]; c=np.array([0,c[1],C0[g][2]])+d*(R+.026); out=[]
        for i in range(a):
            t=i/(a-1)*np.pi
            for j in range(b): f=j/b*2*np.pi; r=1+.05*np.sin(f*3+t*4)+.03*np.sin(t*9+f); q=np.array([np.sin(t)*np.cos(f)*.040,np.sin(t)*np.sin(f)*.040,-np.cos(t)*.030])*r; out.append(c+q)
        return np.array(out)
    P={g:ball(g) for g in G}
    for g in G: P[g+'hat']=P[g]; P[g+'band']=P[g]
    m.put(P,signed(P['M'],grid(a,b,True,2,1,(.02,.86,.46,.12))),'hair',head1(a*b)); m.save('bunball','hairC',2)
    # ---- beard: the skin of the jaw once more, a little further out
    F=np.isin(np.arange(len(BQ)),np.where(HQ)[0]); u=BUV[BT].mean(1); e=EYE['M']; c=pos['M'][BQ].mean(1); J=FIT['M'].J['jaw']; Pm=pos['M']
    mouth=np.array([0,e[1]-.075,e[2]+.022]) # refined below by the lips themselves
    lips=pos['M'][(W0[:,B['jaw']]>.05)&(W0[:,B['jaw']]<.95)&(np.arange(19158)<13380)]; 
    for lay,off in ((0,.0018),(1,.0048),(2,.0078)):
        x,y,z=Pm[:,0],Pm[:,1]-e[1],Pm[:,2]-e[2]; my=MOUTH_Y-e[1]
        d1=smooth((my+.020-y-.42*np.clip(-z-.02,0,1)*-1.0*0-np.clip(abs(x)-.024,0,1)*-.95)/.014) # cheeks: the edge rises towards the ears
        d1=smooth(((my+.004+np.clip(abs(x)-.022,0,1)*1.05)-y)/.014)
        side_=smooth((z+.080+np.clip(my+.02-y,0,1)*.45)/.022) # not on the ear
        under=smooth((y-(my-.075)-np.clip(-z-.03,0,1)*.35)/.02) # not down the throat
        lip=np.hypot(x/.027,(y-my)/.0125); clear=smooth((lip-.95)/.35)
        mus=smooth((y-(my+.0055))/.005)*smooth(((my+.0245-np.clip(abs(x)-.012,0,1)*.28)-y)/.007)*smooth((.036-abs(x))/.009)*1.0
        mus=np.maximum(mus,smooth((abs(x)-.0235)/.005)*smooth((.041-abs(x))/.009)*smooth((y-(my-.026))/.008)*smooth((my+.019-y)/.009)); den=np.maximum(d1*side_*under*clear,mus)*(1-.20*lay)
        f=(den[BQ].max(1)>.02)&F&(pos['M'][BQ][:,:,2].mean(1)>e[2]-.115); q,t,i=join(BQ[f],BQ[f]*0); keys=[k_ for k_ in KEYS if k_[0]=='M']; ps={}
        T=tris(i); 
        for k_ in keys:
            Q=pos[k_]; N=np.zeros_like(Q); tt=q[T]; n_=np.cross(Q[tt[:,1]]-Q[tt[:,0]],Q[tt[:,2]]-Q[tt[:,0]]); [np.add.at(N,tt[:,j],n_) for j in range(3)]; N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]; ps[k_]=Q+N*(off*(.35+.65*den))[:,None]+np.array([0,-1,0])*(off*.5*den)[:,None]
        a_=np.arctan2(x,z+.10); add('beard%d'%lay,ps,np.stack([.02+.46*np.clip(a_[q]/np.pi*.5+.5,0,1),.505+.46*den[q]*.62],1),q,T,SLOT['hair'],LAYER['hairC'],2,W0,tuple(keys),.92+.05*lay)
    # ---- trunk of every kind of clothes, for whatever is worn over them
    def suit(w,k): p=PARTS['suit_'+w]; return p['pos'][k],p['vmap'][p['tri']],p
    dense=lambda p:(lambda W:(np.put_along_axis(W,p['bone'],p['weight']/255,1),W)[1])(np.zeros((len(p['bone']),NB)))
    K4=KEYS[:4]
    # quilted vest: front and back of the shirt, further out
    P,T,p=suit('vest','M'); c=CL['vest']; I=islands(c.ft,len(c.uv)); ids=list(dict.fromkeys(I)); W=dense(p); armw=sum(W[:,B[n+s]] for n in('arm','del','fore') for s in 'RL')
    trunk=P[:,1]>1.0; leg=np.zeros(len(P),bool); leg[p['vmap'][p['slot']==SLOT['legs']]]=True; tr=T[(trunk&~leg)[T].all(1)]; 
    # only the outside of the shirt
    sleeves=np.zeros(len(P),bool); from collections import Counter,defaultdict
    ids_t=Counter(); par=np.arange(len(P))
    def root2(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for t in T:
        a,b,c_=map(root2,t); par[b]=a; par[root2(c_)]=a
    comp=np.array([root2(i) for i in range(len(P))]); big=[c_ for c_ in np.unique(comp) if abs(P[comp==c_][:,0].mean())<.02 and not leg[comp==c_].any()]; tr=tr[np.isin(comp[tr[:,0]],big)]
    # cut the sleeves off along a clean line
    fcut=blend(P,armw[:,None],.02)[:,0]-.50; cut=[]; cid={}; out_=[]
    def X(a,b):
        k=(min(a,b),max(a,b))
        if k not in cid: a,b=k; cid[k]=len(P)+len(cut); cut.append((a,b,fcut[a]/(fcut[a]-fcut[b])))
        return cid[k]
    for t in tr:
        poly=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3]
            if fcut[a]<=0: poly.append(a)
            if (fcut[a]<=0)!=(fcut[b]<=0): poly.append(X(a,b))
        out_+=[[poly[0],poly[i],poly[i+1]] for i in range(1,len(poly)-1)]
    tr=np.array(out_); ca,cb,ct=np.array([c[0] for c in cut]),np.array([c[1] for c in cut]),np.array([c[2] for c in cut])[:,None]; more=lambda Q:np.concatenate([Q,Q[ca]*(1-ct)+Q[cb]*ct]); P=more(P); W=more(W)
    used=np.unique(tr); E=Counter(tuple(sorted((t[i],t[(i+1)%3]))) for t in tr for i in range(3)); edge=np.unique([k for k,n in E.items() if n==1]); d=cKDTree(P[edge]).query(P)[0]
    m=Mesh(); ps={}; pin={}
    for k in K4:
        Q=more(suit('vest',k)[0]); N=np.zeros_like(Q); n_=np.cross(Q[tr[:,1]]-Q[tr[:,0]],Q[tr[:,2]]-Q[tr[:,0]]); [np.add.at(N,tr[:,j],n_) for j in range(3)]; N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
        th=np.minimum(.010+.012*smooth(d/.05),.022); puff=.005*abs(np.sin((P[:,1]-1.0)*np.pi/.062))*smooth(d/.03); ps[k]=(Q+N*(th+puff)[:,None])[used]; pin[k]=(Q-N*.004)[used]
    re=np.full(len(P),-1); re[used]=np.arange(len(used)); a_=np.arctan2(P[used][:,0],P[used][:,2]); h=(P[used][:,1]-1.0)/.062
    T2=re[tr]; vm=[];uv=[];TT=[];ix={}
    for t in T2: # the picture repeats every four tubes
        r=int(h[t].mean()//4); s_=int((a_[t].mean()+np.pi)/(np.pi/2)); o=[]
        for i in t:
            k=(i,r,s_)
            if k not in ix: ix[k]=len(vm); vm.append(i); uv.append([QUILT[0]+.25*np.clip((a_[i]+np.pi)/(np.pi/2)-s_,.02,.98),QUILT[1]+.25*np.clip(h[i]/4-r,.01,.99)])
            o.append(ix[k])
        TT.append(o)
    m.put(ps,(np.array(vm),np.array(uv),np.array(TT)),'top',W[used]); g_=(np.arange(len(used)),np.tile([[.6,.3]],(len(used),1)),None)
    # the rims
    rim=[(t[i],t[(i+1)%3]) for t in tr for i in range(3) if E[tuple(sorted((t[i],t[(i+1)%3])))]==1]; ro={k:np.concatenate([ps[k],pin[k]]) for k in K4}; n=len(used); rt=np.array([x for a,b in rim for x in ([re[b],re[a],re[a]+n],[re[b],re[a]+n,re[b]+n])]); m.put(ro,(np.arange(2*n),np.tile([[.62,.36]],(2*n,1)),rt),'trim',np.concatenate([W[used]]*2),.9)
    # zip and collar
    def front(k): S_=Surface(ps[k],T2); ys=np.linspace(1.43,1.02,14); O=np.stack([ys*0,ys,ys*0],1); r=S_.far(O,np.tile([[0,0,1.]],(14,1)),np.nan); ok=~np.isnan(r); r=np.interp(ys[::-1],ys[ok][::-1],r[ok][::-1])[::-1]; return np.stack([ys*0,np.minimum(ys,ys[ok].max()),r+.001],1)
    zp={k:tube(front(k),.007,6,.5,[[0,0,1]]*14) for k in K4}; near=lambda P_:W[cKDTree(P).query(P_)[1]]; m.put(zp,signed(zp['M'],grid(14,6,True,1,1,CANVAS)),'trim',near(zp['M']))
    def collar(k,w='vest',hs=((.0,.016),(.02,.017),(.045,.014),(.052,.009),(.045,.004),(.0,.004))):
        S_=Surface(pos[k],tris(BQ)); out=[]; M_=28; a=np.arange(M_)/M_*2*np.pi
        for h_,o in hs:
            y=1.486+h_-.030*np.clip(np.cos(a),0,1)**1.5*1.0+.012*np.clip(-np.cos(a),0,1); O=np.stack([a*0,y,a*0-.018+(h_*.25)],1); D=np.stack([np.sin(a),a*0,np.cos(a)],1); r=np.minimum(nd_smooth(S_.far(O,D,.06)),.105); out.append(O+D*(r+o+.006)[:,None])
        return np.concatenate(out)
    P_={k:collar(k) for k in K4}; body_near=lambda Q:(lambda w:w/w.sum(1,keepdims=True))(W0[:13380][cKDTree(pos['M'][:13380]).query(Q)[1]]); m.put(P_,signed(P_['M'],grid(6,28,True,3,1,CANVAS)),'top',blend(P_['M'],body_near(P_['M']),.02)); m.save('vest',tag='vest')
    # ---- a hood lying on the back, strings and a pocket
    SKIN={k:Surface(pos[k],tris(BQ)) for k in K4}; m=Mesh(); H=[]; n=25; mm=12
    def hood(k):
        S_=Surface(np.concatenate([suit('hoodie',k)[0]]),suit('hoodie',k)[1]); out=[]
        for i in range(n):
            a=(i/(n-1)-.5)*2*2.75; back=(1+np.cos(a))/2 if False else np.clip(np.cos(a*.5),0,1); D=np.array([np.sin(a),0,-np.cos(a)]); # a=0 behind the neck
            r=lerp_(.030,.058,back**1.2); yb=lerp_(1.412,1.470,back**.8); R=lerp_(.062,.092,back**.7)*(1 if k[0]=='M' else .93); hh=lerp_(.017,.050,back**1.3); ww=lerp_(.015,.036,back); yb=1.432+.062*np.clip(back,0,1)**.55; O_=np.array([0,yb,-.018]); r_=S_.far(O_[None],D[None],.0)[0]; b_=SKIN[k].far(O_[None],D[None],.06)[0]; r_=min(max(r_,b_),b_+.045); c_=O_+D*(r_+ww*.62)
            f=np.arange(mm)/mm*2*np.pi
            for q in f: w_=1+.10*np.sin(q*3+a*2.3)*back; out.append(c_+D*np.cos(q)*ww*w_+np.array([0,1,0])*(np.sin(q)*hh*w_)-np.array([0,1,0])*(.030*back*max(0,np.cos(q))))
        return np.array(out)
    def rest(P_,k,w,gap=.003): # nothing sinks into the clothes underneath
        S_=Surface(*suit(w,k)[:2]); O=np.stack([P_[:,0]*0,np.minimum(P_[:,1],1.36),P_[:,0]*0-.01],1); D=P_-O; l=np.linalg.norm(D,axis=1); D/=l[:,None]; r=S_.far(O,D,0.); r=np.where(np.isnan(r),0,r); return O+D*np.maximum(l,r+gap)[:,None]
    P_={k:hood(k) for k in K4}; sw=dense(suit('hoodie','M')[2]); SP=suit('hoodie','M')[0]; nh=lambda Q,s=.02:blend(Q,sw[cKDTree(SP).query(Q)[1]],s); m.put(P_,signed(P_['M'],grid(n,mm,True,1,4,CANVAS)),'top',nh(P_['M'],.03)*.25+one('chest',len(P_['M']))*.75)
    def cord(k,s):
        S_=Surface(*suit('hoodie',k)[:2]); ys=np.linspace(1.425,1.27 if s<0 else 1.29,8); x=s*(.030+.004*np.sin(np.arange(8))); O=np.stack([x,ys,ys*0],1); r=S_.far(O,np.tile([[0,0,1.]],(8,1)),.09); O[:,2]=r+.004; return tube(O,[.0032]*7+[.0045],5)
    for s in (-1,1): P_={k:cord(k,s) for k in K4}; m.put(P_,signed(P_['M'],grid(8,5,True,1,1,CANVAS)),'trim',nh(P_['M']))
    def patch(k,w,x0,x1,y0,y1,nx,ny,out_,shape=lambda u,v:1,sag=0): # a flat pocket lying on the clothes
        S_=Surface(*suit(w,k)[:2]); P2=[]
        for j in range(ny):
            for i in range(nx):
                u,v=i/(nx-1),j/(ny-1); q=shape(u,v); x=(x0+x1)/2+(u-.5)*(x1-x0)*q; y=y1+(y0-y1)*v; r=S_.far(np.array([[x,y,-.02]]),np.array([[0,0,1.]]),.09)[0]; e_=min(u,1-u)*(nx-1)>=1 and min(v,1-v)*(ny-1)>=1; P2.append([x,y,r-.02+(out_ if e_ else -.002)])
        return np.array(P2)
    P_={k:patch(k,'hoodie',-.125,.125,1.02,1.155,13,8,.007,lambda u,v:.62+.38*smooth(v*2.2)) for k in K4}; g_=grid(8,13,False,1,1,CANVAS); q=P_['M'][g_[0]]; z=np.cross(q[g_[2][:,1]]-q[g_[2][:,0]],q[g_[2][:,2]]-q[g_[2][:,0]])[:,2].sum(); m.put(P_,g_ if z>0 else flip(g_),'top',nh(P_['M'],.03),.94); m.save('hood',tag='hoodie')
    # ---- backpack
    wears=list(CL)
    def back(k,y,x=0): return min(-Surface(*suit(w,k)[:2]).far(np.array([[x,y,0]]),np.array([[0,0,-1.]]),.12)[0] for w in wears)-(.012)
    def boxy(k,x,y0,y1,hw,d,z0,prof,rows=9,cols=20,e=3.4): # an upright soft box
        out=[]
        for i in range(rows):
            v=.5-.5*np.cos(i/(rows-1)*np.pi); f=prof(v) if 0<i<rows-1 else .001; y=y0+(y1-y0)*v; a=np.arange(cols)/cols*2*np.pi; c_,s_=np.cos(a),np.sin(a); r=(abs(c_)**e+abs(s_)**e)**(-1/e); out.append(np.stack([x+c_*r*hw*f,np.full(cols,y)+.006*np.sin(a*2)*(v>.9),z0-d/2-s_*r*d/2*f],1))
        return np.concatenate(out)
    soft=lambda v:(1-abs(2*v-1)**6)**.40*(1.0-.05*v)
    m=Mesh(); Z={k:max(-.150,back(k,1.30)) if False else back(k,1.30) for k in K4}; LO,HI=1.045,1.400
    chest=lambda n:one('chest',n)
    def boxuv(rows,cols,rect_): # the back panel of the picture on the side that is seen
        g_=grid(rows,cols,True,1,1,rect_); return g_
    P_={k:boxy(k,0,LO,HI,.150,.150,Z[k],soft,15,24) for k in K4}; g_=signed(P_['M'],grid(15,24,True,1,1,(0,0,1,1))); q=P_['M'][g_[0]]; g_=(g_[0],np.stack([np.clip(.25+q[:,0]*1.45,.01,.49),np.clip(.5+(HI-q[:,1])/(HI-LO)*.5,.505,.995)],1),g_[2]); m.put(P_,g_,'pack',chest(len(P_['M'])))
    P_={k:boxy(k,0,1.345,1.440,.156,.166,Z[k]+.004,lambda v:min(1,(1-abs(2*v-1)**4)**.30+.0),11,24) for k in K4}; m.put(P_,signed(P_['M'],grid(11,24,True,2,1,CANVAS)),'pack',chest(len(P_['M'])),.86) # lid
    P_={k:boxy(k,0,1.075,1.225,.100,.060,Z[k]-.140,soft,11,18) for k in K4}; m.put(P_,signed(P_['M'],grid(11,18,True,1,1,CANVAS)),'pack',chest(len(P_['M'])),.93) # pocket
    for s in (-1,1): P_={k:boxy(k,s*.158,1.065,1.215,.032,.095,Z[k]-.025,soft,11,14) for k in K4}; m.put(P_,signed(P_['M'],grid(11,14,True,1,1,CANVAS)),'pack',chest(len(P_['M'])),.88)
    def roll(k,x0,x1,r,y,dz): # the bedroll below the lid
        n_=12; q=[]; 
        for i in range(n_): u=i/(n_-1); q.append([x0+(x1-x0)*u,y,Z[k]-.078+dz])
        rr=np.full(n_,r); rr[0]=rr[-1]=r*.25; q=np.array(q); q[0,0]=q[1,0]; q[-1,0]=q[-2,0]; q[0,0]-=.001; q[-1,0]+=.001; rr=rr*(1+.03*np.sin(np.arange(n_)*2.1)); return tube(q,rr,16)
    P_={k:roll(k,-.185,.185,.060,.988,.005) for k in K4}; m.put(P_,signed(P_['M'],grid(12,16,True,2,2,CANVAS)),'hat',chest(len(P_['M'])),1.05)
    for s in (-.095,.095):
        for r,y,dz,n_ in ((.0635,.988,.005,14),): # straps around the roll
            def loop(k): a=np.linspace(0,2*np.pi,n_); return tube(np.stack([a*0+s,y+np.cos(a)*r,Z[k]-.078+dz+np.sin(a)*r],1),.011,6,.25,np.stack([a*0,np.cos(a),np.sin(a)],1))
            P_={k:loop(k) for k in K4}; m.put(P_,signed(P_['M'],grid(n_,6,True,1,1,LEATHER)),'leather',chest(len(P_['M'])))
        def down(k): ys=np.linspace(1.425,1.03,12); d=np.interp(ys,[1.03,1.08,1.34,1.36,1.41,1.43],[.148,.156,.156,.170,.165,.150]); return tube(np.stack([ys*0+s*.8,ys,Z[k]-d-.001],1),.011,6,.25,[[0,0,-1]]*12)
        P_={k:down(k) for k in K4}; m.put(P_,signed(P_['M'],grid(12,6,True,1,1,LEATHER)),'leather',chest(len(P_['M'])))
        P_={k:boxy(k,s*.8,1.330,1.356,.014,.008,Z[k]-.166,lambda v:1,4,8) for k in K4}; m.put(P_,signed(P_['M'],grid(4,8,True,1,1,LEATHER)),'metal',chest(len(P_['M'])))
    m.save('pack')
    # straps over the shoulders, for every kind of clothes
    for w in wears:
        m=Mesh(); P0,T0,p0=suit(w,'M'); sw=dense(p0); tk=(sum(sw[:,B[n_+s]] for n_ in('arm','fore','tw') for s in 'RL')<.5); T0=T0[tk[T0].all(1)]
        def strap(k,s):
            Q=suit(w,k)[0]; Ss=[Surface(Q,T0)]
            if w=='vest': Ss.append(Surface(ps[k],T2))
            if w=='hoodie': pass
            hit=lambda O,D:max(x.far(O[None],D[None],0.)[0] for x in Ss); f=1 if k[0]=='M' else .90; x0=s*.113*f; pts=[];ups=[]
            for a in np.linspace(.10,np.pi*.94,14): # from the pack over the shoulder to the chest
                O=np.array([x0*(1+.10*np.sin(a)),1.30,-.01]); D=np.array([0,np.sin(a),-np.cos(a)]) ; pts.append(O+D*(hit(O,D)+.0065)); ups.append(D)
            for u in np.linspace(.12,1,10): # then past the ribs back to the pack
                O=np.array([0,1.27-.20*u,-.01]); a=.62+u*1.72; D=np.array([s*np.sin(a),0,np.cos(a)]); pts.append(O+D*(hit(O,D)+.0065)); ups.append(D)
            pts=np.array(pts); ups=np.array(ups); u=np.linspace(0,1,len(pts)); v=np.linspace(0,1,36); pts=np.stack([np.interp(v,u,pts[:,i]) for i in range(3)],1)
            for _ in range(4): q=pts.copy(); q[1:-1]=pts[:-2]*.25+pts[1:-1]*.5+pts[2:]*.25; pts=q
            w_=np.r_[np.full(20,.024),np.linspace(.024,.012,16)]; O=np.stack([pts[:,0]*np.clip((pts[:,1]-1.25)/.1,0,1)*.95,np.minimum(pts[:,1],1.30),pts[:,2]*0-.01],1); D=pts-O; l=np.linalg.norm(D,axis=1); D/=l[:,None]; side=unit3(np.cross(np.gradient(pts,axis=0),D)); need=np.zeros(36)
            for e in (-.8,0,.8): # the whole width has to lie on top
                O2=O+side*(w_*e)[:,None]; need=np.maximum(need,np.max([x.far(O2,D,0.) for x in Ss],0))
            need=nd.maximum_filter1d(need,3); need=nd.gaussian_filter1d(np.maximum(need+.0055,0),1.0); pts=O+D*need[:,None]
            e_=smooth(1-np.arange(36)/7.)[:,None]; pts=pts*(1-e_)+np.array([x0*.92,1.372,Z[k]-.014])*e_ # it comes out of the pack
            return tube(pts,w_,8,.26,D)
        for s in (-1,1): P_={k:strap(k,s) for k in K4}; m.put(P_,signed(P_['M'],grid(36,8,True,1,5,CANVAS)),'pack',blend(P_['M'],sw[cKDTree(P0).query(P_['M'])[1]],.03),.8)
        m.save('straps_'+w,tag=w)
lerp_=lambda a,b,t:a+(b-a)*t
from scipy import ndimage as nd
unit3=lambda v:v/np.maximum(np.linalg.norm(v,axis=1),1e-9)[:,None]
_l=BODY['M']; _p=FIT['M'](_l,W0); _t=np.abs(target('mouth/mouth-lowerlip-volume-incr')).sum(1)>1e-3; _u=np.abs(target('mouth/mouth-upperlip-volume-incr')).sum(1)>1e-3; _m=(np.arange(19158)<13380)&(abs(_p[:,0])<.01)
MOUTH_Y=(_p[_m&_t][:,1].max()+_p[_m&_u][:,1].min())/2; print('mouth',MOUTH_Y,'eyes',FIT['M'].J['eyeL'])
