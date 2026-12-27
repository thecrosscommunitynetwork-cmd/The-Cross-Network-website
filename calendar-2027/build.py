"""Build the 2027 calendar PDFs.  Usage: python3 build.py <folder of original photos>  (omit to reuse photos/)"""
import calendar, sys, subprocess, pathlib
from PIL import Image, ImageOps, ImageDraw, ImageFilter
H = pathlib.Path(__file__).resolve().parent
A = 216/153  # month photo incl. 3 mm bleed

# month: photo id, crop (x, y, width) as fractions, gamma lift, accent, caption
M = [
 ("caa4ad7c",(0,.035,1),1.4,"#3d4d73","Celtic cross at dusk"),
 ("c68dfe24",(0,.028,1),1,"#5b6470","Stone pillar on the corner"),
 ("7a94ed34",(0,0,1),1,"#1f3f72","Chapel, with the blue carpet laid"),
 ("701da821",(0,.02,1),1.1,"#3f6b3a","Through the door of the ruined church"),
 ("cccf0d00",(0,.09,1),1,"#5a6e1f","Moss and stone in the woods"),
 ("c3284598",(0,.03,1),1.08,"#b0246b","Colour in the tunnel"),
 ("7700633f",(0,.055,.965),1,"#27525a","Waiting for restoration"),
 ("2271cc70",(.30,0,.70),1,"#b4481f","Last light over the fields"),
 ("4be43671",(.165,.105,.835),1,"#1c6b4c","Cracking the code"),
 ("d93aef0b",(0,.03,1),1.08,"#7a5a1c","The house across the water"),
 ("073f814a",(.02,.06,.91),1,"#8a3a1e","Golborne Colliery, 1880\u20131989"),
 ("ba64dd94",(0,.03,1),1.05,"#6a2a30","Paper chains in the library"),
]
BANK = {(1,1):"New Year\u2019s Day",(3,26):"Good Friday",(3,29):"Easter Monday",(5,3):"Early May bank holiday",
 (5,31):"Spring bank holiday",(8,30):"Summer bank holiday",(12,25):"Christmas Day",(12,26):"Boxing Day",
 (12,27):"Bank holiday (Christmas)",(12,28):"Bank holiday (Boxing Day)"}
DAYS = {(1,25):"Burns Night",(1,27):"Holocaust Memorial Day",(2,6):"Lunar New Year",(2,9):"Shrove Tuesday",(2,14):"Valentine\u2019s Day",
 (3,1):"St David\u2019s Day",(3,7):"Mothering Sunday",(3,8):"International Women\u2019s Day",(3,10):"Eid al-Fitr*",(3,17):"St Patrick\u2019s Day",(3,22):"Holi",
 (3,28):"Easter Sunday<br>Clocks go forward",(4,14):"Vaisakhi",(4,22):"Passover<br>Earth Day",(4,23):"St George\u2019s Day",(5,16):"Eid al-Adha*",
 (6,1):"Volunteers\u2019 Week starts",(6,20):"Father\u2019s Day",(6,21):"Summer solstice",(9,21):"Peace Day",(10,2):"Rosh Hashanah",
 (10,10):"World Mental Health Day",(10,11):"Yom Kippur",(10,29):"Diwali",(10,31):"Halloween<br>Clocks go back",(11,5):"Bonfire Night",(11,11):"Armistice Day",
 (11,14):"Remembrance Sunday",(11,27):"Lancashire Day",(11,30):"St Andrew\u2019s Day",(12,5):"Volunteer Day",(12,24):"Christmas Eve",(12,31):"New Year\u2019s Eve"}

def load(folder, key):
    return ImageOps.exif_transpose(Image.open(next(folder.glob(key+"*")))).convert("RGB")

def photos(src):
    for i,(k,(fx,fy,fw),g,_,_) in enumerate(M,1):
        im = load(src,k)
        if k=="7700633f":  # blank the number plate
            dx,dy=400,1300
            mask=Image.new("L",im.size); ImageDraw.Draw(mask).polygon([(dx+x,dy+y) for x,y in [(124,92),(470,182),(469,281),(125,180)]],fill=255)
            im.paste(Image.new("RGB",im.size,(190,193,196)),mask=mask.filter(ImageFilter.GaussianBlur(1.5)))
        W,Hh=im.size; w=fw*W; h=w/A; x=fx*W; y=min(fy*Hh,Hh-h); assert y>=0,(k,y)
        im=im.crop(tuple(map(round,(x,y,x+w,y+h))))
        if g!=1: im=im.point([round(255*(v/255)**(1/g)) for v in range(256)]*3)
        im.save(H/f"photos/{i:02}.jpg",quality=93,subsampling=0); print(i,im.size,round(im.width/216*25.4),"dpi")
    im=load(src,"2271cc70"); w=im.height*216/303
    im.crop((round(.435*im.width),0,round(.435*im.width+w),im.height)).save(H/"photos/cover.jpg",quality=93,subsampling=0)

CSS = """
@font-face{font-family:YS;src:url(fonts/YoungSerif-Regular.ttf)}
@font-face{font-family:WS;src:url(fonts/WorkSans-Regular.ttf)}
@font-face{font-family:WS;font-weight:700;src:url(fonts/WorkSans-Bold.ttf)}
@page{size:calc(210mm + 2*var(--b)) calc(297mm + 2*var(--b));margin:0}
*{box-sizing:border-box;margin:0}body{font-family:WS;color:#1b1d20;-webkit-print-color-adjust:exact}
.p{position:relative;width:calc(210mm + 2*var(--b));height:calc(297mm + 2*var(--b));overflow:hidden;break-after:page}
.p:last-child{break-after:auto}
.in{position:absolute;left:var(--b);top:var(--b);width:210mm;height:297mm}
.ph{position:absolute;left:-3mm;top:-3mm;width:216mm;height:153mm;display:block}
.cov{position:absolute;left:-3mm;top:-3mm;width:216mm;height:303mm}
.m{position:absolute;left:12mm;right:12mm;top:155mm;bottom:9mm;display:flex;flex-direction:column}
.hd{display:flex;justify-content:space-between;align-items:baseline;height:17mm}
h2{font:400 36pt/1 YS;color:var(--a)}
.cap{font-size:10pt;color:#4a4e55}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th{height:6.5mm;font-size:8.5pt;font-weight:700;text-align:left;padding-left:2mm;color:#fff;background:var(--a)}
td{vertical-align:top;border:.25mm solid #c3c6cb;padding:1.3mm 1.5mm 0 2mm;font-size:13pt;line-height:1}
td.w{background:color-mix(in srgb,var(--a) 9%,white)}td.x{border-color:#e2e4e7;background:none}
td.b{color:var(--a);font-weight:700}
td small{display:block;font-size:7.3pt;line-height:1.18;margin-top:1mm;color:#3a3e44;font-weight:400}td.b small{color:var(--a);font-weight:700}
.ft{display:flex;justify-content:space-between;font-size:7.8pt;color:#4a4e55;margin-top:auto}
.shade{position:absolute;left:-3mm;right:-3mm;bottom:-3mm;height:135mm;background:linear-gradient(transparent,rgba(16,14,12,.72) 55%,rgba(16,14,12,.85))}
.y{position:absolute;left:14mm;top:17mm;font:400 128pt/.9 YS;color:#23201f;letter-spacing:-.02em}
.t{position:absolute;left:16mm;top:71mm;font:400 24pt/1.2 YS;color:#23201f}
.c{position:absolute;left:16mm;right:16mm;bottom:20mm;color:#fff}
.c b{display:block;font:400 36pt/1.1 YS}.c p{font-size:14pt;line-height:1.45;margin-top:5mm;max-width:130mm}
"""
def html(b):
    o=[f"<!doctype html><html lang=en-GB><meta charset=utf-8><title>The Cross Network 2027 calendar</title><style>:root{{--b:{b}mm}}{CSS}</style>",
     "<div class=p><div class=in><img class=cov src=photos/cover.jpg><div class=shade></div><div class=y>2027</div><div class=t>Community calendar</div>"
     "<div class=c><b>The Cross Network</b><p>Proceeds from this calendar go to supporting community benefits.</p></div></div></div>"]
    for i,(_,_,_,a,cap) in enumerate(M,1):
        rows=""
        for wk in calendar.Calendar(0).monthdayscalendar(2027,i):
            rows+=f"<tr style='height:{103.5/len(calendar.Calendar(0).monthdayscalendar(2027,i)):.2f}mm'>"
            for n,d in enumerate(wk):
                if not d: rows+="<td class=x></td>"; continue
                k=(i,d); note=BANK.get(k) or DAYS.get(k,"")
                rows+=f"<td class='{'w ' if n>4 else ''}{'b' if k in BANK else ''}'>{d}{f'<small>{note}</small>' if note else ''}</td>"
            rows+="</tr>"
        star="*Eid may move by a day with the moon." if i in(3,5) else ""
        o.append(f"<div class=p style='--a:{a}'><div class=in><img class=ph src=photos/{i:02}.jpg><div class=m><div class=hd><h2>{calendar.month_name[i]}</h2><span class=cap>{cap}</span></div>"
          f"<table><thead><tr>{''.join(f'<th>{x}</th>' for x in calendar.day_name)}</tr></thead><tbody>{rows}</tbody></table>"
          f"<div class=ft><span>The Cross Network 2027</span><span>{star}</span><span>Proceeds support community benefits</span></div></div></div></div>")
    return "".join(o)
JS="const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+process.argv[1]);await p.evaluate(()=>document.fonts.ready);await p.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true});await b.close()})()"
if len(sys.argv)>1: photos(pathlib.Path(sys.argv[1]))
for b,name in((0,"Cross-Network-Calendar-2027-A4.pdf"),(3,"Cross-Network-Calendar-2027-print-shop-3mm-bleed.pdf")):
    t=H/"_page.html"; t.write_text(html(b).replace("calc(210mm + 2*var(--b)) calc(297mm + 2*var(--b));margin",f"{210+2*b}mm {297+2*b}mm;margin"))
    subprocess.run(["node","-e",JS,str(t),str(H/name)],check=True); t.unlink()
