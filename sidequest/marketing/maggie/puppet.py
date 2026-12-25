# Splits Maggie into layers (body, left wing, right wing, lower beak) and draws her in any pose.
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
SRC='maggie_cut.png'; WORK=1000
im=Image.open(SRC).convert('RGBA'); a=np.array(im); al=a[:,:,3].astype(np.float32)
a[:,:,3]=np.clip((al-70)*1.5,0,255).astype(np.uint8)
a[:int(0.035*a.shape[0]), int(0.55*a.shape[1]):int(0.65*a.shape[1]), 3]=0
im=Image.fromarray(a)
G=im.width/900            # full-grid scale
HG=1.3956; HO=(1590,251)  # head-grid scale/offset
def g(pts): return [(x*G,y*G) for x,y in pts]
def hg(pts): return [(HO[0]+x*HG,HO[1]+y*HG) for x,y in pts]
def mask(poly, blur=3):
    m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon(poly,fill=255); return m.filter(ImageFilter.GaussianBlur(blur))
def take(m):
    out=Image.new('RGBA',im.size,(0,0,0,0)); out.paste(im,(0,0),m)
    # keep original alpha inside
    o=np.array(out); o[:,:,3]=np.minimum(o[:,:,3],np.array(im)[:,:,3]); return Image.fromarray(o)
LW=g([(0,0),(262,0),(286,45),(300,120),(345,180),(400,222),(405,262),(360,298),(250,312),(120,302),(40,262),(0,222)])
RW=g([(603,282),(650,280),(760,325),(898,355),(898,425),(800,465),(700,452),(612,432),(602,392)])
LB=hg([(318,300),(400,302),(470,330),(545,362),(610,402),(690,452),(765,498),(812,528),(770,540),(700,524),(600,484),(500,444),(400,404),(335,374),(312,335)])
core=Image.new('L',im.size,0); cd=ImageDraw.Draw(core)
cd.ellipse(g([(300,170),(640,470)])[0]+g([(640,470)])[0]); cd.rectangle(g([(325,30)])[0]+g([(610,265)])[0])
core=core.filter(ImageFilter.GaussianBlur(6))
def minus(m1,m2): return Image.fromarray(np.clip(np.array(m1,np.int16)-np.array(m2,np.int16),0,255).astype(np.uint8))
lw_m, rw_m, lb_m = mask(LW), mask(RW), mask(LB,2)
LWL, RWL, LBL = take(lw_m), take(rw_m), take(lb_m)
base=np.array(im)
for m in (minus(lw_m,core), minus(rw_m,core)):
    base[:,:,3]=np.minimum(base[:,:,3], 255-np.array(m))
# under the lower beak: dark feathers on the head, empty outside
lbm=np.array(lb_m)>40; xs=np.arange(im.width)[None,:].repeat(im.height,0)
inside=lbm & (xs< HO[0]+560*HG); outside=lbm & ~inside
base[inside,0:3]=(24,24,30); base[outside,3]=0
BASE=Image.fromarray(base)
k=WORK/im.width
def sc(img): return img.resize((int(img.width*k),int(img.height*k)),Image.LANCZOS)
BASE,LWL,RWL,LBL=map(sc,(BASE,LWL,RWL,LBL))
PAD=160
def pad(img):
    o=Image.new('RGBA',(img.width+2*PAD,img.height+2*PAD),(0,0,0,0)); o.paste(img,(PAD,PAD)); return o
BASE,LWL,RWL,LBL=map(pad,(BASE,LWL,RWL,LBL))
P_LW=(390*G*k+PAD,250*G*k+PAD); P_RW=(612*G*k+PAD,350*G*k+PAD); P_LB=((HO[0]+330*HG)*k+PAD,(HO[1]+322*HG)*k+PAD)
EYE=((HO[0]+215*HG)*k+PAD,(HO[1]+228*HG)*k+PAD); EYR=(108*HG*k,98*HG*k)
def rot(layer,deg,pivot):
    return layer.rotate(deg,resample=Image.BICUBIC,center=pivot)
def pose(mouth=0.0, lwing=0.0, rwing=0.0, blink=False):
    """mouth 0=closed..1=wide open; wing angles in degrees (+ = up); returns RGBA image WORK wide."""
    out=Image.new('RGBA',BASE.size,(0,0,0,0))
    out.alpha_composite(rot(LWL,-lwing,P_LW))
    out.alpha_composite(rot(RWL,rwing,P_RW))
    out.alpha_composite(BASE)
    out.alpha_composite(rot(LBL,34*(1-mouth),P_LB))
    if blink:
        d=ImageDraw.Draw(out); x,y=EYE; rx,ry=EYR
        d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=(30,30,38,255),outline=(70,70,90,255),width=3)
        d.arc((x-rx*0.85,y-ry*0.55,x+rx*0.85,y+ry*0.45),15,165,fill=(235,235,245,255),width=6)
    return out
if __name__=='__main__':
    shots=[pose(0,0,0),pose(1,0,0),pose(0.5,7,-6),pose(0,-6,7,blink=True)]
    c=Image.new('RGBA',(BASE.width*2,BASE.height*2),(40,160,90,255))
    for i,s in enumerate(shots): c.alpha_composite(s,((i%2)*BASE.width,(i//2)*BASE.height))
    c.convert('RGB').resize((1000,int(1000*c.height/c.width))).save('pose_test.jpg')
