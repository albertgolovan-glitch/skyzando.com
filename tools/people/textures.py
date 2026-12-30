# the pictures: skins in colour; cloth, leather and hair as light and dark only, so that any colour can be put on them
from parts import *
from PIL import ImageFilter, ImageDraw
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../../people/'; os.makedirs(OUT,exist_ok=True); N=1024
rng=np.random.default_rng(4)
def img(p,s=None,mode='RGB'):
    im=Image.open(OLD+p).convert(mode); return np.asarray(im.resize((s,s),Image.LANCZOS) if s else im).astype(np.float32)/255
gray=lambda a:a[...,0]*.30+a[...,1]*.59+a[...,2]*.11
# ---- skins
SK=['young_lightskinned_male_diffuse','middleage_lightskinned_male_diffuse2','young_darkskinned_male_diffuse','young_lightskinned_female_diffuse','middleage_lightskinned_female_diffuse','young_darkskinned_female_diffuse']
def unskin(): # for every texel of ours: where it comes from
    y,x=np.mgrid[0:N,0:N]+.5; u=np.full((N,N),.5); v=np.full((N,N),.35)
    h=y<746; a=1-x/N; v=np.where(h,np.interp(a,[0,.137,.863,1.],[.18,.335,.698,.855]),v); u=np.where(h,.638+y*1024/2048/N,u)
    k=(y>=746)&(y<923)&(x<502); u=np.where(k,x/500*.765,u); v=np.where(k,.02+(y-752)/170*.255,v)
    k=(y>=746)&(x>=502)&(y<1010); u=np.where(k,.355+(x-504)/520*.415,u); v=np.where(k,.795+(y-752)/251*.2,v)
    k=(y>=923)&(x<200); u=np.where(k,x/155*.155,u); v=np.where(k,.36+(y-924)/100*.1,v)
    return u,v
def skins():
    u,v=unskin(); W=np.zeros((2*N,3*N,3),np.float32); avg=[]
    for i,n in enumerate(SK):
        a=img('skins/textures/'+n+'.png'); a=nd.gaussian_filter(a,(.6,.6,0)); r=np.stack([nd.map_coordinates(a[...,c],[v*2048-.5,u*2048-.5],order=1,mode='nearest') for c in range(3)],2)
        W[i//3*N:i//3*N+N,i%3*N:i%3*N+N]=r; f=r[430:640,430:600]**2.2; avg.append(np.median(f.reshape(-1,3),0).round(4).tolist())
    Image.fromarray((W.clip(0,1)*255).astype(np.uint8)).save(OUT+'skins.webp',quality=84,method=6); return avg
# ---- cloth
def flat(l,mask,t=1.0,top=1.45): # the average of every panel becomes 1
    m=l[mask].mean() if mask.any() else 1; r=l.copy(); r[mask]=np.clip(l[mask]/max(m,1e-3)*t,0,top); return r
def panelmask(c,faces,s):
    im=Image.new('L',(s,s)); d=ImageDraw.Draw(im)
    for q in c.ft[faces]: z=[(c.uv[j][0]*s,(1-c.uv[j][1])*s) for j in q]; d.polygon(z,fill=255,outline=255)
    return nd.binary_dilation(np.asarray(im)>0,iterations=5)
def cover(a,x,y,rx,ry,dy): # a printed badge disappears under cloth from next to it
    s=a.shape[0]; Y,X=np.mgrid[0:s,0:s]/s; k=np.clip(1.6-np.maximum(abs(X-x)/rx,abs(Y-y)/ry)*1.0,0,1); k=smooth(np.clip((k-.35)/.25,0,1)); b=np.roll(a,-int(dy*s),0); k=k[...,None] if a.ndim==3 else k; return a*(1-k)+b*k
def suit(w):
    c=CL[w]; n=f'clothes/{SUIT[w]}/{SUIT[w]}'; a=img(n+'_diffuse.png',2048); no=img(n+'_normal.png',2048); ao=img(n+'_ao.png',2048,'L')
    if w=='hoodie': a=cover(a,.561,.169,.068,.068,.13); no=cover(no,.561,.169,.068,.068,.13)
    if w=='vest': a=cover(a,.536,.165,.095,.055,.14); no=cover(no,.536,.165,.095,.055,.14); a=cover(a,.24,.139,.06,.022,.09); no=cover(no,.24,.139,.06,.022,.09)
    l=gray(a); I=islands(c.ft,len(c.uv)); out=np.ones_like(l); nx=np.zeros_like(l); ny=np.zeros_like(l)
    for i in np.unique(I):
        m=panelmask(c,I==i,2048); st=w=='jacket' and ISLAND_STRIPE[list(dict.fromkeys(I)).index(i)] or w=='shirt' and gray(a)[m].mean()<.22
        r=flat(l,m,1.0,1.7 if st else 1.45); 
        if st: r=.62+.55*(r-r[m].min())/(np.ptp(r[m])+1e-6) # soft stripes
        out[m]=r[m]; nx[m]=no[...,0][m]*2-1; ny[m]=no[...,1][m]*2-1
    out*=.45+.55*np.clip(ao*1.08,0,1); return out,nx,ny
def small(a,s): return np.asarray(Image.fromarray(a.astype(np.float32),'F').resize((s,s),Image.LANCZOS))
def bumps(h,k): return -nd.sobel(h,1)*k,nd.sobel(h,0)*k # height -> slope, green up
def noise(s,*oct): 
    r=np.zeros((s,s))
    for f,w in oct: r+=w*(lambda n:(n-n.mean())/n.std())(nd.gaussian_filter(rng.standard_normal((s,s)),s/f,mode='wrap'))
    return r
def misc():
    L=np.ones((N,N));X=np.zeros((N,N));Y=np.zeros((N,N)); q=N//4
    def put(x,y,l,nx=None,ny=None):
        s=l.shape[0]; x,y=int(x*N),int(y*N); L[y:y+s,x:x+s]=l
        if nx is not None: X[y:y+s,x:x+s]=nx; Y[y:y+s,x:x+s]=ny
    a=gray(img('clothes/shoes01/shoes01_diffuse.png',512)); no=img('clothes/shoes01/shoes01_normal.png',512); I=islands(SHOE.ft,len(SHOE.uv)); o=np.ones_like(a)
    for i in np.unique(I): m=panelmask(SHOE,I==i,512); o[m]=flat(a,m)[m]
    put(0,0,o,no[...,0]*2-1,no[...,1]*2-1)
    put(.5,0,np.ones((q,q))) # eyes: drawn below, in the hair picture
    t=np.arange(q); i,j=np.meshgrid(t,t); weave=((i//2+j//2)%2)*.10-.05
    h=noise(q,(10,.5),(26,.3)); put(.5,.25,1+weave+h*.035,*bumps(h,.10)) # canvas
    h=noise(q,(14,.35),(60,.35)); put(.75,.25,1+h*.07,*bumps(h,.07)) # leather
    k=np.abs(np.sin(i/q*np.pi*16)); z=(j+np.abs(((i/q*16)%1)-.5)*8)%8/8; h=k*(.55+.45*np.sin(z*np.pi)); put(.5,.5,.62+.5*h,*bumps(h,.55)) # knitting
    v=(j/q*4)%1; h=np.sin(v*np.pi)**.55*1.0+noise(q,(9,.05),(20,.04))*np.exp(-((v-.0)/.35)**2)+noise(q,(12,.05)); put(.75,.5,.72+.34*np.clip(h,0,1.2),*bumps(h,1.5)) # quilted tubes
    # panels of the backpack: seams, a lid, a pocket
    s=512; y,x=np.mgrid[0:s,0:s]/s; h=noise(s,(8,.4),(20,.25),(45,.12))*.5; c=1+((np.mgrid[0:s,0:s].sum(0)//2)%2)*.07-.035+h*.05
    def seam(d): return np.exp(-(d/.006)**2)
    g=seam(np.abs(x-.5)-.42)+seam(y-.08)+seam(y-.93)+seam(y-.36)*1.2; st=(seam(np.abs(np.abs(x-.5)-.40))+seam(y-.10)+seam(y-.34)+seam(y-.38))*(((x+y)*70%1)<.6); h=h*.9-g*2.2; put(0,.5,(c-g*.35+st*.10).clip(.3,1.4),*bumps(h,.16))
    return L,X,Y
def cloths():
    ls=[suit(w) for w in ('jacket','hoodie','vest','overalls','shirt')]+[misc()]; A=np.zeros((2*N,3*N)); M=np.zeros((2*N,3*N)); H=N//2
    for i,(l,x,y) in enumerate(ls):
        r,c=i//3,i%3; A[r*N:r*N+N,c*N:c*N+N]=small(l,N)*.5; M[r*H:r*H+H,c*H:c*H+H]=small(x,H)*.5+.5; M[N+r*H:N+r*H+H,c*H:c*H+H]=small(y,H)*.5+.5
    M=M[:2*N,:3*H]
    for a,n,q in ((A,'cloth',80),(M,'folds',78)): Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).convert('RGB').save(OUT+n+'.webp',quality=q,method=6)
# ---- hair: light and dark, and where there is none
def hair():
    W=np.zeros((N,3*N,2),np.float32); W[...,0]=.5
    def put(l,x,y,a,k=None):
        s=a.shape[0]; x,y=int(x*N)+l*N,int(y*N); g=gray(a); al=a[...,3]; 
        if k is None: m=al>.5; g=np.clip(g/max(g[m].mean(),.01),0,2.2); g=1+(g-1)*min(1,.30/max(g[m].std(),.01)); g=np.where(al>.05,g,1)*.5
        else: g=np.full_like(al,k)
        # colour bleeds outwards, so that no edge gets a rim
        if k is None: ix=nd.distance_transform_edt(al<.35,return_distances=False,return_indices=True); g=g[tuple(ix)]
        W[y:y+s,x:x+s,0]=g; W[y:y+s,x:x+s,1]=al
    H=N//2; Q=N//4
    for n,l,x,y in (('short02',0,0,0),('short01',0,.5,0),('short04',0,0,.5),('short03',0,.5,.5),('long01',1,0,0),('ponytail01',1,.5,0),('bob02',1,0,.5),('braid01',2,0,0)):
        put(l,x,y,img(f'hair/{n}/{n.replace("afro01","afro")}_diffuse.png',H,'RGBA'))
    # small curls: lying on the head (below), and loose ones on top with gaps (above)
    Y,X=np.mgrid[0:H,0:H]; r=np.zeros((H,H)); from scipy.spatial import cKDTree
    for d_,w_ in ((700,.75),(2600,.35)):
        p_=rng.random((d_,2))*H; p_=np.concatenate([p_+[i*H,j*H] for i in(-1,0,1) for j in(-1,0,1)]); q,ix=cKDTree(p_).query(np.stack([Y.ravel(),X.ravel()],1)); r+=w_*np.sin(q*.92+(ix*2.399)%6.283).reshape(H,H)*np.exp(-(q/12)**2).reshape(H,H)
    p_=rng.random((230,2))*H; p_=np.concatenate([p_+[i*H,j*H] for i in(-1,0,1) for j in(-1,0,1)]); q=cKDTree(p_).query(np.stack([Y.ravel(),X.ravel()],1),k=2)[0]; cl=np.clip((q[:,1]-q[:,0])/13,0,1).reshape(H,H); cl=nd.gaussian_filter(cl,1.2) # tufts with dark between them
    r=nd.gaussian_filter(r,.7); r/=r.std(); W[H:N,N+H:2*N,0]=np.clip((.5+r*.17)*(.42+.72*cl),0,1); v_=np.arange(H)[:,None]/H; q_=nd.gaussian_filter(rng.standard_normal((H,H)),7,mode='wrap'); q_/=q_.std()
    W[H:N,N+H:2*N,1]=np.where(v_>.5,np.clip((v_-.505)/.05+.45*r+1.2*(cl-.55)-.1,0,1),np.clip(.40+r*.26+q_*.08+(cl-.45)*.75,0,1)) # below: lying on the head, thin at the hairline. above: loose, with gaps
    x_=nd.gaussian_filter(rng.standard_normal((H,H)),(40,.8),mode='wrap'); x_/=x_.std(); W[0:H,N:N+H,0]=np.clip(W[0:H,N:N+H,0]*(1+.17*x_),0,1) # strands in long hair
    for j,n in enumerate(['001','002','009','010']): a=img(f'eyebrows/eyebrow{n}/eyebrow{n}.png',Q,'RGBA'); a[...,3]=np.clip(a[...,3]*1.25,0,1); put(2,.5+.25*(j%2),.25*(j//2),a,.42)
    put(2,.5,.75,img('eyelashes/eyelashes01/eyelashes01.png',Q,'RGBA'),.3)
    # an eye without a colour: the second number says where the iris is
    a=img('eyes/materials/grey_eye.png',Q,'RGBA')[...,:3]; g=gray(a); sat=a.max(2)-a.min(2); Y,X=np.mgrid[0:Q,0:Q]/Q; m=np.zeros((Q,Q))
    for cx,cy in ((.705,.29),(.295,.70)): m=np.maximum(m,np.clip((.118-np.hypot(X-cx,Y-cy))/.012,0,1))
    W[768:1024,2*N+768:3*N,0]=np.where(m>.5,np.clip(g*.95,0,1),np.clip(g*.55,0,1)); W[768:1024,2*N+768:3*N,1]=.02+m*.98
    # loose strands for beards and buns
    Y,X=np.mgrid[0:H,0:H]/H; st=nd.gaussian_filter(rng.standard_normal((H,H)),(26,.7),mode='wrap'); st=(st-st.mean())/st.std(); W[H:N,2*N:2*N+H,0]=np.clip(.5+st*.10,0,1); W[H:N,2*N:2*N+H,1]=np.clip(st*.30+np.linspace(-.15,1.5,H)[:,None],0,1)
    r=np.vstack([W[...,0],W[...,1]]); Image.fromarray((r.clip(0,1)*255).astype(np.uint8)).convert('RGB').save(OUT+'hair.webp',quality=82,method=6)
if __name__=='__main__':
    import sys
    for w in sys.argv[1:]: r=globals()[w](); r and json.dump(r,open(HERE+'/skins.json','w')); print(w,r)
