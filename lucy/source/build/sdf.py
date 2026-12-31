import numpy as np
from skimage import measure
def V(*a): return np.array(a,float)
def ell(p,c,r,rot=None):
    q=p-np.array(c,float)
    if rot is not None: q=q@rot
    r=np.array(r,float); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1)
    return np.where(k1<1e-9,-r.min(),k0*(k0-1.0)/np.maximum(k1,1e-9))
def rcone(p,a,b,ra,rb):
    a=np.array(a,float);b=np.array(b,float);ba=b-a;l2=ba@ba;rr=ra-rb;a2=l2-rr*rr;il2=1/l2
    pa=p-a;y=pa@ba;z=y-l2;x=pa*l2-y[...,None]*ba;x2=(x*x).sum(-1);y2=y*y*l2;z2=z*z*l2
    k=np.sign(rr)*rr*rr*x2
    d=(np.sqrt(np.maximum(x2*a2*il2,0))+y*rr)*il2-ra
    d1=np.sqrt(np.maximum(x2+z2,0))*il2-rb; d2=np.sqrt(np.maximum(x2+y2,0))*il2-ra
    return np.where(np.sign(z)*a2*z2>k,d1,np.where(np.sign(y)*a2*y2<k,d2,d))
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
def rotx(a): c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def roty(a): c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rotz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def mesh(f,lo,hi,h):
    lo=np.array(lo,float);hi=np.array(hi,float);n=np.ceil((hi-lo)/h).astype(int)+1
    g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1)
    d=f(g.reshape(-1,3)).reshape(n)
    v,t,_,_=measure.marching_cubes(d,0,spacing=(h,h,h)); v=v+lo
    # weld + relax so the triangles are even
    v,t=clean(v,t,h)
    e=h*.25
    N=lambda q:np.stack([f(q+V(e,0,0))-f(q-V(e,0,0)),f(q+V(0,e,0))-f(q-V(0,e,0)),f(q+V(0,0,e))-f(q-V(0,0,e))],-1)
    for _ in range(2):
        v=relax(v,t); nn=N(v); g=np.linalg.norm(nn,axis=1,keepdims=True); 
        v=v-f(v)[:,None]*nn/np.maximum(g,1e-9)*np.minimum(1,(2*e)/np.maximum(g,1e-9)*1.0)
    nn=N(v); nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
    # orientation
    fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (fn*nn[t[:,0]]).sum()<0: t=t[:,::-1]
    return v,nn,t
def clean(v,t,h):
    # collapse tiny edges by snapping vertices to clusters
    key=np.round(v/(h*.62)).astype(int); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel()
    n=inv.max()+1; c=np.zeros((n,3));w=np.bincount(inv,minlength=n)
    for i in range(3): c[:,i]=np.bincount(inv,v[:,i],n)/w
    t=inv[t]; t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    s=np.sort(t,1); _,ix=np.unique(s,axis=0,return_index=True); t=t[np.sort(ix)]
    u=np.unique(t); m=-np.ones(n,int); m[u]=np.arange(len(u)); return c[u],m[t]
def relax(v,t):
    n=len(v);s=np.zeros((n,3));w=np.zeros(n)
    for a,b in ((0,1),(1,2),(2,0)):
        np.add.at(s,t[:,a],v[t[:,b]]);np.add.at(s,t[:,b],v[t[:,a]]);np.add.at(w,t[:,a],1);np.add.at(w,t[:,b],1)
    return v*.5+.5*s/np.maximum(w,1)[:,None]
def sample(v,n,t,dens,rng):
    """poisson-ish surface points; dens(p,n)->points per unit area"""
    a=v[t[:,0]];b=v[t[:,1]];c=v[t[:,2]];ar=.5*np.linalg.norm(np.cross(b-a,c-a),axis=1)
    m=(a+b+c)/3; nm=n[t[:,0]]; w=ar*dens(m,nm); cnt=rng.poisson(w); ti=np.repeat(np.arange(len(t)),cnt)
    r1=np.sqrt(rng.random(len(ti)));r2=rng.random(len(ti)); A=(1-r1)[:,None];B=(r1*(1-r2))[:,None];C=(r1*r2)[:,None]
    P=A*a[ti]+B*b[ti]+C*c[ti]; Nn=A*n[t[ti,0]]+B*n[t[ti,1]]+C*n[t[ti,2]]; Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)
    return P,Nn
