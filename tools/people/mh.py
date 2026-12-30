# reading the MakeHuman base mesh, its targets, clothes and bone weights (CC0 assets)
import numpy as np, json, re, os, glob, functools
R=os.path.dirname(os.path.abspath(__file__))+'/makehuman/'; NEW=R+'src/makehuman/data/'; OLD=R+'deb/usr/share/makehuman/data/'
def load_obj(path):
    v=[];vt=[];f=[];ft=[];g=[];cur=''
    for l in open(path):
        p=l.split()
        if not p: continue
        if p[0]=='v': v.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': vt.append([float(x) for x in p[1:3]])
        elif p[0]=='g': cur=p[1]
        elif p[0]=='f':
            q=[x.split('/') for x in p[1:]]; f.append([int(x[0])-1 for x in q]); ft.append([int(x[1])-1 if len(x)>1 and x[1] else 0 for x in q]); g.append(cur)
    return np.array(v),np.array(vt),f,ft,g
@functools.lru_cache(None)
def base():
    return load_obj(NEW+'3dobjs/base.obj')
@functools.lru_cache(None)
def target(name):
    d=np.zeros((19158,3)); p=NEW+'targets/'+name+'.target'
    for l in open(p):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
def body(parts):
    v=base()[0].copy()
    for n,w in parts.items():
        if w: v+=target(n)*w
    return v
class Clo:
    def __init__(s,path):
        s.path=path; s.v=[];s.w=[];s.o=[];s.scale=[None]*3; s.delete=np.zeros(19158,bool); mode=None; s.z=0
        for l in open(path):
            p=l.split('#')[0].split()
            if not p: continue
            if p[0]=='verts': mode='v'; continue
            if p[0]=='delete_verts': mode='d'; continue
            if p[0] in('x_scale','y_scale','z_scale'): s.scale['xyz'.index(p[0][0])]=(int(p[1]),int(p[2]),float(p[3])); continue
            if p[0]=='obj_file': s.obj=p[1]; continue
            if p[0]=='z_depth': s.z=int(p[1]); continue
            if re.match(r'^[a-zA-Z_]',p[0]): mode=None if mode!='v' or p[0] in('weights',) else mode; continue
            if mode=='v':
                if len(p)==1: s.v.append([int(p[0])]*3); s.w.append([1,0,0]); s.o.append([0,0,0])
                else: s.v.append([int(x) for x in p[:3]]); s.w.append([float(x) for x in p[3:6]]); s.o.append([float(x) for x in p[6:9]] if len(p)>8 else [0,0,0])
            elif mode=='d':
                k=0
                while k<len(p):
                    if k+2<len(p) and p[k+1]=='-': s.delete[int(p[k]):int(p[k+2])+1]=True; k+=3
                    else: s.delete[int(p[k])]=True; k+=1
        s.v=np.array(s.v);s.w=np.array(s.w);s.o=np.array(s.o)
        z=np.load(path.replace('.mhclo','.npz') if os.path.exists(path.replace('.mhclo','.npz')) else os.path.dirname(path)+'/'+s.obj.replace('.obj','.npz'),allow_pickle=False)
        n=z['fvert'].shape[0]; s.f=z['fvert'].astype(int); s.ft=z['fuvs'].astype(int); s.uv=z['texco'].astype(float)
        assert len(s.v)==len(z['coord']),(path,len(s.v),len(z['coord']))
    def fit(s,b):
        k=np.array([abs(b[a][i]-b[c][i])/d if (t:=s.scale[i]) and (a:=t[0])is not None and (c:=t[1])is not None and (d:=t[2]) else 1 for i,_ in enumerate('xyz')])
        return (b[s.v]*s.w[:,:,None]).sum(1)+s.o*k
    def weights(s,W): # W: verts x bones
        w=np.abs(s.w); w=w/w.sum(1,keepdims=True); return sum(W[s.v[:,i]]*w[:,i:i+1] for i in range(3))
def clo(name):
    p=glob.glob(OLD+name+'.mhclo'); assert p,name; return Clo(p[0])
@functools.lru_cache(None)
def rig(): return json.load(open(NEW+'rigs/default.mhskel')), json.load(open(NEW+'rigs/default_weights.mhw'))['weights']
def joint(v,name): return v[rig()[0]['joints'][name]].mean(0)
