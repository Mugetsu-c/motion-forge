"""Run with motion-tools Python, from the project directory. preview | film | still seconds..."""
from pathlib import Path
import json, math, sys, subprocess, tempfile, functools, os
import numpy as np
import cv2 as cv
from PIL import Image, ImageFont, ImageDraw, ImageFilter, ImageChops
from PIL.ImageColor import getrgb

def word(i):
    return words[i]['start']

words=json.loads(Path('audio/voice-v1.words.json').read_text())['words']
C=dict(
    size=(1080,1920), fps=30, crf=18, preset='fast', rate=48000, workers=5,
    accent='#19D3B5', accent_dark='#0B8F7A', ink='#07212A', on_accent='#07212A',
    accent2='#FFD23F', soft='#9FE9DC', teal='#0487A4', white='#FFFFFF', red='#F73933',
    # Neutral surfaces and reconstructed photo colours stay as in v3.
    paper='#E1DED7', checks=('#CAC9C6','#ECEBE8'),
    wall=('#BC613C','#F99860'), plinth=('#E6CF8D','#776139'), glass='#FFF7DC',
    bezel=('#464646','#E4E2D9','#686763','#0D0D0F'),
    camera=('#09090A','#151520','#282844','#727294'), home_bar='#FFFEF9',
    fonts=('InterTight','Unbounded'), weight=(650,800), radius=22,
    assets={'source':2,'cutout':1,'loc1':1,'loc2':1,'loc3':1,'icon':1},
    beats=[0,1.45,5.30,8.20,11.90,14.80,17.20,20.50,22.70,27.30],
    title=(word(1),word(2)), fly=(1.45,1.78), phone=(1.60,2.15,3.38,5.30,5.62),
    crossed=[(word(4),'Фотограф','user'),(word(6),'Студия','studio')],
    shoot=word(10), clutter=word(13), dim=word(15), clear=8.06,
    steps=[(word(16),'ШАГ 1'),(word(24),'ШАГ 2')], step_hold=.56,
    erase=(word(18),10.20), tag=9.83, shrink=(word(20),11.07), card_width=.73,
    dock=(11.90,12.46), prompt_in=(12.48,12.89), typing=(12.87,14.17),
    lines=['Кружка на подиуме,','тёплый фон, жёсткий','солнечный свет'],
    marks=['подиуме','тёплый фон','солнечный свет'],
    cursor=(14.04,14.58), press=14.60, fan=14.80, delay=3, deal=.40,
    active=[14.8,word(30),word(31)], select=16.30, swipe=(16.40,16.87), fill=(16.62,17.20),
    unfold=(17.20,17.91), fold=(19.81,20.40), layer_times=[word(34),word(35),word(37)],
    wipe=(20.50,21.32,word(43),22.46), cta=22.70, wave_frames=17, pitch=12,
    cta_times=[word(44),word(45),word(47),word(48)], tilt=2.25,
    audio_db=-11.5, lufs=-14, tp=-2.2,
    heading=[('РЕКЛАМНЫЙ',158,410),('КАДР',183,579)], heading_width=936,
    write_in=23.105, phone_yaw=18, cross_in=(.28,.45), cross_exit=(.585,.825),
    boxes=[(38,136,310,599),(559,329,770,490),(37,649,210,1100)],
    step_shade=(8.23,9.22), shade_time=(.16,.18), tag_off=(11.76,12.00),
    board_lift=(12.53,12.94), button_on=(12.68,12.83), check_off=(16.61,16.83),
    cards=[(288,595,9),(792,603,-9),(540,1154,3)],
    lamp_off=(19.77,20.06), layer_labels=[
        ('Свет','light',0,450,526,207,137),('Тень','shadow',0,857,1410,169,119),
        ('Отражение','reflect',2,438,1596,228,116)],
    plane_yaw=-43, plane_roll=-6, plane_gap=190, focal=2250,
    fx_durations=dict(tick=.115,msg_in=.095,push=.34,scratch=.20,
                      twist=.38,skip=.51,whoosh=.32,data=.43),
    audio_bitrate='256k', encoder_threads=6, seed=415, tmpdir='/var/tmp/astra',
    cues=[(word(1),'tick'),(word(2),'msg_in'),(1.43,'whoosh'),(word(4),'tick'),
          (1.99,'scratch'),(2.29,'whoosh'),(word(6),'tick'),(2.83,'scratch'),(3.12,'whoosh'),
          (word(10),'msg_in'),(5.28,'whoosh'),(word(13),'tick'),(6.68,'tick'),(6.82,'tick'),
          (word(15),'push'),(8.31,'whoosh'),(word(16),'tick'),(word(18),'data'),(9.83,'msg_in'),
          (word(20),'whoosh'),(11.95,'whoosh'),(word(24),'tick'),(12.52,'msg_in'),
          (12.87,'typing'),(14.60,'push'),(14.8,'skip'),(15.0,'twist'),(word(30),'tick'),
          (word(31),'tick'),(16.3,'msg_in'),(16.4,'whoosh'),(16.88,'whoosh'),(17.22,'twist'),
          (word(34),'tick'),(word(35),'tick'),(word(37),'tick'),(20.03,'whoosh'),
          (20.55,'whoosh'),(word(42),'tick'),(word(43),'whoosh'),(22.70,'data'),(22.78,'riser'),
          (word(45),'msg_in'),(word(47),'tick'),(word(48),'tick')]
)
W,H=C['size']
FPS=C['fps']
L,K,B=C['accent'],C['ink'],C['white']
accent_rgb=getrgb(L)
sin,cos,rad=math.sin,math.cos,math.radians
cache=functools.lru_cache
cv.setNumThreads(1)
os.environ['TMPDIR']=C['tmpdir']

def clip(x): return min(1,max(0,x))
def lin(t,a,b): return clip((t-a)/(b-a))
def ease(t,a,b):
    u=lin(t,a,b)
    return u*u*(3-2*u)
def out(t,a,b): return 1-(1-lin(t,a,b))**3
def pop(t,start,d=.24):
    u=lin(t,start,start+d)-1
    return 1+2.6*u**3+1.6*u**2
def lerp(a,b,p): return a+(b-a)*p
def size(w,h): return max(1,round(w)),max(1,round(h))
def new(w,h,col=None): return Image.new('RGBA',size(w,h),col)
def rect(a): return (0,0,a.width-1,a.height-1)
def alpha(a,k):
    if k>=1: return a
    b=a.copy()
    b.putalpha(a.getchannel(3).point(lambda v:v*clip(k)))
    return b

@cache(None)
def asset(key):
    im=Image.open(f"assets/{key}/v{C['assets'][key]}.png")
    if im.mode=='RGBA':
        return im.crop(im.getchannel(3).point(lambda v:255 if v>127 else 0).getbbox())
    return im.resize((W,H),Image.Resampling.LANCZOS)

def scaled(a,w,h=None):
    shape=size(w,h or w*a.height/a.width)
    if shape==a.size:return a
    return a.resize(shape,Image.Resampling.BICUBIC if shape[0]>a.width*.55 else Image.Resampling.LANCZOS)

def put(bg,a,x,y,s=1,ang=0,k=1,shadow=0,blur=0,shadow_color=K):
    if s<=.005 or k<=0:return
    if s!=1:a=scaled(a,a.width*s)
    if ang:a=a.rotate(ang,Image.Resampling.BICUBIC,expand=True)
    if blur>=2:
        buf=cv.blur(np.asarray(a.convert('RGBa')),(int(blur)|1,1))
        a=Image.frombytes('RGBa',a.size,buf.tobytes()).convert('RGBA')
    x,y=round(x-a.width/2),round(y-a.height/2)
    if shadow:
        r=int(shadow)
        m=Image.new('L',(a.width+6*r,a.height+6*r))
        m.paste(a.getchannel(3),(3*r,3*r))
        m=m.filter(ImageFilter.GaussianBlur(r)).point(lambda v:v*.48*clip(k))
        bg.paste(shadow_color,(x-3*r,y-2*r,x-3*r+m.width,y-2*r+m.height),m)
    a=alpha(a,k)
    if bg.mode=='RGBA':bg.alpha_composite(a,(x,y))
    else:bg.paste(a,(x,y),a)
def rounded(a,r):
    a=a.convert('RGBA')
    m=Image.new('L',a.size)
    ImageDraw.Draw(m).rounded_rectangle(rect(a),r,255)
    a.putalpha(m)
    return a

@cache(None)
def font(px,weight=650,face=0):
    f=ImageFont.truetype('assets/fonts/'+C['fonts'][face]+'.ttf',px)
    f.set_variation_by_axes([weight])
    return f

@cache(100)
def label(st,px=50,col=K,weight=650,face=0):
    f=font(px,weight,face)
    x,y,w,h=f.getbbox(st)
    a=new(w-x+8,h-y+8)
    ImageDraw.Draw(a).text((4-x,4-y),st,col,font=f)
    return a

@cache(None)
def glyph(key,n=48,col=C['on_accent']):
    a=new(200,200)
    d=ImageDraw.Draw(a)
    if key=='star':
        for x,y,r in [(82,113,81),(153,42,36)]:
            d.polygon([(x+r*cos(i*math.pi/32)**3,y+r*sin(i*math.pi/32)**3) for i in range(64)],col)
    elif key=='camera':
        d.rounded_rectangle((8,48,192,176),23,col)
        d.rounded_rectangle((59,23,141,68),13,col)
        d.ellipse((57,65,143,151),L)
        d.ellipse((72,80,128,136),col)
    elif key=='user':
        d.ellipse((58,10,142,94),col)
        d.rounded_rectangle((22,106,178,185),37,col)
    elif key=='studio':
        d.polygon([(9,60),(135,16),(135,139),(9,97)],col)
        d.polygon([(148,59),(192,36),(192,121),(148,98)],col)
        d.line([(77,117),(77,176)],col,15)
        d.line([(32,177),(122,177)],col,15)
    elif key in ('light','dark'):
        d.ellipse((48,48,152,152),col)
        for i in range(8):
            u=math.pi*i/4
            d.line([(100+r*cos(u),100+r*sin(u)) for r in (68,98)],col,14)
        if key=='dark':d.line([(25,12),(185,180)],C['accent2'],36);d.line([(12,23),(174,191)],col,17)
    elif key=='shadow':
        d.ellipse((11,11,189,189),outline=col,width=16)
        d.pieslice((15,15,185,185),90,270,col)
    elif key=='reflect':
        for y,r in [(74,86),(127,69),(166,39)]: d.line([(100-r,y),(100+r,y)],col,20)
        d.pieslice((37,10,163,137),180,360,col)
    elif key=='focus':
        for x in [20,180]:
            for y in [20,180]:d.line([(x*.4+60,y),(x,y),(x,y*.4+60)],col,19)
        d.ellipse((69,69,131,131),col)
    elif key=='check':
        d.ellipse((1,1,198,198),L)
        d.line([(49,99),(87,139),(157,61)],col,22,joint='curve')
    elif key=='mouse':
        d.polygon([(20,9),(26,174),(67,139),(98,199),(140,177),(107,119),(173,113)],B)
        d.polygon([(31,33),(36,149),(71,119),(103,184),(126,172),(89,110),(146,105)],K)
    return scaled(a,n,n)

@cache(50)
def badge(st,key='star',px=48,fill=L):
    txt=label(st,px,C['on_accent'],680)
    h=round(px*1.92)
    a=new(txt.width+px+58,h)
    border=C['accent_dark'] if fill==L else None
    ImageDraw.Draw(a).rounded_rectangle(rect(a),C['radius'],fill,outline=border,width=2)
    put(a,glyph(key,px),23+px/2,h/2)
    put(a,txt,px+33+txt.width/2,h/2-1)
    return a

def corners(bg,box,u=1,length=38,th=5,color=L):
    if u<=0:return
    x,y,X,Y=box
    d=ImageDraw.Draw(bg)
    for a,i in [(x,1),(X,-1)]:
        for b,j in [(y,1),(Y,-1)]:
            a1,b1=a-i*17*(1-u),b-j*17*(1-u)
            pts=[(a1+i*length*u,b1),(a1,b1),(a1,b1+j*length*u)]
            if bg.mode=='RGB':d.line(pts,K,th+4)
            d.line(pts,color,th)

@cache(4)
def stage(light=False):
    y,x=np.mgrid[-1:1:480j,-1:1:270j]
    dust=np.random.default_rng(8).normal(0,.75,x.shape)
    if light:
        glow=np.exp(-1.65*((x+.45)**2+(y+.36)**2))
        z=np.array(getrgb(C['paper']))+glow[...,None]*29
    else:
        ink=np.array(getrgb(K))
        glow=.35*np.maximum(0,1-x*x-y*y)**2
        z=ink+glow[...,None]*(getrgb(C['teal'])-ink)
    return Image.fromarray((z+dust[...,None]).clip(0,255).astype('uint8')).resize((W,H))

def zoom(a,z=1,x=0,y=0):
    if z==1 and not x and not y:return a.copy()
    mat=np.float32([[z,0,(1-z)*W/2+x],[0,z,(1-z)*H/2+y]])
    return Image.fromarray(cv.warpAffine(np.asarray(a),mat,(W,H),borderMode=cv.BORDER_REFLECT_101))

@cache(None)
def checker():
    y,x=np.ogrid[:H,:W]
    colors=np.array([getrgb(c) for c in C['checks']],dtype='uint8')
    return Image.fromarray(colors[(x//52+y//52)%2])

@cache(None)
def wave_map(diag):
    p=C['pitch']
    y,x=np.mgrid[p/2:H:p,p/2:W:p]
    noise=np.random.default_rng(27).uniform(-1,1,x.shape)
    if diag: m=(H-y+.58*x)/(H+.58*W)
    else:m=np.hypot((x-575)*1.15,y-965)/1190
    return m+.014*np.sin(y*.024+x*.013)+noise*.021,noise
def wave(a,b,u,diag=False):
    if u<=0:return a
    if u>=1:return b
    p=C['pitch']
    field,n=wave_map(diag)
    diff=field-lerp(-.14,1.14,u)
    mask=Image.fromarray(cv.resize(np.uint8(diff<0)*255,(W,H),interpolation=cv.INTER_NEAREST))
    bg=Image.composite(b,a,mask)
    f=np.exp(-(diff/.060)**2)
    glow=Image.fromarray(cv.resize(np.uint8(f*125),(W,H)))
    bg.paste(C['accent_dark'],mask=glow)
    d=ImageDraw.Draw(bg,'RGBA')
    for j,i in np.argwhere(f>.018):
        v=f[j,i]**.6*(.79+.24*n[j,i])
        x,y=i*p+p//2,j*p+p//2
        r=round(1+4*v)
        d.ellipse((x-r,y-r,x+r,y+r),(*accent_rgb,int(min(255,360*v))))
        if v>.76:d.ellipse((x-2,y-2,x+2,y+2),C['soft'])
    return bg

def step(bg,t,idx):
    a,st=C['steps'][idx]
    u=pop(t,a-.055,.26)
    e=ease(t,a+C['step_hold'],a+C['step_hold']+.18)
    if u<=0 or e>=1:return
    txt=label(st,152,B,800,1)
    s=(.6+.4*u)*(1+.045*(t-a))*(1+.35*e)
    y=(382 if not idx else 306)+58*(1-u)-30*e
    put(bg,txt,540,y,s,2.5*(u-1),min(1,u*2)*(1-e),15)

def cut(t):
    v=lin(t,*C['erase'])
    p=ease(t,*C['shrink'])
    q=ease(t,*C['dock'])
    if v<1:
        bg=kitchen(t)
        if v>0:
            bg=wave(bg,checker(),v)
            put(bg,asset('cutout'),638,975,849/asset('cutout').width,k=out(v,0,.32))
    else:bg=stage().copy()
    if v>=1:
        w=round(W*(1-(1-C['card_width'])*p)+13*sin(4*(t-11))*p-47*q)
        h=round(H-p*925-263*q)
        cx,cy=540,960-p*50-215*q+9*p*sin(3*t)+107*q*(1-ease(t,*C['board_lift']))
        angle=3*p-3*q+sin(3*t)*p
        board=rounded(checker().crop(((W-w)//2,(H-h)//2,(W-w)//2+w,(H-h)//2+h)),round(p*40))
        put(bg,board,cx,cy,ang=angle,shadow=round(32*p))
    else:cx,cy,angle=540,960,0
    if v>=1:
        dx=98*(1-p)
        w=849-203*p-78*q+12*p*sin(t*4)
        put(bg,asset('cutout'),cx+dx,cy+15+49*p-45*q,w/asset('cutout').width,angle,shadow=round(12*p))
    u=pop(t,C['tag'])*(1-ease(t,*C['tag_off']))
    if u>0:
        x,y=729+29*p,414+156*p
        tipx,tipy=507-70*p,605+126*p
        d=ImageDraw.Draw(bg)
        guide=[(x,y),(lerp(x,tipx,u),lerp(y,tipy,u))]
        d.line(guide,K,9)
        d.line(guide,C['soft'],5)
        d.ellipse((tipx-13,tipy-13,tipx+13,tipy+13),L,K,4)
        put(bg,badge('Объект','focus'),x,y,u,-2*p,shadow=8,shadow_color=C['accent_dark'])
    a,b=C['step_shade']
    if t<b:
        shade=clip(min((t-a)/C['shade_time'][0],(b-t)/C['shade_time'][1]))
        bg.paste(K,(0,0,W,H),Image.new("L",(W,H),round(95*shade)))
    step(bg,t,0)
    step(bg,t,1)
    if t>=C['prompt_in'][0]:prompt(bg,t)
    return bg

def prompt(bg,t):
    u=out(t,*C['prompt_in'])
    cy=lerp(2000,1290,u)+4*sin(5*t)
    a=new(948,380,B)
    a=rounded(a,43)
    f=font(58,600)
    d=ImageDraw.Draw(a)
    n=sum(map(len,C['lines']))
    remaining=round(n*lin(t,*C['typing']))
    for j,st in enumerate(C['lines']):
        taken=min(len(st),remaining)
        y=31+75*j
        def xpos(i):return 43+f.getlength(st[:i])
        for mark in C['marks']:
            if mark in st:
                i=st.index(mark)
                if taken>i:
                    d.rounded_rectangle((xpos(i)-5,y-1,xpos(min(taken,i+len(mark)))+5,y+65),10,C['accent2'])
        # Fixed full-line shaping, reveal at cumulative advance.
        layer=new(900,76)
        ImageDraw.Draw(layer).text((0,53),st,C['on_accent'],font=f,anchor='ls')
        a.alpha_composite(layer.crop((0,0,round(xpos(taken)-43+2),76)),(43,y))
        if remaining<=len(st):
            if t<C['typing'][1] or sin(19*t)>0:d.line([(xpos(taken)+3,y+5),(xpos(taken)+3,y+59)],K,4)
            break
        remaining-=len(st)
    press=C['press']
    s=1-.13*ease(t,press-.065,press)+.13*pop(t,press,.16)
    button=C['accent_dark'] if s<1 else L
    put(a,badge('Создать','star',50,button),753,305,s,k=ease(t,*C['button_on']))
    put(bg,a,540,cy,shadow=21)
    u=out(t,*C['cursor'])
    if u:
        put(bg,glyph('mouse',99),lerp(1140,895,u),lerp(1730,1474,u)-90*sin(math.pi*u),s)
    flash=ease(t,press,press+.13)
    if flash:bg.paste(B,(0,0,W,H),Image.new('L',(W,H),int(248*flash)))

@cache(12)
def card(i,on):
    a=rounded(new(464,564,B),26)
    d=ImageDraw.Draw(a)
    if on:d.rounded_rectangle(rect(a),26,outline=L,width=8)
    photo=asset('loc'+str(i+1))
    put(a,rounded(scaled(photo.crop((0,480,1080,1560)),428),14),232,232)
    st=label('Место '+str(i+1),42,C['on_accent'] if on else K,740)
    if on:d.rounded_rectangle((16,470,st.width+40,539),12,L)
    put(a,st,28+st.width/2,504)
    for j in range(3):
        x=271+64*j
        if i==j:d.rounded_rectangle((x-32,472,x+32,536),9,L)
        thumb=asset('loc'+str(j+1)).crop((0,480,1080,1560))
        put(a,rounded(scaled(thumb,53),6),x,504)
    return a

def fan(t):
    bg=stage(True).copy()
    if t<C['fan']+.10:
        bg=Image.blend(cut(C['fan']-.01),bg,out(t,C['fan'],C['fan']+.10))
    active=sum(t>=a for a in C['active'])-1
    p=ease(t,*C['fill'])
    for i,(x,y,ang) in enumerate(C['cards']):
        start=C['fan']+C['delay']*i/FPS
        u=out(t,start,start+C['deal'])
        if u<=0:continue
        on=active==i
        e=lin(t,C['swipe'][0]+i*.072,C['swipe'][1]+i*.072)**2 if i<2 else 0
        if e>=1:continue
        phase=4*(t-C['fan'])+i
        x=lerp(821,x+7*sin(phase),u)-1330*e
        y=lerp(1402,y+10*cos(phase),u)-130*sin(math.pi*u)-160*e
        ang=lerp(-22+16*i,ang+2*sin(phase),u)+26*e
        s=u*(.965+.045*(pop(t,C['active'][i],.16) if on else 0))
        if i==2:
            x=lerp(x,540,p)
            y=lerp(y,960,p)
            ang*=1-p
            s*=1+.052*sin(math.pi*ease(t,C['select'],C['select']+.33))
        if i==2 and p>0:
            w,h=size(lerp(428*s,W,p),lerp(428*s,H,p))
            top=round(lerp(480,0,p))
            photo=asset('loc3').crop((0,top,W,round(lerp(1560,H,p))))
            tile=rounded(scaled(photo,w,h),round(14*(1-p)))
            if p<.22:put(bg,card(i,on),x,y,s,ang,1-p/.22,shadow=24)
            put(bg,tile,x-50*sin(rad(ang))*(1-p),y-50*s*(1-p),ang=ang,shadow=round(20*p*(1-p)))
        else:
            put(bg,card(i,on),x,y,s,ang,shadow=25,blur=int(90*e**.6+23*(1-u)))
        if i==2 and t>=C['select']:
            k=pop(t,C['select'],.2)*(1-ease(t,*C['check_off']))
            put(bg,glyph('check',114),x+163,y-205,k,shadow=9)
    return bg

def kitchen(t):
    u=1-ease(t,C['phone'][-1],C['erase'][0])
    return zoom(asset('source'),1+.044*u,-13*u,20*u)

def frame(i):
    t=i/FPS
    b=C['beats']
    if t<b[3]:return opening(t)
    if t<b[5]:return cut(t)
    if t<b[6]:return fan(t)
    if t<b[7]:return layers(t)
    if t<b[8]:return compare(t)
    return cta(t)

def render_range(cmd,lo,hi):
    from concurrent.futures import ThreadPoolExecutor
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc, ThreadPoolExecutor(C['workers']) as pool:
        for start in range(lo,hi,10):
            for im in pool.map(frame,range(start,min(start+10,hi))):
                assert im.size==(W,H) and im.mode=='RGB'
                proc.stdin.write(im.tobytes())
            if (start-lo)%60==0:print('frame',start,flush=True)
        proc.stdin.close()
        if proc.wait():raise RuntimeError('Encoding failed')

def sheet(video,frames,cols,w,tag,offset=0):
    h=round(w*H/W)
    canvas=Image.new('RGB',(cols*w,math.ceil(len(frames)/cols)*(h+23)),K)
    d=ImageDraw.Draw(canvas)
    cap=cv.VideoCapture(str(video))
    f=0
    for j,k in enumerate(frames):
        while f<k:
            assert cap.grab()
            f+=1
        ok,a=cap.read()
        assert ok
        f+=1
        x,y=j%cols*w,j//cols*(h+23)
        img=cv.resize(a,(w,h),interpolation=cv.INTER_AREA)
        canvas.paste(Image.fromarray(cv.cvtColor(img,cv.COLOR_BGR2RGB)),(x,y))
        d.text((x+7,y+h+1),f'{(k+offset)/FPS:05.2f}   #{k+offset}',L,font=font(15))
    cap.release()
    with video.with_name(video.stem+tag+'.jpg').open('xb') as fp:canvas.save(fp,'JPEG',quality=94)

def render(preview):
    sys.path.insert(0,str(Path.cwd()))
    from audio.mix import mix
    b=C['beats']
    lo,hi=[round(t*FPS) for t in ((b[3],b[6]) if preview else (0,b[-1]))]
    assert hi-lo==(270 if preview else 819)
    for n in range(1,1000):
        name=('preview-hard'+('' if n==1 else f'-v{n}')) if preview else f'film-v{n}'
        if not list(Path('runs').glob(name+'.*')) and not list(Path('runs').glob(name+'-sheet.*')):break
    video=Path('runs')/(name+'.mp4')
    with tempfile.TemporaryDirectory(dir=os.environ['TMPDIR']) as tmp:
        wav=Path(tmp)/'mix.wav'
        mix(C,wav)
        path=Path(tmp)/'work.mp4'
        cmd=['ffmpeg','-v','error','-n','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}',
             '-framerate',str(FPS),'-i','pipe:0','-ss',str(lo/FPS),'-t',str((hi-lo)/FPS),'-i',str(wav),
             '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709',
             '-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-threads',str(C['encoder_threads']),
             '-crf',str(C['crf']),'-preset',C['preset'],'-c:a','aac','-b:a',C['audio_bitrate'],'-ar',str(C['rate']),
             '-movflags','+faststart',str(path)]
        render_range(cmd,lo,hi)
        import shutil
        with video.open('xb') as fp,path.open('rb') as src:shutil.copyfileobj(src,fp)
    print(video,flush=True)
    sheet(video,range(0,hi-lo,6 if preview else 15),9 if preview else 11,180,'-sheet',lo)
    if not preview:
        boundaries=[math.ceil(t*FPS) for t in b[1:-1]]
        sheet(video,[k+j for k in boundaries for j in (-1,0,1)],6,270,'-edges')
        sheet(video,range(0,hi,6),14,126,'-dense')
    subprocess.run(['ffprobe','-v','error','-show_entries',
        'stream=codec_name,width,height,pix_fmt,avg_frame_rate,nb_frames,sample_rate,duration',str(video)],check=True)
    result=subprocess.run(['ffmpeg','-nostats','-i',str(video),'-vn','-af','ebur128=peak=true',
        '-f','null','-'],stderr=subprocess.PIPE,check=True)
    print(result.stderr.decode().split('Summary:')[-1])

def main():
    if sys.argv[1]=='still':
        for t in sys.argv[2:]:
            with tempfile.NamedTemporaryFile(dir=os.environ['TMPDIR'],suffix='.jpg',delete=False) as f:
                frame(round(float(t)*FPS)).save(f,'JPEG',quality=96)
                print(t,f.name)
    else:
        assert sys.argv[1] in ('preview','film')
        render(sys.argv[1]=='preview')


def warp(bg,im,quad,k=1):
    w,h=im.size
    src=np.float32([[0,0],[w,0],[w,h],[0,h]])
    mat=cv.getPerspectiveTransform(src,np.float32(quad))
    if im.mode=='RGB':im=im.convert('RGBA')
    a=Image.fromarray(cv.warpPerspective(np.asarray(im),mat,(W,H)))
    bg.paste(a,mask=a.getchannel(3).point(lambda v:v*k))

def plane(x,y,w,h,yaw=0,roll=0):
    a,b=rad(yaw),rad(roll)
    pts=[]
    for u,v in [(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]:
        z=1/(1-u*sin(a)/C['focal'])
        pts.append((x+(u*cos(a)*cos(b)-v*sin(b))*z,y+(v*cos(b)+u*cos(a)*sin(b))*z))
    return np.float32(pts)

@cache(None)
def phone():
    a=new(W+66,H+66)
    d=ImageDraw.Draw(a)
    for i,col in zip((0,4,10,16),C['bezel']):
        d.rounded_rectangle((i,i,a.width-i-1,a.height-i-1),139-i,col)
    put(a,rounded(kitchen(C['phone'][-1]),107),a.width/2,a.height/2)
    island,lens,inner,glint=C['camera']
    d.rounded_rectangle((427,54,719,131),39,island)
    d.ellipse((651,68,699,116),lens)
    d.ellipse((661,77,684,99),inner)
    d.ellipse((671,80,680,88),glint)
    d.rounded_rectangle((394,1904,752,1917),7,C['home_bar'])
    return a

@cache(None)
def vignette():
    y,x=np.mgrid[-1:1:480j,-1:1:270j]
    return Image.fromarray(np.uint8(np.minimum(245,(x*x+y*y)*176+35))).resize((W,H))

def hook(t):
    bg=zoom(asset('loc3'),1+.046*t)
    grad=Image.linear_gradient('L').resize((W,H)).point(lambda v:max(0,134-v*1.25))
    bg.paste(K,mask=grad)
    for j,(st,px,y) in enumerate(C['heading']):
        u=pop(t,C['title'][j]-.08,.255)
        a=label(st,px,B,800,0)
        s=min(1,C['heading_width']/a.width)*(.85+.15*u)
        put(bg,a,57+a.width*s/2,y+64*(1-u),s,k=u*1.5,shadow=12)
    chip=badge('Кадр полностью сгенерирован','star',41)
    u=pop(t,C['title'][1],.25)
    put(bg,chip,62+chip.width/2-45*(1-u),276,u,shadow=8,shadow_color=C['accent_dark'])
    return bg

def opening(t):
    a,b=C['fly']
    begin,end,focus,go,stop=C['phone']
    if t<a:return hook(t)
    if t<stop:
        bg=stage().copy()
        p=out(t,a,b)
        if t<b+.75:
            e=ease(t,b,b+.75)
            w=W*(1-.48*p-.21*e)
            final=Image.blend(hook(a),zoom(asset('loc3'),1+.046*a),out(t,a,a+.19))
            quad=plane(540+302*p+470*e,960-104*p,w,w*H/W,C['phone_yaw']*p,6*p)
            warp(bg,rounded(final,round(p*42)),quad,1-.38*p-.62*e)
        u=out(t,begin,end)
        z=ease(t,go,stop)
        focus_u=ease(t,focus,focus+.77)
        if u>0:
            v=sin((t-2.1)*2)
            x=lerp(-375,540+v*26,u)
            y=1037+16*sin(2.6*t)-28*focus_u
            w=lerp(550,685,u)+52*focus_u+v*11
            w=lerp(w,W,z)
            quad=plane(lerp(x,540,z),lerp(y,960,z),w*phone().width/W,w*phone().height/W,
                       (-14+18*focus_u+3*v)*(1-z),(-5+7*focus_u+2*v)*(1-z))
            warp(bg,phone(),quad)
            if z>.64:
                # Keep the display and scene registered as the bezel dissolves.
                inner=plane(lerp(x,540,z),lerp(y,960,z),w,w*H/W,
                            (-14+18*focus_u+3*v)*(1-z),(-5+7*focus_u+2*v)*(1-z))
                warp(bg,kitchen(stop),inner,ease(z,.64,1))
        for j,(start,st,key) in enumerate(C['crossed']):
            u=pop(t,start)
            e=lin(t,start+C['cross_exit'][0],start+C['cross_exit'][1])**2
            if u<=0 or e>=1:continue
            chip=badge(st,key,63)
            f=out(t,start+C['cross_in'][0],start+C['cross_in'][1])
            im=new(chip.width+80,chip.height+55)
            put(im,chip,im.width/2,im.height/2)
            if f>0:
                d=ImageDraw.Draw(im)
                for col,th in [(B,23),(C['red'],13)]:
                    d.line([(15,im.height*.78),(15+f*(im.width-30),im.height*(.78-.56*f))],col,th)
            direction=1 if j else -1
            put(bg,im,540+direction*(117+884*e),412+24*v+62*(1-u),u,
                -direction*(4+12*e),shadow=12,blur=round(e*80),shadow_color=C['accent_dark'])
        u=pop(t,C['shoot'])*(1-ease(t,go-.12,go+.09))
        if u>0:put(bg,badge('Съёмка','camera',52),522+20*sin(t*3),291,u,-2,shadow=11,shadow_color=C['accent_dark'])
        return bg
    bg=kitchen(t)
    s=C['clutter']
    if s<=t<C['dim']+.05:
        z=1-ease(t,C['dim']-.16,C['dim']+.05)
        for i,box in enumerate(C['boxes']):
            u=out(t,s+i*.14,s+i*.14+.14)*z
            corners(bg,box,u,42,6,C['accent2'])
        u=pop(t,s)*z
        put(bg,badge('Лишнее в кадре','focus',47,C['accent2']),617,272,u,shadow=9,shadow_color=C['accent_dark'])
    if t>C['dim']-.06:
        u=out(t,C['dim']-.06,C['dim']+.07)*(1-ease(t,C['clear']-.035,C['clear']+.14))
        bg.paste(K,mask=vignette().point(lambda v:v*u*(.76+.24*cos((t-C['dim']-.07)*14))))
        put(bg,badge('Плохой свет','dark',55,C['accent2']),540,350+10*sin(t*6),pop(t,C['dim']-.04)*u,shadow=12,shadow_color=C['accent_dark'])
    return bg

@cache(None)
def plates():
    # Rebuild the strip behind the product from the unobstructed wall and plinth.
    photo=asset('loc3')
    y,x=np.mgrid[:H,:W].astype('float32')
    u=x/W
    v=y/H
    matte=new(W,H)
    cup=scaled(asset('cutout'),855,842)
    put(matte,cup,596,1129)
    mask=cv.dilate(np.asarray(matte.getchannel(3)),cv.getStructuringElement(cv.MORPH_ELLIPSE,(67,67)))
    mask=Image.fromarray(mask).filter(ImageFilter.GaussianBlur(14))
    ramp=np.clip((y-300-x*.53)/100+.5,0,1)[...,None]
    dark,light=map(getrgb,C['wall'])
    wall=(1-ramp)*dark+ramp*light
    cyl=(((x-538)/532)**2+((y-1464)/212)**2<=1)[...,None]
    left,right=[np.array(getrgb(c)) for c in C['plinth']]
    gold=left-(left-right)*u[...,None]
    patch=Image.fromarray(np.uint8(np.where(cyl,gold,wall)))
    back=Image.composite(patch,photo,mask)
    # The object plane carries the relit colour through the silhouette.
    matte.paste(Image.blend(matte.convert('RGB'),photo,.68),(0,0),matte.getchannel(3))
    glass=new(W,H,(*getrgb(C['glass']),22))
    glass.alpha_composite(matte)
    contrast=back.point(lambda c:(c-115)*1.45+115)
    shine=(np.exp(-((y-324-x*.52)/108)**2)*.44+
           np.exp(-((y-1590)/158)**2)*.87+
           np.exp(-((x-188)/230)**2)*.08)
    lighting=contrast.convert('RGBA')
    lighting.putalpha(Image.fromarray(np.uint8(np.clip(shine+.007,0,.94)*255)))
    return (back,glass,lighting),matte

def layers(t):
    p=ease(t,*C['unfold'])*(1-ease(t,*C['fold']))
    if p<.002:return zoom(asset('loc3'),1+max(0,t-C['fold'][1])*.032)
    bg=stage().copy()
    # Project each plane independently, then project its callout with the same homography.
    mats=[]
    base=np.float32([[0,0],[W,0],[W,H],[0,H]])
    planes,matte=plates()
    for j,im in enumerate(planes):
        dx=1-j
        x=550+dx*(C['plane_gap']+17*sin(2.82*t))+13*cos(t*2.7)
        y=932-dx*159+23*sin(2.5*t+j*.45)
        w=620-42*max(0,dx)+15*cos(3*t)
        quad=plane(x,y,w,w*H/W,C['plane_yaw']+5*sin(2*t),C['plane_roll']+1.5*cos(2*t))
        quad=base+(quad-base)*p
        mats.append(cv.getPerspectiveTransform(base,quad))
        warp(bg,im,quad,1 if j<2 else p)
        d=ImageDraw.Draw(bg,'RGBA')
        pts=[tuple(pt) for pt in quad]
        d.line(pts+[pts[0]],(*accent_rgb,round(p*(135 if j==2 else 207))),3,joint='curve')
        for xx,yy in pts:d.rectangle((xx-5,yy-5,xx+5,yy+5),L)
    product_quad=cv.perspectiveTransform(base[None],mats[1])[0]
    warp(bg,matte,product_quad,.91*p)
    if p<.30:
        warp(bg,asset('loc3'),product_quad,1-ease(p,.02,.30))
    for j,(st,icon,layer,xx,yy,bw,bh) in enumerate(C['layer_labels']):
        u=pop(t,C['layer_times'][j],.22)*(1-ease(t,C['lamp_off'][0]+.045*j,C['lamp_off'][1]+.04*j))
        if u<=0:continue
        pt=cv.perspectiveTransform(np.float32([[[xx,yy]]]),mats[layer])[0,0]
        x,y=map(float,pt)
        x=max(bw/2+35,min(W-bw/2-35,x))
        y=min(y,1560 if j==2 else 1370)
        a=badge(st,icon,46)
        cx=max(65+a.width/2,min(W-98-a.width/2,x))
        cy=max(289,min(1424,y-bh/2-74 if j!=1 else y+bh/2+70))
        corners(bg,(x-bw/2,y-bh/2,x+bw/2,y+bh/2),u,31,5)
        put(bg,a,cx,cy,u,shadow=11,shadow_color=C['accent_dark'])
    return bg

@cache(None)
def registered():
    # Inverse registration in native 941x1672 pixels. Pin rim, coffee, foot and handle.
    # Redistribute the residual at the margins so all samples stay inside the photo.
    y,x=np.mgrid[:H,:W].astype('float32')
    xx=x*941/W
    yy=y*1672/H
    ox=np.interp(yy[:,0],[0,617,760,855,1100,1349,1672],[0,17,35,28,37,43,0])[:,None]
    Oy=np.interp(yy[:,0],[0,617,724,851,1100,1349,1672],[0,489,598,722,966,1210,1672])[:,None]
    X=xx+ox*np.minimum(1,(941-xx)/71)
    # compensate the slightly different slope of the photographed rim
    Y=Oy+np.clip((xx-420)*(-.050),-15,13)*np.exp(-((yy-780)/230)**2)
    return Image.fromarray(cv.remap(np.asarray(asset('source')),np.float32(X*W/941),
                         np.float32(Y*H/1672),cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE))

def compare(t):
    start,mid,end,off=C['wipe']
    a=out(t,start,mid)
    b=ease(t,end,off)
    z=1.0032+.029*(t-start)
    bg=zoom(asset('loc3'),z)
    if b==1:return bg
    x=round(1160-636*a-640*b+23*sin((t-start)*5))
    k=max(0,min(W,x))
    if k:
        src=zoom(registered(),z)
        bg.paste(src.crop((0,0,k,H)),(0,0))
    if -65<x<W+65:
        d=ImageDraw.Draw(bg)
        d.line([(x,0),(x,H)],L,6)
        y=1070+30*sin(4*t)
        d.ellipse((x-60,y-60,x+60,y+60),L)
        for s in [-1,1]:
            d.line([(x+11*s,y-19),(x+31*s,y),(x+11*s,y+19)],C['on_accent'],9,joint='curve')
    for i,(st,key) in enumerate([('Было','camera'),('Стало','star')]):
        u=pop(t,start+.06+.12*i)*(1-ease(t,end+.02+.21*i,end+.24+.22*i))
        chip=badge(st,key,50)
        put(bg,chip,200 if i==0 else 875,301+7*sin(4*t),u,shadow=10,shadow_color=C['accent_dark'])
    return bg

def end_card(t):
    bg=stage().copy()
    d=ImageDraw.Draw(bg,'RGBA')
    # Receding echoes of the diagonal dot front.
    for i in range(0,W,17):
        for j in range(0,380,17):
            for side in [0,1]:
                x,y=(i,j) if side==0 else (W-i,H-j)
                a=int(85*math.exp(-((i*.42+j-130+34*sin(2*t+i/315))/117)**2))
                if a>2:d.ellipse((x,y,x+4,y+4),(*accent_rgb,a))
    start,key,comments,last=C['cta_times']
    dt=t-start
    v=sin(dt*2.28)
    dy=10*v
    icon=asset('icon')
    put(bg,icon,540+13*sin(2*dt),488+20*sin(2.8*dt),(.349+.01*v)*pop(t,start,.42),
        9+6*sin(dt*2.32),shadow=26)
    u=pop(t,C["write_in"],.225)
    put(bg,label('Напиши',113,B,720),540,802+dy+53*(1-u),u)
    u=pop(t,key-.05,.28)
    if u>0:
        panel=new(962,374)
        d=ImageDraw.Draw(panel)
        d.rounded_rectangle((45,45,916,328),23,L,outline=C['accent_dark'],width=2)
        put(panel,label('КАДР',204,C['on_accent'],800,1),481,192)
        corners(panel,(21,21,940,352),ease(t,key,key+.14)*(1-ease(t,key+.54,key+.83)),53,6)
        put(bg,panel,540-340*(1-u),1046+dy,u*(1+.008*v),C['tilt'],shadow=19,shadow_color=C['accent_dark'])
    for j,(st,a,px) in enumerate([('в комментариях —',comments-.12,76),('пришлю промпт целиком',last-.08,72)]):
        u=out(t,a,a+.30)
        put(bg,label(st,px,C['soft'],610),540,1308+100*j+dy+32*(1-u),k=u)
    return bg

def cta(t):
    u=lin(t,C['cta'],C['cta']+C['wave_frames']/FPS)
    bg=end_card(t)
    return wave(compare(t),bg,u,True) if u<1 else bg

if __name__=='__main__':main()
