import numpy as np
from PIL import Image
from scipy import ndimage as N
C='/home/user/yuge-adventure/characters/'
im=np.array(Image.open(C+'sheets/three-quarter.webp').convert('RGB')).astype(float)
bg=(im.min(2)>232)&(im.max(2)-im.min(2)<16)
q,n=N.label(bg);e=set(q[0])|set(q[-1])|set(q[:,0])|set(q[:,-1]);e.discard(0);out=np.isin(q,list(e))
# enclosed white gaps between limbs are found by hand below if any
fg=~out;q,n=N.label(fg);s=N.sum(fg,q,range(n+1));s[0]=0;fg=q==s.argmax()
# soft edge: whiteness of rim pixels -> alpha
rim=N.binary_dilation(~fg,iterations=3)&fg;a=fg.astype(float);w=(255-im.min(2))/150;a[rim]=np.clip(w[rim],0,1)
d,(iy,ix)=N.distance_transform_edt(~(fg&~rim),return_indices=True);o=im.copy();b=rim&(a<1);o[b]=np.where(d[b][:,None]<5,im[iy,ix][b],im[b])
wh=N.binary_dilation(~fg,iterations=2)&fg
r=np.dstack([o,a*255]).clip(0,255).astype('uint8');r[a<.03]=0
Image.fromarray(r).save(C+'mita/turn-three-quarter.webp',quality=97,method=4)
