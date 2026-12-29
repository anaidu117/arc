"""Arc's background pictures for every look but the default: the same warm-sky glow as the logo, in each look's own colours.
render_looks.py <core.js> <out dir>. Writes <id>.jpg (1600x1200) and <id>-s.jpg (300x400)."""
import re,sys,numpy as np;from PIL import Image
core,out=sys.argv[1:3];h=lambda c:np.array([int(c[i:i+2],16) for i in(1,3,5)],float)
def glow(P,w,H,seed):
    r=np.random.default_rng(seed);a=r.uniform(-1,1,6);y,x=np.mgrid[0:H,0:w].astype(float);y/=H;x/=w
    t=(.78+.18*a[0])*x+(.62-.3*a[1])*y+.11*np.sin((3+a[2])*y+2*x+3*a[3])+.05*np.sin((6+a[4])*x-4*y+3*a[5]);t=(t-t.min())/np.ptp(t);t=t+r.normal(0,.03,t.shape)
    return Image.fromarray(np.clip(np.stack([np.interp(t,[0,.28,.5,.68,.85,1],P[:,i]) for i in range(3)],-1),0,255).astype(np.uint8))
n=0
for i,m in enumerate(re.finditer(r"id: '(\w+)', name: '[^']+', art: 1, leaf: '(#\w+)', to: '(#\w+)', ink: '(#\w+)', dk: '(#\w+)'",open(core).read())):
    if m[1]=='corona': continue
    leaf,to,ink,dk=map(h,m.groups()[1:]);P=np.array([ink*.8,ink*.45+dk*.55,dk,dk*.35+to*.65,leaf,to]);n+=1
    glow(P,1600,1200,40+i).save(f'{out}/{m[1]}.jpg',quality=88,optimize=True);glow(P,300,400,40+i).save(f'{out}/{m[1]}-s.jpg',quality=88,optimize=True)
assert n==10,n
