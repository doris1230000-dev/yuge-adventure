# three-quarter turns for Mita: 16 steps from front (0) to ~40deg yaw toward +x. Same formulas live in engine.js (wh / wt).
import json,numpy as np
from PIL import Image
from scipy import ndimage as N
R=json.load(open('rig/rig.json'));A0=8.5*np.pi/180;CX,CY,HA,HB=156,146,131,101;NL=16
def disp(px,py,t):
    q=(px-CX)*np.cos(A0)+(py-CY)*np.sin(A0);v=-(px-CX)*np.sin(A0)+(py-CY)*np.cos(A0)
    a=HA*np.clip(1-np.abs(v/HB)**2.4,1e-4,1)**(1/2.4);u=q/a
    d=t*.38*a*np.clip(1-u*u,0,1)+t*7*np.exp(-((q+8)/34)**2-((v-36)/26)**2)
    return d*np.cos(A0),d*np.sin(A0)
def dt(px,py,t):   # dress: gentler, constant along the body
    a=np.interp(py,[222,300,420],[58,64,124]);u=(px-146)/a;return t*.20*np.minimum(a,72)*np.clip(1-u*u,0,1),0*px
def warp(im,box,f,t):
    a=np.array(im.convert('RGBA')).astype(float);al=a[...,3:]/255;a[...,:3]*=al;h,w=a.shape[:2];s=w/box[2]
    Y,X=np.mgrid[:h,:w].astype(float);gx=X/s+box[0];gy=Y/s+box[1];sx,sy=gx.copy(),gy.copy()
    for _ in range(14):dx,dy=f(sx,sy,t);sx=gx-dx;sy=gy-dy
    c=[(sy-box[1])*s,(sx-box[0])*s];o=np.dstack([N.map_coordinates(a[...,i],c,order=1,mode='constant') for i in range(4)])
    m=np.maximum(o[...,3:]/255,1e-3);o[...,:3]/=m;return Image.fromarray(o.clip(0,255).astype('uint8'))
if __name__=='__main__':
    h=Image.open('rig/mita_head.png').convert('RGBA');a=np.array(h).astype(float);H,W=a.shape[:2]
    # ear-pink left on the skull edge -> fur
    al=a[...,3]>128;Y,X=np.mgrid[:H,:W];r=a[...,:3];pink=((r[...,0]-r[...,1]>62)|(r.min(2)>168))&(Y<H*.46)&(abs(X-W*.5)>W*.17)&(N.distance_transform_edt(al)<26);pink=N.binary_dilation(pink,iterations=2)&al
    idx=N.distance_transform_edt(pink|~al,return_indices=True)[1];fill=r[idx[0],idx[1]];a[...,:3][pink]=N.gaussian_filter(fill,(1,1,0))[pink]
    # skull outline back over the patched edge
    e=N.distance_transform_edt(np.pad(al,1))[1:-1,1:-1];rim=pink&(e<4.5)&(X>W*.5);a[...,:3][rim]=(92,62,44)
    h=Image.fromarray(a.clip(0,255).astype('uint8'))
    tor=Image.open('rig/mita_torso.png')
    for i in range(1,NL+1):
        t=i/NL;warp(h,R['mita']['head'],disp,t).save(f'rig/mita_head_{i}.png');warp(tor,R['mita']['torso'],dt,t).save(f'rig/mita_torso_{i}.png')
    if 1:
        m=np.array(Image.open('rig/mita_head.png'))[...,3]>128;m=N.binary_opening(m,np.ones((9,9)))
        ys,xs=np.nonzero(m);x=xs/2+2;y=ys/2+40;q=(x-CX)*np.cos(A0)+(y-CY)*np.sin(A0);v=-(x-CX)*np.sin(A0)+(y-CY)*np.cos(A0)
        for k in range(-100,101,20):
            z=q[abs(v-k)<1]
            if len(z):print(k,round(z.min()),round(z.max()),'model',round(HA*max(0,1-abs(k/HB)**2.4)**(1/2.4)))
        print('v range',v.min(),v.max())
