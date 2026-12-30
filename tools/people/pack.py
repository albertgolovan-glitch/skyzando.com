import base64,sys
from parts import *
try: from extras import extras
except ImportError: extras=None
def q3(M): # rotation matrix -> quaternion
    from scipy.spatial.transform import Rotation as Ro
    return Ro.from_matrix(M).as_quat().round(5).tolist()
b64=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
if __name__=='__main__':
    pos=build(); extras and extras(pos)
    out=dict(bones=[[n,BONES[p][0] if p>=0 else None] for n,p in BONES],bind={g:{n:[*np.round(FIT[g].J[n],5).tolist(),*q3(FIT[g].R[n])] for n,_ in BONES} for g in 'MF'},skins=json.load(open('skins.json')),parts={})
    c=clo('eyes/high-poly/high-poly'); out['eyes']={k:[np.round(p[p[:,0]<0].mean(0)*[1,1,1],5).tolist() for p in [FIT[k[0]](c.fit(VAR[k]),c.weights(W0))]][0] for k in KEYS}
    for n,p in PARTS.items():
        B0={k:np.round(v*16000) for k,v in p['pos'].items() if len(k)==1}; d={}
        for k,v in p['pos'].items():
            if len(k)==1: continue
            e=v-p['pos'][k[0]]; m=np.abs(e).max()
            if m<2e-4: continue
            d[k]=[round(float(m),6),b64(np.round(e/m*127),'i1')] if m<.03 else [round(float(m),6),b64(np.round(e/m*32767),'<i2'),2]
        o=dict(layer=p['layer'],kind=p['kind'],tag=p['tag'],pos={k:b64(v,'<i2') for k,v in B0.items()},d=d,uv=b64(np.clip(np.round(p['uv']*65535),0,65535),'<u2'),map=b64(p['vmap'],'<u2'),bone=b64(p['bone'],'u1'),weight=b64(p['weight'],'u1'),tri=b64(p['tri'],'<u2'))
        for k in ('slot','shade'):
            a=p[k]; o[k]=(float if k=='shade' else int)(a[0]) if np.ptp(a)==0 else b64(a if k=='slot' else np.clip(a*128,0,255),'u1')
        out['parts'][n]=o
    import parts as _P; out['brim']=getattr(_P,'BRIM',None)
    json.dump(out,open('raw.json','w'))
