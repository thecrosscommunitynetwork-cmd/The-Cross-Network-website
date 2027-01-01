import math, wave, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from piper import PiperVoice
import sys, json, os
PHASE=sys.argv[1]  # 'poses' writes pose JSON; 'film' composites the rendered sprites
M3D='/tmp/claude-0/s/850358784060/scratchpad/m3d'
SPRW,SPRH=1420,1094
W,H,FPS=1080,1920,30; RED=(179,38,30); INK=(28,28,32)
F=lambda s,w='ExtraBold': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', s)
GROUND=1430
# simple scene: sky, distant hills, canal-side path
bg=Image.new('RGB',(W,H)); d=ImageDraw.Draw(bg)
for y in range(H):
    t=y/GROUND if y<GROUND else 1; d.line((0,y,W,y),fill=(int(178+60*t),int(214+30*t),int(245+5*t)) if y<GROUND else (196,182,160))
d.ellipse((-300,1150,700,1650),fill=(150,190,140)); d.ellipse((400,1180,1500,1700),fill=(130,176,128))
d.rectangle((0,GROUND,W,H),fill=(196,182,160))
for x in range(0,W,90):
    for r,y in enumerate(range(GROUND+10,1640,50)): d.rounded_rectangle((x+(r%2)*45,y,x+(r%2)*45+82,y+42),8,fill=(206,194,172),outline=(170,156,134))
d.rectangle((0,1640,W,H),fill=(120,160,190))  # canal water
for x in range(0,W,60): d.arc((x,1680,x+60,1710),200,340,fill=(220,235,245),width=3)
for cx,cy in [(200,300),(760,380)]:
    for dx,dy,r in [(0,0,70),(70,10,60),(-60,15,55),(30,-30,60)]: d.ellipse((cx+dx-r,cy+dy-r,cx+dx+r,cy+dy+r),fill=(255,255,255))
BG=bg
badge=Image.open('../../pyezip/1.png').convert('RGB').resize((700,700),Image.LANCZOS)
bm=Image.new('L',(700,700),0); ImageDraw.Draw(bm).ellipse((5,5,695,695),fill=255); badge.putalpha(bm)
SC=[dict(say="Hiya! Mind if I walk with you for a minute?", act='walk', title="Out for a walk"),
    dict(say="Have a look around. Wigan is full of hidden history, if you know where to look.", act='look', title="Hidden history"),
    dict(say="We map the heritage, and our business side pays for community projects.", act='talk', title="More than a map"),
    dict(say="Right, I'm off! Follow me on the Magpye Map. It's free!", act='fly', title="Follow me!")]
voice=PiperVoice.load('../voices/en_GB-cori-medium.onnx'); parts=[]; SR=22050
for i,s in enumerate(SC):
    if not os.path.exists(f'v4_{i}.wav'):
        with wave.open(f'v4_{i}.wav','wb') as w: voice.synthesize_wav(s['say'],w)
    with wave.open(f'v4_{i}.wav') as w: SR=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)
    extra={'walk':1.0,'look':0.6,'talk':0.6,'fly':2.6}[s['act']]
    x=np.concatenate([np.zeros(int(SR*(1.6 if s['act']=='walk' else 0.3)),np.int16),x,np.zeros(int(SR*extra),np.int16)]); s['dur']=len(x)/SR; parts.append(x)
full=np.concatenate(parts)
with wave.open('voice4.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(full.tobytes())
hop=SR//FPS; n=len(full)//hop+2
rms=np.array([np.sqrt(np.mean(full[i*hop:(i+1)*hop].astype(np.float32)**2)) if i*hop<len(full) else 0 for i in range(n)]); rms/=np.percentile(rms[rms>0],95)+1
mouth=np.zeros(n); m=0
for i,v in enumerate(rms):
    tg=min(1,max(0,(v-0.08)*1.6)); m+=(tg-m)*(0.7 if tg>m else 0.45); mouth[i]=m
ease=lambda t:1-(1-max(0,min(1,t)))**3
smooth=lambda t:(lambda u:u*u*(3-2*u))(max(0,min(1,t)))
proc=None if PHASE=='poses' else subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','voice4.wav',
  '-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart','maggie_3d_walk_fly.mp4'],stdin=subprocess.PIPE)
NSPR=len(os.listdir(M3D+'/film4')) if PHASE=='film' else 0
POSES=[]; fi=0; cap=F(38,'SemiBold'); blinks=set()
for b in np.arange(2.5,60,3.1): blinks.update(range(int(b*FPS),int(b*FPS)+4))
SCALE=0.95; FEET=0.762*1.0  # feet sit ~80% down the sprite
for si,s in enumerate(SC):
    nn=int(s['dur']*FPS)
    for k in range(nn):
        t=k/FPS; T=fi/FPS; fr=BG.copy(); dd=ImageDraw.Draw(fr)
        mo=mouth[min(fi,len(mouth)-1)]; kw=dict(mouth=mo,lwing=3*math.sin(T*5),rwing=-3*math.sin(T*5),blink=fi in blinks)
        x=W/2; y=GROUND; lift=0; tilt=0; sc=SCALE; shadow=1.0
        if s['act']=='walk':
            walk_t=min(1,t/(s['dur']-0.8)); x=-300+(W/2+300)*smooth(walk_t)
            ph=T*7.5 if walk_t<1 else 0; step=math.sin(ph)
            kw.update(byaw=6*math.sin(ph/2), lout=10*math.sin(ph*2), rout=-10*math.sin(ph*2), lleg=16*step, rleg=-16*step, lwing=-6+2*math.sin(ph*2), rwing=6-2*math.sin(ph*2), head_tilt=4*math.sin(ph*2))
            lift=abs(math.sin(ph))*26 if walk_t<1 else 0; tilt=-3*step if walk_t<1 else 0
        if s['act']=='look':
            # look back over her shoulder, then back to the viewer
            u=t/s['dur']; turn=1-2*smooth((u-0.05)/0.15)+2*smooth((u-0.55)/0.15)
            kw.update(head_turn=turn, head_tilt=6*math.sin(T*1.5))
        if s['act']=='talk': kw.update(head_tilt=7*math.sin(T*3.2), yaw=-9*math.sin(T*1.3), rwing=8+6*math.sin(T*6), rout=-14*math.sin(T*6))
        if s['act']=='fly':
            u=t
            crouch=0.0
            if u<0.6: crouch=math.sin(u/0.6*math.pi)*30
            flap=28*math.sin(T*15) if u>0.4 else 0
            kw.update(lout=0.9*flap if u>0.4 else 0, rout=-0.9*flap if u>0.4 else 0, lwing=flap, rwing=-flap, lleg=-20*min(1,max(0,(u-0.6)*3)), rleg=-20*min(1,max(0,(u-0.6)*3)))
            rise=0 if u<0.6 else (u-0.6)**1.8*380
            x=W/2+max(0,u-0.6)*260; lift=-crouch+rise; tilt=-12*min(1,max(0,(u-0.6)*2)); shadow=max(0,1-rise/400)
            sc=SCALE*(1-min(0.45,max(0,u-1.2)*0.18))
            if u>2.2:
                be=ease((u-2.2)/0.7); bs=int(700*(0.3+0.7*be)); b=badge.resize((bs,bs),Image.LANCZOS); fr.paste(b,(W//2-bs//2,980-bs//2),b)
        # shadow
        if shadow>0.05:
            sw=int(330*sc*shadow); dd.ellipse((x-sw,GROUND+18,x+sw,GROUND+52),fill=(150,138,118))
        turn=kw.pop('head_turn',1.0); ht=kw.pop('head_tilt',0)
        lw=kw.get('lwing',0); rw=kw.get('rwing',0)
        p3=dict(mouth=float(kw['mouth']),blink=bool(kw['blink']),lwing=lw,rwing=rw,headTilt=ht,headYaw=-24*(1-turn)/2+kw.pop('yaw',0),
                lwingOut=kw.pop('lout',0),rwingOut=kw.pop('rout',0),lleg=kw.get('lleg',0),rleg=kw.get('rleg',0),bodyYaw=kw.pop('byaw',0))
        if PHASE=='poses': POSES.append(p3); fi+=1; continue
        sp=Image.open(f'{M3D}/film4/{min(fi,NSPR-1):05d}.png').convert('RGBA'); sp=sp.resize((int(sp.width*sc),int(sp.height*sc)),Image.BICUBIC)
        if tilt: sp=sp.rotate(tilt,resample=Image.BICUBIC,center=(sp.width/2,sp.height*FEET))
        fr.paste(sp,(int(x-sp.width/2),int(y-sp.height*FEET-lift)),sp)
        # title, caption, AI label
        e=ease(t/0.5); dd.text((W//2,int(200-90*(1-e))),s['title'],font=F(86),fill=INK,anchor='mm')
        if s['act']=='fly' and t>2.4: dd.text((W//2,1420),'themagpyemap.co.uk',font=F(56),fill=RED,anchor='mm')
        words=s['say'].split(); lines=[]; cur=''
        for w_ in words:
            if dd.textlength(cur+' '+w_,font=cap)>930: lines.append(cur); cur=w_
            else: cur=(cur+' '+w_).strip()
        lines.append(cur); yt=1700
        dd.rounded_rectangle((50,yt-14,W-50,yt+len(lines)*48+10),24,fill=(255,255,255))
        for li,ln in enumerate(lines): dd.text((W//2,yt+20+li*48),ln,font=cap,fill=INK,anchor='mm')
        dd.rounded_rectangle((60,1830,W-60,1895),20,fill=RED)
        dd.text((W//2,1862),'Maggie is an AI character with an AI voice',font=F(32,'Bold'),fill=(255,255,255),anchor='mm')
        proc.stdin.write(fr.tobytes()); fi+=1
if PHASE=='poses': json.dump(POSES,open(f'{M3D}/film4.json','w')); print('poses',len(POSES))
else: proc.stdin.close(); proc.wait(); print('frames',fi,'secs',round(fi/FPS,1))
