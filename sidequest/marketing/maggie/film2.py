import math, wave, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
from piper import PiperVoice
import puppet as P
W,H,FPS=1080,1920,30
RED=(179,38,30); INK=(28,28,32)
F=lambda s,w='ExtraBold': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', s)
EMO=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109)
_em={}
def emoji(ch,size):
    if (ch,size) in _em: return _em[(ch,size)]
    im=Image.new('RGBA',(150,150),(0,0,0,0)); ImageDraw.Draw(im).text((75,75),ch,font=EMO,embedded_color=True,anchor='mm')
    im=im.crop(im.getbbox()); im=im.resize((size,int(size*im.height/im.width)),Image.LANCZOS); _em[(ch,size)]=im; return im
badge=Image.open('../../pyezip/1.png').convert('RGB').resize((760,760),Image.LANCZOS)
bm=Image.new('L',(760,760),0); ImageDraw.Draw(bm).ellipse((5,5,755,755),fill=255); badge.putalpha(bm)
# each scene: what she says, on-screen title, cards, and her acting
SCENES=[
 dict(say="Hiya! Yes, you! I'm Maggie the Magpie.", title="Hiya! 👋", sub="I'm Maggie the Magpie", bg=((255,236,220),(255,210,190)), act='wave'),
 dict(say="Fancy a little secret? The Magpye Map isn't just a map.", title="Psst… a secret", sub="We're more than a map", bg=((255,244,214),(255,226,170)), act='lean'),
 dict(say="We're building heritage roots across Wigan. Stories, places and memories, shared by people like you.", title="Heritage roots", sub="Shared by people like you", bg=((228,240,255),(200,224,250)), act='talk', cards=[('🏛️','Heritage'),('📖','Stories'),('🗺️','Places')]),
 dict(say="And here's the clever bit. It's all backed by business. Websites, custom apparel, and business support.", title="The clever bit", sub="Backed by business", bg=((236,248,240),(204,234,214)), act='talk', cards=[('💻','Websites'),('👕','Apparel'),('🤝','Business support')]),
 dict(say="Every job gives something back, funding mental health support and art therapy sessions.", title="Business that gives back", sub="Every job helps our projects", bg=((250,236,248),(236,210,240)), act='talk', cards=[('💚','Mental health'),('🎨','Art therapy'),('🌱','Community')]),
 dict(say="So go on, tap the link and come and explore with me. It's free!", title="Come and explore!", sub="themagpyemap.co.uk", bg=((255,248,236),(255,228,206)), act='hop', badge=True),
]
voice=P and PiperVoice.load('../voices/en_GB-cori-medium.onnx')
parts=[];SR=22050
for i,s in enumerate(SCENES):
    with wave.open(f'v2_{i}.wav','wb') as w: voice.synthesize_wav(s['say'],w)
    with wave.open(f'v2_{i}.wav') as w: SR=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)
    x=np.concatenate([np.zeros(int(SR*0.35),np.int16),x,np.zeros(int(SR*0.8),np.int16)]); s['dur']=len(x)/SR; parts.append(x)
full=np.concatenate(parts)
with wave.open('voice2.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(full.tobytes())
hop=SR//FPS; n=len(full)//hop+2
rms=np.array([np.sqrt(np.mean(full[i*hop:(i+1)*hop].astype(np.float32)**2)) if i*hop<len(full) else 0 for i in range(n)])
rms=rms/(np.percentile(rms[rms>0],95)+1)
mouth=np.zeros(n); m=0
for i,v in enumerate(rms):
    tgt=min(1,max(0,(v-0.08)*1.6)); m+= (tgt-m)*(0.7 if tgt>m else 0.45); mouth[i]=m
def grad(c1,c2):
    t=np.linspace(0,1,H)[:,None,None]; g=(np.array(c1)*(1-t)+np.array(c2)*t).astype(np.uint8); return Image.fromarray(np.repeat(g,W,1),'RGB')
def ease(t): t=max(0,min(1,t)); return 1-(1-t)**3
proc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','voice2.wav',
    '-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart','maggie_talks.mp4'],stdin=subprocess.PIPE)
fi=0; tf=F(88); sf=F(46,'SemiBold'); cap=F(38,'SemiBold')
blinks=set(); t=0
for b in np.arange(1.2, 60, 2.9): blinks.update(range(int(b*FPS),int(b*FPS)+4))
for si,s in enumerate(SCENES):
    bg=grad(*s['bg']); n_=int(s['dur']*FPS)
    for k in range(n_):
        t=k/FPS; T=fi/FPS; fr=bg.copy(); d=ImageDraw.Draw(fr)
        e=ease(t/0.5); y0=int(240-110*(1-e))
        title=s['title'].replace('👋','').strip(); d.text((W//2,y0),title,font=tf,fill=INK,anchor='mm')
        if '👋' in s['title']:
            tw=d.textlength(title,font=tf); wv=emoji('👋',90).rotate(18*math.sin(T*9),resample=Image.BICUBIC,expand=True); fr.paste(wv,(int(W/2+tw/2+16),y0-55),wv)
        d.text((W//2,y0+95),s['sub'],font=sf,fill=RED,anchor='mm')
        # --- Maggie's acting ---
        mo=mouth[min(fi,len(mouth)-1)]; flap=4*math.sin(T*5.5)
        lw,rw=flap,-flap; scale=0.82; cx,cy=W//2,960; tilt=3*math.sin(T*1.7); hopy=0
        if s['act']=='wave': rw= 9+9*math.sin(T*10); lw=3*math.sin(T*4)
        if s['act']=='lean':  # leans in close to the viewer, then back
            z=math.sin(math.pi*min(1,t/s['dur'])); scale=0.82+0.22*z; cy=960+60*z; tilt=-6*z
        if s['act']=='hop':
            hopy=-abs(math.sin(T*5))*60 if t<2.2 else 0; rw=6+6*math.sin(T*8)
            scale=0.6; cx,cy=W//2+260,1380
        if s.get('cards'): cy=900
        if si==0: cx=int(-400+(W//2+400)*ease(t/1.0)); tilt+=10*(1-ease(t/1.0))
        sp=P.pose(mouth=mo, lwing=lw, rwing=rw, blink=fi in blinks or (s['act']=='hop' and 2.6<t<3.0))
        bounce=1+0.035*mo
        sp=sp.resize((int(sp.width*scale*bounce*1.0),int(sp.height*scale/bounce*1.0)),Image.BICUBIC).rotate(tilt,resample=Image.BICUBIC,expand=True)
        if s.get('badge'):
            be=ease((t-0.2)/0.7); sz=int(760*(0.3+0.7*be))
            if sz>10: b=badge.resize((sz,sz),Image.LANCZOS); fr.paste(b,(W//2-sz//2-40,800-sz//2),b)
        fr.paste(sp,(int(cx-sp.width/2),int(cy-sp.height/2+hopy)),sp)
        for ci,(ic,txt) in enumerate(s.get('cards',[])):
            ce=ease((t-0.6-ci*0.45)/0.35)
            if ce<=0: continue
            cw,ch=320,230; card=Image.new('RGBA',(cw,ch),(0,0,0,0)); cd=ImageDraw.Draw(card)
            cd.rounded_rectangle((0,0,cw-1,ch-1),36,fill=(255,255,255,240),outline=(*RED,255),width=5)
            ico=emoji(ic,96); card.paste(ico,(cw//2-ico.width//2,26),ico)
            cd.text((cw//2,180),txt,font=F(44 if len(txt)<12 else 34,'Bold'),fill=INK,anchor='mm')
            sc_=0.6+0.4*ce; card=card.resize((int(cw*sc_),int(ch*sc_)),Image.BICUBIC)
            fr.paste(card,(int(W//2+(ci-1)*350-card.width/2),int(1450-card.height/2)),card)
        words=s['say'].split(); lines=[]; cur=''
        for w_ in words:
            if d.textlength(cur+' '+w_,font=cap)>930: lines.append(cur); cur=w_
            else: cur=(cur+' '+w_).strip()
        lines.append(cur); yt=1650
        d.rounded_rectangle((50,yt-14,W-50,yt+len(lines)*48+10),24,fill=(255,255,255))
        for li,ln in enumerate(lines): d.text((W//2,yt+20+li*48),ln,font=cap,fill=INK,anchor='mm')
        d.rounded_rectangle((60,1830,W-60,1895),20,fill=RED)
        d.text((W//2,1862),'Maggie is an AI character with an AI voice',font=F(32,'Bold'),fill=(255,255,255),anchor='mm')
        proc.stdin.write(fr.tobytes()); fi+=1
proc.stdin.close(); proc.wait(); print('frames',fi,'secs',round(fi/FPS,1))
