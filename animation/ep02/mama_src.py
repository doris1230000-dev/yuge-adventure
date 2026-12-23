# 咪搭媽咪 from the labelled character sheet: enlarge 3x, crisp the ink lines, cut out the paper
import numpy as np
from PIL import Image
from scipy import ndimage as N
C='/home/user/yuge-adventure/characters/'
im=Image.open(C+'sheets/cast.webp').convert('RGB').crop((335,82,620,585));Z=3
a=np.array(im.resize((im.width*Z,im.height*Z),Image.LANCZOS)).astype(float)
g0=N.gaussian_filter(a,(1.0,1.0,0))
o=g0.copy()
for _ in range(5): # shock filter: pushes blurry edges back into lines
    L=N.gaussian_filter(o.mean(2),1.4);gy,gx=np.gradient(L);gyy,gyx=np.gradient(gy);gxy,gxx=np.gradient(gx)
    s=np.tanh((gxx*gx**2+2*gxy*gx*gy+gyy*gy**2)/(gx**2+gy**2+4)*2.2)
    for c in range(3):
        u=o[...,c];dx=np.minimum(abs(u-np.roll(u,1,1)),abs(np.roll(u,-1,1)-u));dy=np.minimum(abs(u-np.roll(u,1,0)),abs(np.roll(u,-1,0)-u));o[...,c]=u-.35*s*np.hypot(dx,dy)
k=N.gaussian_filter(N.maximum_filter(np.clip((135-N.gaussian_filter(a.mean(2),1))/40,0,1),5),1.5)[...,None]
soft=a+.5*(a-N.gaussian_filter(a,(2.5,2.5,0)));o=(o*k+soft*(1-k)).clip(0,255)
np.save('mama3.npy',o.astype('uint8'));Image.fromarray(o.astype('uint8')).save('m.png');print(o.shape)
