import sys,glob,os;sys.path.insert(0,'..')
from grade import grade
from PIL import Image,ImageFilter
from multiprocessing import Pool
import numpy as np
S='/home/user/crown-of-as/assets/';D='new/assets/'
def job(f):
    im=grade(Image.open(S+f).convert('RGB'));a=np.asarray(im).astype('f')/255
    h,w=a.shape[:2];y,x=np.mgrid[0:h,0:w];v=((x/w-.5)**2*1.5+(y/h-.46)**2*1.5)
    g=a.mean(2,keepdims=True);a=g+(a-g)*.86                      # 채도를 눌러 유화 같은 무게
    a=a*np.array([1.03,1.0,.95])                                  # 등불빛
    a=a*(1.1-np.clip(v*1.15,0,.62))[...,None]                     # 가장자리를 어둠에 묻는다
    Image.fromarray((a.clip(0,1)*255).astype('uint8')).save(D+f,quality=90)
if __name__=='__main__':
    fs=[os.path.relpath(p,S) for d in ('characters','combat','scenes') for p in glob.glob(S+d+'/*.jpg')]
    if len(sys.argv)>1: fs=[f for f in fs if any(k in f for k in sys.argv[1].split(','))]
    with Pool(4) as p: p.map(job,fs)
    print(len(fs))
