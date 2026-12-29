import numpy as np,sys
from PIL import Image,ImageFilter
def box(a,r):
    for ax in (0,1):
        p=[(0,0)]*3;p[ax]=(r+1,r);c=np.cumsum(np.pad(a.astype(np.float64),p,'edge'),ax);n=c.shape[ax]
        a=(np.take(c,range(2*r+1,n),ax)-np.take(c,range(0,n-2*r-1),ax))/(2*r+1)
    return a.astype(np.float32)
def guided(a,r,e):
    g=a.mean(2,keepdims=True); mg=box(g,r);ma=box(a,r);v=box(g*g,r)-mg*mg;c=box(g*a,r)-mg*ma;k=c/(v+e);b=ma-k*mg;return box(k,r)*g+box(b,r)
def grade(im):
    w,h=im.size;m=int(w*.022);im=im.convert('RGB').crop((m,m,w-m,h-m)).resize((w,h),Image.LANCZOS)
    a=np.asarray(im).astype(np.float32)/255
    s=.55*a+.45*guided(a,2,.0008); big=guided(s,22,.01)
    a=s+.18*(s-big)                      # 붓 결을 눕히고 덩어리 명암을 세운다
    L=a.mean(2,keepdims=True).clip(0,1)
    a=a*(1+.24*np.exp(-((L-.38)/.24)**2)) # 중간 밝기를 들어 올려 실사 조명처럼
    L=a.mean(2,keepdims=True).clip(0,1)
    sh=(1-L)**3; hi=np.clip((L-.35)/.5,0,1)
    a=a+sh*np.array([-.012,.0,.022])+hi*np.array([.022,.008,-.012])
    a=np.clip((a-.018)/.96,0,1); a=a*a*(3-2*a)*.15+a*.85
    g=a.mean(2,keepdims=True); a=g+(a-g)*.92
    b=box(np.clip(a-.62,0,1).astype(np.float32),18); a=1-(1-a.clip(0,1))*(1-b*.5)
    o=Image.fromarray((a.clip(0,1)*255).astype('uint8'));return o.filter(ImageFilter.UnsharpMask(1.4,35,2))
if __name__=='__main__':
    A='/home/user/crown-of-as/assets/';fs=['characters/human_might.jpg','characters/elf_might.jpg','characters/dwarf_might.jpg','combat/mercenary.jpg','combat/lizardman.jpg']
    H=560;t=[]
    for f in fs:
        im=Image.open(A+f).convert('RGB');g=grade(im);w=int(im.width*H/im.height);t.append((im.resize((w,H),Image.LANCZOS),g.resize((w,H),Image.LANCZOS)))
    W=Image.new('RGB',(sum(x[0].width for x in t)+10*(len(t)-1),H*2+10));x=0
    for o,g in t: W.paste(o,(x,0));W.paste(g,(x,H+10));x+=o.width+10
    W.save(sys.argv[1],quality=92);print(W.size)
