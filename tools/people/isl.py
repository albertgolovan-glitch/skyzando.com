from mh import *
from PIL import Image,ImageDraw
def islands(ft,n):
    p=list(range(n))
    def r(i):
        while p[i]!=i: p[i]=p[p[i]]; i=p[i]
        return i
    for q in ft:
        a=r(q[0])
        for i in q[1:]: p[r(i)]=a
    return np.array([r(q[0]) for q in ft])
if __name__=='__main__':
    ims=[]
    for n in ['clothes/male_casualsuit05/male_casualsuit05','clothes/male_casualsuit02/male_casualsuit02','clothes/male_casualsuit06/male_casualsuit06','clothes/male_worksuit01/male_worksuit01','clothes/male_casualsuit03/male_casualsuit03','clothes/shoes01/shoes01']:
        c=clo(n); I=islands(c.ft,len(c.uv)); im=Image.open(OLD+n+'_diffuse.png').convert('RGB').resize((700,700)); d=ImageDraw.Draw(im); print(n,len(c.v),len(c.uv),len(c.f),'deleted',c.delete.sum())
        for k,i in enumerate(dict.fromkeys(I)):
            fs=np.where(I==i)[0]; u=c.uv[c.ft[fs].ravel()]; m=u.mean(0); d.text((m[0]*700-6,(1-m[1])*700-5),str(k),fill=(255,255,0),stroke_width=2,stroke_fill=(0,0,0))
            for q in c.ft[fs]: 
                z=[(c.uv[j][0]*700,(1-c.uv[j][1])*700) for j in q]; d.line(z+[z[0]],fill=(255,80,0) if k%2 else (0,255,120),width=1)
        ims.append(im)
    W=Image.new('RGB',(2100,1400))
    for i,im in enumerate(ims): W.paste(im,(i%3*700,i//3*700))
    W.save('isl.png')
