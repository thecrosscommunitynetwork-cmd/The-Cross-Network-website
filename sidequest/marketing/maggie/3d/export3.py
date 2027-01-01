# Export Maggie's layers (from her own drawing) + a filled depth map + pivot points for the three.js rig.
import json, numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy.ndimage import gaussian_filter
import puppet2 as P
k=P.k; PAD=P.PAD
P.BODY.save('rig/body.png'); P.LWL.save('rig/lwing.png'); P.RWL.save('rig/rwing.png')
P.LLL.save('rig/lleg.png'); P.RLL.save('rig/rleg.png'); P.HEADL.save('rig/head.png'); P.LBL.save('rig/jaw.png')
hb=P.HEADL.copy(); d=ImageDraw.Draw(hb); x,y=P.EYE; rx,ry=P.EYR
d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=(30,30,38,255),outline=(70,70,90,255),width=3)
d.arc((x-rx*0.85,y-ry*0.55,x+rx*0.85,y+ry*0.45),15,165,fill=(235,235,245,255),width=5); hb.save('rig/head_blink.png')
# depth: same size/padding as the layers, then fill the background smoothly so edges don't make walls
dep=Image.open('maggie_depth.png').convert('L'); dep=dep.resize((int(dep.width*k),int(dep.height*k)),Image.LANCZOS)
D=np.zeros((P.SIZE[1],P.SIZE[0]),np.float32); D[PAD:PAD+dep.height,PAD:PAD+dep.width]=np.array(dep,np.float32)/255
M=(D>0.02).astype(np.float32); acc=D*M; w=M.copy()
filled=D.copy()
for r in (4,10,24,60):
    a=gaussian_filter(acc,r); b=gaussian_filter(w,r)
    est=np.where(b>1e-4,a/np.maximum(b,1e-4),0); filled=np.where(M>0,D,np.where(filled>0,filled,est))
filled=gaussian_filter(filled,11)
Image.fromarray((np.clip(filled,0,1)*255).astype(np.uint8)).save('rig/depth.png')
piv=dict(size=P.SIZE,lw=P.P_LW,rw=P.P_RW,ll=P.P_LL,rl=P.P_RL,neck=P.P_NECK,jaw=P.P_LB,headAxis=P.HEAD_AXIS)
json.dump({k_:[float(v) for v in (vv if isinstance(vv,(tuple,list)) else [vv])] for k_,vv in piv.items()},open('rig/rig.json','w'))
print('exported',P.SIZE)
