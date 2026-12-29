"""Arc's Horizon logo: every size of the icon, and the big background version.
The icon is the disc filled with Arc's own warm glow, on white. render_horizon.py <out dir>"""
import sys,numpy as np;from PIL import Image
R,CY,Q=46,137.84,78 # the disc, and the big circle whose edge cuts it
def glow(N=1024,seed=7):
    """a warm sky drawn from scratch: indigo to magenta to orange to gold, with grain"""
    y,x=np.mgrid[0:N,0:N]/N;t=.78*x+.62*y+.10*np.sin(3.1*y+1.7*x)+.05*np.sin(7*x-4*y);t=(t-t.min())/np.ptp(t);t=t+np.random.default_rng(seed).normal(0,.035,t.shape)
    P=[0,.30,.50,.64,.78,1];C=np.array([[20,12,52],[52,28,132],[150,34,104],[232,88,52],[252,184,84],[238,110,60]],float)
    return Image.fromarray(np.stack([np.interp(t,P,C[:,i]) for i in range(3)],-1).astype(np.uint8))
def path(g=8):
    def at(q): y=(R*R-2500-q*q+CY*CY)/(2*(CY-50));return (R*R-(y-50)**2)**.5,y
    (a,u),(b,v)=at(Q+g/2),at(Q-g/2);n='{:.2f}'.format
    return f'M{n(50-a)} {n(u)}A{R} {R} 0 1 1 {n(50+a)} {n(u)}A{Q+g/2:g} {Q+g/2:g} 0 0 0 {n(50-a)} {n(u)}ZM{n(50-b)} {n(v)}A{Q-g/2:g} {Q-g/2:g} 0 0 1 {n(50+b)} {n(v)}A{R} {R} 0 0 1 {n(50-b)} {n(v)}Z'
def icon(px,scale,g,art):
    N=px*max(4,2048//px);c=(np.arange(N)+.5)/N*100-50;X,Y=np.meshgrid(c,c);aa=lambda d:np.clip(d*N/100+.5,0,1)
    f=(np.abs(X)**5+np.abs(Y)**5)**.2;gx,gy=np.gradient(f,100/N,axis=1),np.gradient(f,100/N,axis=0);sd=(49.7-f)/(np.hypot(gx,gy)+1e-6);A=aa(sd)
    x,y=X/scale,Y/scale;m=aa((R-np.hypot(x,y))*scale)*aa((np.abs(np.hypot(x,y-(CY-50))-Q)-g/2)*scale)
    # the glow sits inside the disc, corner to corner, on a white tile
    n=round(N*scale*R/50);k=(N-n)//2;t=np.ones((N,N,3));t[k:k+n,k:k+n]=np.asarray(art.resize((n,n),Image.LANCZOS),float)/255
    m=m[...,None];im=((1-m)+t*m)**2.2*A[...,None]
    q=N//px;t=im.reshape(px,q,px,q,3).mean((1,3));a=A.reshape(px,q,px,q).mean((1,3));t=np.where(a[...,None]>0,t/np.maximum(a[...,None],1e-6),0)**(1/2.2)
    return Image.fromarray(np.dstack([np.rint(t*255),np.rint(a*255)]).astype(np.uint8))
if __name__=='__main__':
    o=sys.argv[1];art=glow()
    for k,a in dict(logo=(512,.74,8),icon128=(128,.76,8),mark=(168,.76,8),icon48=(48,.80,9),icon32=(32,.84,10),icon16=(16,.94,12)).items():icon(*a,art).save(f'{o}/{k}.png',optimize=True)
    for k,a in(('sunmask','fill="#fff"'),('sun','fill="#d0e9f3" fill-opacity=".065"'),('horizon','fill="#fff"')):open(f'{o}/{k}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path {a} d="{path()}"/></svg>')
