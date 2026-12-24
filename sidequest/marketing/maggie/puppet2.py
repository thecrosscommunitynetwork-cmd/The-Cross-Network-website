# Maggie puppet v2: head (with talking beak), body, two wings, two legs. Draws any pose.
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
im=Image.open('maggie_cut.png').convert('RGBA'); a=np.array(im); al=a[:,:,3].astype(np.float32)
a[:,:,3]=np.clip((al-70)*1.5,0,255).astype(np.uint8)
a[:int(0.035*a.shape[0]), int(0.55*a.shape[1]):int(0.65*a.shape[1]), 3]=0
im=Image.fromarray(a); A0=np.array(im)[:,:,3]
G=im.width/900; HG=1.3956; HO=(1590,251)
g=lambda pts:[(x*G,y*G) for x,y in pts]
hg=lambda pts:[(HO[0]+x*HG,HO[1]+y*HG) for x,y in pts]
def mask(poly,blur=3):
    m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon(poly,fill=255); return m.filter(ImageFilter.GaussianBlur(blur))
def take(m):
    o=Image.new('RGBA',im.size,(0,0,0,0)); o.paste(im,(0,0),m); o=np.array(o); o[:,:,3]=np.minimum(o[:,:,3],A0); return Image.fromarray(o)
LW=g([(0,0),(262,0),(286,45),(300,120),(345,180),(400,222),(405,262),(360,298),(250,312),(120,302),(40,262),(0,222)])
RW=g([(603,282),(650,280),(760,325),(898,355),(898,425),(800,465),(700,452),(612,432),(602,392)])
HEAD=g([(288,30),(300,0),(520,0),(560,25),(668,62),(672,112),(640,200),(626,246),(590,236),(520,226),(432,222),(385,198),(342,160),(296,140)])
LLEG=g([(285,418),(335,412),(345,460),(335,505),(345,548),(290,552),(215,535),(222,478),(285,455)])
RLEG=g([(462,428),(510,440),(565,478),(625,500),(668,545),(645,574),(515,574),(495,520),(462,470)])
LB=hg([(318,300),(400,302),(470,330),(545,362),(610,402),(690,452),(765,498),(812,528),(770,540),(700,524),(600,484),(500,444),(400,404),(335,374),(312,335)])
m_lw,m_rw,m_hd,m_ll,m_rl,m_lb=mask(LW),mask(RW),mask(HEAD,2),mask(LLEG),mask(RLEG),mask(LB,2)
core=Image.new('L',im.size,0); cd=ImageDraw.Draw(core)
cd.ellipse(g([(300,170)])[0]+g([(640,470)])[0]); core=core.filter(ImageFilter.GaussianBlur(6))
sub=lambda m1,m2: Image.fromarray(np.clip(np.array(m1,np.int16)-np.array(m2,np.int16),0,255).astype(np.uint8))
LWL,RWL,LLL,RLL=take(m_lw),take(m_rw),take(m_ll),take(m_rl)
HEADL=take(sub(m_hd,m_lb)); LBL=take(m_lb)
body=np.array(im)
for m in (sub(m_lw,core),sub(m_rw,core),m_ll,m_rl): body[:,:,3]=np.minimum(body[:,:,3],255-np.array(m))
# neck under the head: dark feathers inside the body, empty outside
hm=np.array(m_hd)>60; cm=np.array(core)>60
body[hm&cm,0:3]=(24,24,30); body[hm&cm,3]=255; body[hm&~cm,3]=0
# head: fill under the lower beak (dark on face, empty beyond)
hd=np.array(HEADL); lbm=np.array(m_lb)>40; xs=np.arange(im.width)[None,:].repeat(im.height,0)
face=lbm&(xs<HO[0]+560*HG); hd[face,0:3]=(24,24,30); hd[face,3]=255; HEADL=Image.fromarray(hd)
WORK=900; k=WORK/im.width; PAD=260
def prep(img):
    img=img.resize((int(img.width*k),int(img.height*k)),Image.LANCZOS)
    o=Image.new('RGBA',(img.width+2*PAD,img.height+2*PAD),(0,0,0,0)); o.paste(img,(PAD,PAD)); return o
BODY,LWL,RWL,LLL,RLL,HEADL,LBL=map(prep,(Image.fromarray(body),LWL,RWL,LLL,RLL,HEADL,LBL))
pt=lambda x,y:(x*G*k+PAD,y*G*k+PAD)
P_LW,P_RW=pt(390,250),pt(612,350); P_LL,P_RL=pt(312,420),pt(478,436); P_NECK=pt(470,228); HEAD_AXIS=pt(430,0)[0]
P_LB=((HO[0]+330*HG)*k+PAD,(HO[1]+322*HG)*k+PAD)
EYE=((HO[0]+215*HG)*k+PAD,(HO[1]+228*HG)*k+PAD); EYR=(108*HG*k,98*HG*k)
SIZE=BODY.size
def _rot(l,deg,p): return l.rotate(deg,resample=Image.BICUBIC,center=p)
def head_layer(mouth,blink):
    h=HEADL.copy(); h.alpha_composite(_rot(LBL,34*(1-mouth),P_LB))
    if blink:
        d=ImageDraw.Draw(h); x,y=EYE; rx,ry=EYR
        d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=(30,30,38,255),outline=(70,70,90,255),width=3)
        d.arc((x-rx*0.85,y-ry*0.55,x+rx*0.85,y+ry*0.45),15,165,fill=(235,235,245,255),width=5)
    return h
def turn_x(layer,f,cx):
    """squash layer horizontally about x=cx by factor f (-1..1); negative = mirrored (head looks back)."""
    if abs(f)<0.02: f=0.02
    w=max(1,int(layer.width*abs(f))); s=layer.resize((w,layer.height),Image.BICUBIC)
    if f<0: s=s.transpose(Image.FLIP_LEFT_RIGHT)
    o=Image.new('RGBA',layer.size,(0,0,0,0)); left=int(cx-(cx*abs(f)) if f>0 else cx-(layer.width-cx)*abs(f)); o.alpha_composite(s,(max(0,min(layer.width-w,left)),0)) if 0<=left<=layer.width-w else o.paste(s.crop((max(0,-left),0,min(w,layer.width-left),layer.height)),(max(0,left),0)); return o
def pose(mouth=0, lwing=0, rwing=0, lleg=0, rleg=0, head_tilt=0, head_turn=1.0, blink=False):
    out=Image.new('RGBA',SIZE,(0,0,0,0))
    out.alpha_composite(_rot(LWL,-lwing,P_LW))
    out.alpha_composite(_rot(LLL,lleg,P_LL)); out.alpha_composite(_rot(RLL,rleg,P_RL))
    out.alpha_composite(BODY)
    out.alpha_composite(_rot(RWL,rwing,P_RW))
    h=head_layer(mouth,blink)
    if head_turn!=1.0: h=turn_x(h,head_turn,HEAD_AXIS)
    out.alpha_composite(_rot(h,head_tilt,P_NECK))
    return out
if __name__=='__main__':
    shots=[pose(),pose(1,22,-22,15,-15),pose(0.5,-20,20,-15,15,8),pose(0,0,0,0,0,-6,-1.0,True),pose(0.6,0,0,0,0,0,0.3)]
    c=Image.new('RGBA',(SIZE[0]*5,SIZE[1]),(40,160,90,255))
    for i,s in enumerate(shots): c.alpha_composite(s,(i*SIZE[0],0))
    c.convert('RGB').resize((1500,int(1500*c.height/c.width))).save('pose2_test.jpg')
