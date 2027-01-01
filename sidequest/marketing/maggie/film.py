import math, wave, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from piper import PiperVoice
W,H,FPS=1080,1920,30
RED=(179,38,30); CREAM=(255,248,236); INK=(28,28,32); BLUE=(29,95,180)
F=lambda s,w='ExtraBold': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', s)
EMO=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109)
def emoji(ch,size):
    im=Image.new('RGBA',(150,150),(0,0,0,0)); ImageDraw.Draw(im).text((75,75),ch,font=EMO,embedded_color=True,anchor='mm')
    im=im.crop(im.getbbox()); return im.resize((size,int(size*im.height/im.width)),Image.LANCZOS)

# Maggie sprite (remove stray lettering above the cap)
mg=Image.open('maggie_cut.png').convert('RGBA'); a=np.array(mg)
a[:int(0.035*a.shape[0]), int(0.55*a.shape[1]):int(0.65*a.shape[1]), 3]=0
al=a[:,:,3].astype(np.float32); a[:,:,3]=np.clip((al-70)*1.5,0,255).astype(np.uint8)
mg=Image.fromarray(a); mg=mg.crop(mg.getbbox()); mg=mg.resize((760,int(760*mg.height/mg.width)),Image.LANCZOS)
badge=Image.open('../../pyezip/1.png').convert('RGB').resize((900,900),Image.LANCZOS)
bm=Image.new('L',(900,900),0); ImageDraw.Draw(bm).ellipse((6,6,894,894),fill=255); badge.putalpha(bm)

SCENES=[
 dict(say="Hiya! I'm Maggie the Magpie. The Magpye Map is so much more than a map.",
      title="More than a map", sub="Meet Maggie 👋", bg=((255,236,220),(255,214,196)), cards=[]),
 dict(say="We're building heritage roots across Wigan. Stories, places and memories, shared by our community.",
      title="Building heritage roots", sub="Stories · Places · Memories", bg=((228,240,255),(205,226,250)), cards=[('🏛️','Heritage'),('📖','Stories'),('🗺️','Places')]),
 dict(say="And it's backed by business. We build websites, make custom apparel, and offer business support.",
      title="Backed by business", sub="Real services for local people", bg=((236,248,240),(208,236,218)), cards=[('💻','Websites'),('👕','Apparel'),('🤝','Business support')]),
 dict(say="Every job gives back, funding community projects like mental health support and art therapy sessions.",
      title="Business that gives back", sub="Your support funds our projects", bg=((250,236,248),(238,214,240)), cards=[('💚','Mental health'),('🎨','Art therapy'),('🌱','Community')]),
 dict(say="Come and explore. It's free to join, at the Magpye Map dot co dot U K.",
      title="Explore for free", sub="themagpyemap.co.uk", bg=((255,248,236),(255,232,214)), cards=[], badge=True),
]
voice=PiperVoice.load('../voices/en_GB-cori-medium.onnx')
audio=[]; SR=None
for i,s in enumerate(SCENES):
    with wave.open(f'vo{i}.wav','wb') as w: voice.synthesize_wav(s['say'],w)
    with wave.open(f'vo{i}.wav') as w: SR=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)
    pad=np.zeros(int(SR*0.5),np.int16); x=np.concatenate([pad,x,np.zeros(int(SR*0.9),np.int16)])
    s['dur']=len(x)/SR; s['x']=x; audio.append(x)
full=np.concatenate(audio)
with wave.open('voice_all.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(full.tobytes())
env=np.abs(full.astype(np.float32)); hop=SR//FPS
loud=np.array([env[i*hop:(i+1)*hop].mean() if i*hop<len(env) else 0 for i in range(int(len(full)/hop)+2)]); loud=np.clip(loud/ (loud.max()+1),0,1)

def grad(c1,c2):
    t=np.linspace(0,1,H)[:,None,None]; g=(np.array(c1)*(1-t)+np.array(c2)*t).astype(np.uint8); return Image.fromarray(np.repeat(g,W,1),'RGB')
def ease(t): t=max(0,min(1,t)); return 1-(1-t)**3
def centred(d,y,txt,font,fill):
    d.text((W//2,y),txt,font=font,fill=fill,anchor='mm')

proc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','voice_all.wav',
    '-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart','maggie_what_we_do.mp4'],stdin=subprocess.PIPE)
fi=0; label_f=F(34,'Bold'); tf=F(84); sf=F(46,'SemiBold'); cf=F(44,'Bold')
for si,s in enumerate(SCENES):
    bg=grad(*s['bg']); n=int(s['dur']*FPS)
    for k in range(n):
        t=k/FPS; fr=bg.copy(); d=ImageDraw.Draw(fr)
        # soft dotted map-trail
        for j in range(14):
            px=80+j*70; py=int(1130+60*math.sin(j*0.7+t*1.5)); d.ellipse((px-6,py-6,px+6,py+6),fill=(*RED,))
        # title + subtitle slide in
        e=ease(t/0.6); y0=int(250-120*(1-e))
        centred(d,y0,s['title'],tf,INK); centred(d,y0+95,s['sub'].replace('👋',''),sf,RED)
        if '👋' in s['sub']:
            wv=emoji('👋',70).rotate(15*math.sin(t*8),resample=Image.BICUBIC,expand=True); tw=d.textlength(s['sub'].replace('👋',''),font=sf)
            fr.paste(wv,(int(W/2+tw/2+10),y0+60),wv)
        # Maggie: flies in on scene 1, then bobs; bounces with her voice
        L=loud[min(fi,len(loud)-1)]
        if s.get('badge'):
            be=ease((t-0.2)/0.8); sz=int(820*(0.3+0.7*be))
            if sz>10:
                b=badge.resize((sz,sz),Image.LANCZOS); fr.paste(b,(W//2-sz//2,940-sz//2+40),b)
            mx,my,ms=W//2+250,1500,0.55
        else:
            fx=ease(t/1.2) if si==0 else 1
            mx=int(-500+(W//2+500)*fx) if si==0 else W//2; my=930; ms=1.0
        bob=12*math.sin(t*4.2); squash=1+0.06*L
        sp=mg.resize((int(mg.width*ms*squash),int(mg.height*ms/squash)),Image.BICUBIC).rotate(4*math.sin(t*2.1)+(-6*L),resample=Image.BICUBIC,expand=True)
        fr.paste(sp,(int(mx-sp.width/2),int(my-sp.height/2+bob-18*L)),sp)
        # cards pop in one by one
        for ci,(ic,txt) in enumerate(s['cards']):
            ce=ease((t-0.6-ci*0.4)/0.35)
            if ce<=0: continue
            cw,ch=320,230; cx=W//2+(ci-1)*350; cy=1470
            card=Image.new('RGBA',(cw,ch),(0,0,0,0)); cd=ImageDraw.Draw(card)
            cd.rounded_rectangle((0,0,cw-1,ch-1),36,fill=(255,255,255,240),outline=(*RED,255),width=5)
            ico=emoji(ic,96); card.paste(ico,(cw//2-ico.width//2,26),ico)
            fsz=44 if len(txt)<12 else 34; cd.text((cw//2,180),txt,font=F(fsz,'Bold'),fill=INK,anchor='mm')
            sc=0.6+0.4*ce; card=card.resize((int(cw*sc),int(ch*sc)),Image.BICUBIC)
            fr.paste(card,(int(cx-card.width/2),int(cy-card.height/2)),card)
        # caption of what Maggie is saying
        words=s['say'].split(); lines=[]; cur=''
        for w_ in words:
            if d.textlength(cur+' '+w_,font=F(38,'SemiBold'))>940: lines.append(cur); cur=w_
            else: cur=(cur+' '+w_).strip()
        lines.append(cur)
        ytop=1660; d.rounded_rectangle((50,ytop-14,W-50,ytop+len(lines)*48+10),24,fill=(0,0,0,0) if False else (255,255,255))
        for li,ln in enumerate(lines): centred(d,ytop+20+li*48,ln,F(38,'SemiBold'),INK)
        # always-on AI label
        d.rounded_rectangle((60,1830,W-60,1895),20,fill=RED)
        centred(d,1862,'Maggie is an AI character with an AI voice',F(32,'Bold'),(255,255,255))
        proc.stdin.write(fr.tobytes()); fi+=1
proc.stdin.close(); proc.wait(); print('frames',fi,'secs',round(fi/FPS,1))
