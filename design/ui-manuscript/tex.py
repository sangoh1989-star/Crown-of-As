import numpy as np,sys
from PIL import Image,ImageFilter,ImageDraw
R=sys.argv[1]; U=R+'/assets/ui/'; O=R+'/assets/folio/'; rng=np.random.default_rng(7)
def noise(h,w,cy,cx=None):
    cx=cx or cy; g=rng.random((max(2,int(cy)),max(2,int(cx)))).astype('f4'); return np.asarray(Image.fromarray(g).resize((w,h),3))
def fbm(h,w,b=4,o=5,ax=1.0):
    s=np.zeros((h,w),'f4');a=1;t=0
    for i in range(o): s+=a*noise(h,w,b*2**i*h/max(h,w)+1,b*ax*2**i*w/max(h,w)+1);t+=a;a*=.55
    s/=t; return (s-s.mean())/s.std()
def load(f,s=None):
    im=Image.open(U+f).convert('RGB'); im=im.resize(s,1) if s else im; return np.asarray(im).astype('f4')/255
def sat(a,k): l=a@np.array([.3,.59,.11],'f4'); return l[...,None]+(a-l[...,None])*k
def save(a,f,q=88):
    a=np.clip(a,0,1); im=Image.fromarray((a*255).astype('u1'));
    im.save(O+f,quality=q) if f.endswith('jpg') else im.save(O+f,optimize=True)
def blur(m,r): return np.asarray(Image.fromarray((np.clip(m,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype('f4')/255
def sdf(h,w,m,rad,amp,b):  # 안쪽이 양수인 울퉁불퉁한 네모
    y,x=np.mgrid[0:h,0:w].astype('f4'); qx=np.abs(x-w/2+.5)-(w/2-m-rad); qy=np.abs(y-h/2+.5)-(h/2-m-rad)
    d=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-rad
    return -(d)+amp*fbm(h,w,b,4)
def rgba(c,a): return np.dstack([c,a])
def emboss(hm,k):
    gy,gx=np.gradient(hm); return (-gy*1.0-gx*.55)*k
par=load('aged_parchment.jpg')
# 1 송아지지
v=sat(par,.70)*np.array([1.03,1.02,1.03]); v=v*.80+.20*np.array([.905,.855,.745]); 
v*=1+.018*fbm(1024,1024,6,5)[...,None]+.010*fbm(1024,1024,60,3,.25)[...,None]
m=np.asarray(Image.fromarray((np.clip(v,0,1)*255).astype('u1')).resize((800,800),1));m=np.concatenate([m,m[:,::-1]],1);m=np.concatenate([m,m[::-1]],0);Image.fromarray(m).save(O+'vellum.jpg',quality=82)
# 2 찢긴 종잇장 9-slice — 칸 비율에 맞춘 세 장
def leaf(name,h,w,oy):
    d=sdf(h,w,14,5,1.0,26*max(h,w)/300); a=np.clip(d/1.4+.5,0,1); V=np.concatenate([v,v[:,::-1]],1); c=np.clip(V[oy:oy+h,120:120+w]*1.075+.012,0,1)
    rim=np.exp(-np.clip(d,0,99)/3.2); wide=np.exp(-np.clip(d,0,99)/15); c=c*(1-.50*rim[...,None]*np.array([.62,.85,1.1]))*(1-.13*wide[...,None]*np.array([.6,.9,1.2]))
    c=c+np.clip(emboss(blur(a,1.1),1.6),-.25,.12)[...,None]*rim[...,None]
    sh=np.roll(blur(a,4.5),3,0)*.42; A=a+(1-a)*sh; C=(c*a[...,None]+np.array([.13,.07,.03])*((1-a)*sh)[...,None])/np.maximum(A,1e-3)[...,None]
    q=Image.fromarray((np.clip(rgba(C,A),0,1)*255).astype('u1')); q.save(O+name,quality=88,method=6)
leaf('leaf.webp',420,520,300); leaf('leaf_wide.webp',150,640,40); leaf('leaf_strip.webp',92,760,820)
# 3 바느질한 가죽 단추
def leather(name,base,mul,thread,h=132,w=360):
    t=sat(load(base,(900,900))[100:100+h,60:60+w],.75)*np.array(mul)
    d=sdf(h,w,7,9,.4,30); a=np.clip(d/1.3+.5,0,1); g=fbm(h,w,70,3); hm=1-np.exp(-np.clip(d,0,60)/5)
    c=t*(1+.07*g[...,None])*(1+np.clip(emboss(hm,2.4),-.5,.6)[...,None]); wear=np.exp(-np.abs(d-3)/1.7)*np.clip(.55+.5*fbm(h,w,22,4),0,1); c=c+wear[...,None]*np.array([.20,.135,.08])
    c*=(1-.35*np.exp(-np.clip(d,0,60)/1.6))[...,None]
    im=Image.new('L',(w*4,h*4),0);dr=ImageDraw.Draw(im);hole=Image.new('L',(w*4,h*4),0);dh=ImageDraw.Draw(hole);m=17
    def seam(x0,y0,x1,y1):
        L=max(abs(x1-x0),abs(y1-y0));n=int(L//9);
        for i in range(n):
            f=lambda q:(x0+(x1-x0)*q/n,y0+(y1-y0)*q/n); p,q=f(i+.22),f(i+.80); j=rng.normal(0,.35,2)
            dr.line([(p[0]*4+j[0]*4,p[1]*4+j[1]*4),(q[0]*4,q[1]*4)],fill=255,width=7)
            for z in(p,q): dh.ellipse([z[0]*4-6,z[1]*4-6,z[0]*4+6,z[1]*4+6],fill=255)
    seam(m+4,m,w-m-4,m);seam(m+4,h-m,w-m-4,h-m);seam(m,m+4,m,h-m-4);seam(w-m,m+4,w-m,h-m-4)
    s=np.asarray(im.resize((w,h),1)).astype('f4')/255; ho=np.asarray(hole.resize((w,h),1)).astype('f4')/255
    groove=blur(np.minimum(1,s*1.0+ho),2.2); c*=(1-.55*groove)[...,None]; c*=(1-.5*np.roll(s,1,0)*(1-s))[...,None]; c=c*(1-.88*s[...,None])+np.array(thread)*.88*s[...,None]*(1+.3*emboss(s,1.0))[...,None]
    sh=np.roll(blur(a,3),2,0)*.5;A=a+(1-a)*sh;C=(c*a[...,None])/np.maximum(A,1e-3)[...,None];save(rgba(C,A),name)
leather('leather.png','saddle_leather.jpg',[.66,.62,.60],[.74,.62,.44]); leather('leather_wine.png','saddle_leather.jpg',[.80,.36,.36],[.80,.66,.44]); 
leather('leather_strip.png','saddle_leather.jpg',[.66,.62,.60],[.74,.62,.44],92,760); leather('leather_wine_strip.png','saddle_leather.jpg',[.80,.36,.36],[.80,.66,.44],92,760)
# 4 참나무
wd=load('cedar_wood.jpg'); l=wd@np.array([.3,.59,.11],'f4'); l=(l-l.mean())/l.std(); g=fbm(1024,1024,90,4,.05); oak=np.array([.215,.150,.098])*(1+.20*l+.13*g)[...,None]; oak*=(1+.10*fbm(1024,1024,4,3))[...,None]; m=np.asarray(Image.fromarray((np.clip(oak,0,1)*255).astype('u1')).resize((800,800),1));m=np.concatenate([m,m[:,::-1]],1);m=np.concatenate([m,m[::-1]],0);Image.fromarray(m).save(O+'oak.jpg',quality=84)
# 5 참나무 판 9-slice (깎은 모서리 + 황동 못)
def panel(name,h,w,nails,mul=1.0):
    d=sdf(h,w,6,3,.28,30);a=np.clip(d/1.2+.5,0,1);c=oak[300:300+h,200:200+w]*mul*1.15
    prof=np.clip(d/7,0,1)-.9*np.exp(-((d-12)/1.7)**2); c=c*(1+np.clip(emboss(prof,2.6),-.6,.9)[...,None]); c*=np.where(d>13,.78,1.12)[...,None]
    worn=np.exp(-np.abs(d-7.5)/2.0)*np.clip(.35+.55*fbm(h,w,26,4),0,1);c+=worn[...,None]*np.array([.17,.115,.065]); c*=(1-.55*np.exp(-((d-12)/1.4)**2))[...,None]
    if nails:
        y,x=np.mgrid[0:h,0:w].astype('f4')
        for cx,cy in((19,19),(w-20,19),(19,h-20),(w-20,h-20)):
            r=np.hypot(x-cx,y-cy);m=np.clip(4.6-r,0,1);n=np.clip(1-(r/4.6)**2,0,1)**.5; li=.45+.55*np.clip((-(y-cy)*.7-(x-cx)*.45)/4.6+.35*n,0,1.2); sd=np.exp(-np.clip(r-4,0,9)/2)*.6;c*=(1-sd*(r>4))[...,None];c=c*(1-m[...,None])+(np.array([.60,.45,.25])*li[...,None]+(np.exp(-((x-cx+1.5)**2+(y-cy+1.7)**2)/1.6)*.4)[...,None])*m[...,None]
    sh=np.roll(blur(a,3.5),3,0)*.6;A=a+(1-a)*sh;save(rgba(c*a[...,None]/np.maximum(A,1e-3)[...,None],A),name)
panel('oak_panel.png',104,640,True,1.12)
# 6 벼린 쇠 게이지 테
h,w=64,240;d=sdf(h,w,4,13,.25,34);a=np.clip(d/1.2+.5,0,1);hole=np.clip((d-10)/1.2+.5,0,1);g=fbm(h,w,30,4);prof=1-((np.clip(d,0,10)-5)/5)**2
c=np.array([.33,.29,.245])*(1+.20*g)[...,None]*(1+np.clip(emboss(np.sqrt(np.clip(prof,0,1)),1.5),-.6,1.1))[...,None];c+=(np.clip(fbm(h,w,18,3)-.7,0,1)*.10)[...,None]*np.array([1,.55,.25])
ins=np.exp(-np.clip(d-10,0,30)/5)*hole*.62; ma=a*(1-hole); A=np.maximum(ma,ins);C=np.where((ma>ins)[...,None],c,0);save(rgba(C,A),'gauge.png')
# 7 안료 채움 (가로 이음)
def pig(name,col,hi):
    h,w=48,512;f=fbm(h,w,10,5,1.0);f=(f+f[:,::-1])/1.4;b=fbm(h,w,120,3,.12);y=np.linspace(0,1,h)[:,None];li=.78+.50*np.exp(-((y-.28)/.16)**2)-.38*np.clip(y-.55,0,1)*2
    c=np.array(col)*((1+.09*f+.08*b)*li)[...,None]+np.array(hi)*(np.clip(f-1.0,0,2)*.05)[...,None];save(c,name,90)
pig('fill_blood.jpg',[.52,.115,.085],[.9,.4,.25]);pig('fill_mana.jpg',[.155,.275,.40],[.5,.7,.8]);pig('fill_gold.jpg',[.62,.43,.17],[.95,.8,.45])
# 8 펜으로 그은 붉은 줄
W_,H_=900,40;im=Image.new('L',(W_*3,H_*3),0);dr=ImageDraw.Draw(im);k=fbm(8,W_,20,4)[3]
def stroke(pts,wid):
    for (x,y),wd_ in zip(pts,wid): dr.ellipse([x*3-wd_*1.5,y*3-wd_*1.5,x*3+wd_*1.5,y*3+wd_*1.5],fill=255)
xs=np.arange(46,W_-6,.4);stroke([(x,20+.5*k[int(x)%W_]) for x in xs],[max(.45,(1.9*(1-(x-46)/(W_-46))**.7+.18*k[int(x)%W_])) for x in xs])
xs=np.arange(60,430,.4);stroke([(x,25+.4*k[int(x*1.7)%W_]) for x in xs],[max(.3,1.0*(1-(x-60)/370)) for x in xs])
t=np.arange(0,1,.0015)
for sx,sy,sg in((26,20,1),(26,20,-1)): stroke([(sx+19*np.cos(6.6*q)*(1-q*.75)+q*4,sy+sg*13*np.sin(6.6*q)*(1-q*.72)) for q in t],[.7+1.7*np.sin(q*9.4)**2*(1-q*.4) for q in t])
dr.polygon([(26*3,12*3),(32*3,20*3),(26*3,28*3),(20*3,20*3)],fill=255)
s=np.asarray(im.resize((W_,H_),1)).astype('f4')/255; s*=np.clip(.86+.16*fbm(H_,W_,60,3),.35,1);save(rgba(np.ones((H_,W_,3))*np.array([.47,.125,.085]),s),'rubric.png')
