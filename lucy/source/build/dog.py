import numpy as np, json, base64, sys, os
sys.path.insert(0,os.path.dirname(__file__))
from sdf import *
rng=np.random.default_rng(7)
H=V(0,1.17,0.62)  # head origin (skull centre)
def body(p):
    q=p.copy(); q[:,0]=np.abs(q[:,0])
    d=ell(p,(0,.665,.19),(.20,.235,.27))
    d=smin(d,ell(p,(0,.70,-.12),(.185,.195,.33)),.14)
    d=smin(d,ell(p,(0,.725,-.42),(.178,.18,.20)),.14)
    d=smin(d,rcone(p,(0,.79,.32),(0,1.06,.53),.175,.135),.12)
    d=smin(d,ell(p,(0,.72,.38),(.14,.19,.13)),.10)
    # front legs
    d=smin(d,rcone(q,(.12,.62,.27),(.135,.40,.25),.105,.074),.07)
    d=smin(d,rcone(q,(.135,.40,.25),(.13,.13,.285),.068,.050),.03)
    def paw(c,s=1.0):
        c=np.array(c); e=ell(q,c,(.062*s,.046*s,.078*s))
        for ox,oz in ((-.040,.052),(-.0145,.072),(.0145,.072),(.040,.052)):
            e=smin(e,ell(q,c+V(ox*s,-.006,oz*s),(.0205*s,.033*s,.034*s)),.012)
        return e
    d=smin(d,paw((.13,.048,.318)),.035)
    # hind legs
    d=smin(d,rcone(q,(.105,.66,-.42),(.14,.42,-.34),.150,.088),.07)
    d=smin(d,rcone(q,(.14,.42,-.34),(.13,.215,-.525),.080,.048),.04)
    d=smin(d,rcone(q,(.13,.215,-.525),(.13,.07,-.495),.047,.043),.03)
    d=smin(d,paw((.13,.046,-.445),.95),.035)
    # tail core
    T=TAIL
    for i in range(len(T)-1):
        d=smin(d,rcone(p,T[i],T[i+1],[.05,.052,.055,.05,.04][i],[.052,.055,.05,.04,.018][i]),.05 if i==0 else .02)
    return d
TAIL=[(0,.80,-.56),(0,.745,-.70),(0,.64,-.82),(0,.51,-.91),(0,.375,-.965),(0,.25,-.985)]
EYE=V(.100,.036,.176); ER=.061
def headf0(p):
    q=p.copy(); q[:,0]=np.abs(q[:,0])
    d=ell(p,(0,.03,-.035),(.192,.172,.215))
    d=smin(d,ell(p,(0,.050,.075),(.150,.112,.135)),.08)
    d=smin(d,ell(q,(.098,-.055,.045),(.090,.105,.140)),.08)
    d=smin(d,rcone(p,(0,-.022,.15),(0,-.058,.385),.104,.068),.09)
    d=smin(d,ell(q,(.042,-.090,.315),(.054,.056,.130)),.045)
    d=smin(d,ell(q,(.092,.103,.158),(.060,.028,.040),rotz(-.05)),.045)   # brow
    d=smin(d,ell(p,(0,.0,-.20),(.15,.16,.12)),.10)
    return d
def headf(p):  # local
    q=p.copy(); q[:,0]=np.abs(q[:,0]); d=headf0(p)
    e=np.linalg.norm(q-EYE,axis=1)-(ER*.90); d=smax(d,-e,.012)
    # groove down the forehead
    g=rcone(p,(0,.175,.12),(0,.06,.235),.012,.014); d=smax(d,-g,.05)
    # mouth cut (upper lip rides on the lower jaw)
    c=ell(p,(0,-.158,.27),(.062,.046,.21)); d=smax(d,-c,.018)
    # philtrum
    g=rcone(p,(0,-.085,.455),(0,-.135,.435),.006,.006); d=smax(d,-g,.012)
    return d
def _seat(depth):
    ax=np.array([np.sin(.42),.06,np.cos(.42)]); ax/=np.linalg.norm(ax); lo,hi=-.12,.08
    for _ in range(40):
        m=(lo+hi)/2; f=headf0((V(.100,.036,.176)+ax*m)[None])[0]
        if f<-depth: lo=m
        else: hi=m
    return V(.100,.036,.176)+ax*m
EYE=_seat(.030); print('eye',EYE)
def jawf(p):
    q=p.copy(); q[:,0]=np.abs(q[:,0])
    d=rcone(p,(0,-.128,.06),(0,-.134,.345),.074,.040)
    d=smin(d,ell(p,(0,-.140,.335),(.041,.032,.055)),.03)
    # inner mouth hollow
    c=ell(p,(0,-.092,.24),(.036,.026,.15)); d=smax(d,-c,.012)
    return d
def nosef(p):
    q=p.copy(); q[:,0]=np.abs(q[:,0])
    d=ell(p,(0,-.030,.430),(.050,.037,.036))
    d=smin(d,ell(q,(.027,-.036,.436),(.024,.025,.025)),.02)
    d=smin(d,ell(p,(0,-.062,.432),(.020,.028,.022)),.02)
    n=ell(q,(.026,-.039,.462),(.0105,.0095,.016),roty(.5)); d=smax(d,-n,.008)
    n=rcone(q,(.031,-.042,.454),(.051,-.036,.430),.006,.003); d=smax(d,-n,.006)
    n=rcone(p,(0,-.02,.476),(0,-.085,.452),.003,.003); d=smax(d,-n,.006)
    return d
# ---------------- bones
B=[]; 
def bone(n,par,pos,seg=None,r=.1,s=.06): B.append(dict(n=n,p=par,pos=np.array(pos,float),seg=seg,r=r,s=s)); return len(B)-1
hips=bone('hips',-1,(0,.74,-.40),((0,.74,-.52),(0,.74,-.32)),.15,.09)
sp1=bone('sp1',hips,(0,.75,-.26),((0,.74,-.25),(0,.74,-.08)),.16,.09)
sp2=bone('sp2',sp1,(0,.75,-.04),((0,.73,-.02),(0,.73,.12)),.17,.09)
chest=bone('chest',sp2,(0,.74,.16),((0,.68,.18),(0,.70,.36)),.18,.09)
nk1=bone('nk1',chest,(0,.82,.34),((0,.86,.38),(0,.94,.44)),.14,.08)
nk2=bone('nk2',nk1,(0,.96,.45),((0,.99,.48),(0,1.06,.53)),.12,.08)
head=bone('head',nk2,(0,1.10,.545))
for s,sx in (('L',1),('R',-1)):
    a=bone('fu'+s,chest,(sx*.12,.62,.27),((sx*.125,.58,.265),(sx*.135,.42,.25)),.07,.055)
    b=bone('fl'+s,a,(sx*.135,.40,.25),((sx*.135,.38,.255),(sx*.13,.15,.283)),.045,.04)
    c=bone('fp'+s,b,(sx*.13,.115,.287),((sx*.13,.05,.30),(sx*.13,.04,.37)),.045,.035)
for s,sx in (('L',1),('R',-1)):
    a=bone('hu'+s,hips,(sx*.11,.66,-.41),((sx*.118,.61,-.40),(sx*.14,.44,-.345)),.09,.06)
    b=bone('hl'+s,a,(sx*.14,.42,-.34),((sx*.14,.40,-.355),(sx*.132,.235,-.505)),.055,.04)
    c=bone('hm'+s,b,(sx*.13,.215,-.525),((sx*.13,.20,-.522),(sx*.13,.09,-.50)),.04,.035)
    e=bone('hp'+s,c,(sx*.13,.07,-.495),((sx*.13,.045,-.47),(sx*.13,.04,-.39)),.045,.035)
t=hips
for i in range(5): t=bone(f't{i}',t,TAIL[i],(TAIL[i],TAIL[i+1]),.045,.05)
jaw=bone('jaw',head,H+V(0,-.10,.05))
EB=V(.130,.125,-.035)
for s,sx in (('L',1),('R',-1)):
    a=bone('e0'+s,head,H+EB*V(sx,1,1)); b=bone('e1'+s,a,H+EB*V(sx,1,1)+V(0,.12,0)); c=bone('e2'+s,b,H+EB*V(sx,1,1)+V(0,.21,0))
for s,sx in (('L',1),('R',-1)): bone('br'+s,head,H+V(sx*.10,.10,.17))
ix={b['n']:i for i,b in enumerate(B)}
def segd(p,a,b):
    a=np.array(a);b=np.array(b);ab=b-a;t=np.clip((p-a)@ab/(ab@ab),0,1);return np.linalg.norm(p-(a+t[:,None]*ab),axis=1)
def bodyweights(p):
    W=np.zeros((len(p),len(B)))
    for i,b in enumerate(B):
        if b['seg'] is None: continue
        d=np.maximum(segd(p,*b['seg'])-b['r'],0); w=np.exp(-(d/b['s'])**2)+1e-6/(1e-3+d)
        n=b['n']
        if n[:2] in('fu','fl','fp','hu','hl','hm','hp'):
            sx=1 if n.endswith('L') else -1; w=w*np.clip((sx*p[:,0]+.01)/.06,0,1)
            if n[0]=='f' and n[1]=='u': w=w*np.clip((.72-p[:,1])/.22,0,1)
            if n[:2]=='hu': w=w*np.clip((.80-p[:,1])/.25,0,1)*1.2
        else:
            w=w*np.clip((p[:,1]-.25)/.12,0,1) if n[0]!='t' else w*np.clip((-.54-p[:,2])/.05,0,1)*3*np.clip((.09-np.abs(p[:,0]))/.03,0,1)
        W[:,i]=w
    # head end of neck
    hh=np.clip((p[:,1]-1.04)/.1,0,1)*np.clip((p[:,2]-.40)/.08,0,1); W[:,head]=hh*1.5
    return top4(W)
def top4(W):
    I=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,I,1); w/=w.sum(1,keepdims=True); return I,w
def headweights(p,bn=head):
    W=np.zeros((len(p),len(B))); W[:,bn]=1
    if bn==head:
        l=p-H
        for s,sx in (('L',1),('R',-1)):
            d=np.linalg.norm((l-V(sx*.10,.10,.17))/V(.075,.05,.07),axis=1); W[:,ix['br'+s]]=1.2*np.clip(1-d,0,1)
    return top4(W)
# ---------------- colour
def n3(p,f,seed=0):
    r=np.random.default_rng(seed);o=np.zeros(len(p))
    for k in range(5):
        a=r.normal(size=3)*f*(1+.6*k); o+=np.sin(p@a+r.random()*6.28)/(1+.5*k)
    return o/2.6
BLK=V(.100,.096,.118);WHT=V(.955,.94,.91);GRY=V(.52,.52,.56)
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def white_head(l):
    """0..1 white, 0..1 grizzle"""
    x=np.abs(l[:,0]);y=l[:,1];z=l[:,2]; j=n3(l,38,3)*.012
    # cap around the nose, spike pointing up between the eyes
    hw=np.interp(z,[.10,.205,.225,.265,.30,.335,.38,.47],[-.02,-.004,.006,.012,.024,.044,.068,.10])+j*(z>.26)
    top=smooth(-.010,.010,hw-x)*smooth(-.105,-.07,y)
    side=smooth(.36,.42,z+j-(.03*np.clip(-(y+.06)/.05,0,1)))*smooth(-.17,-.1,y+0*z)*.80
    w=np.maximum(top,side)
    griz=smooth(.17,.33,z+j*1.5)*smooth(.02,-.05,y)*.85
    griz=np.maximum(griz,.42*smooth(.09,.04,np.linalg.norm((l-V(0,0,0))*V(0,1,1)-V(0,-.135,.06),axis=1)))
    return w,griz
def col_head(p,noise):
    l=p-H; w,g=white_head(l); m=np.where(noise<np.clip(g*.75,0,1),.75,0); m=np.maximum(m*1.0,w)
    return l,m,g
def white_body(p):
    x=np.abs(p[:,0]);y=p[:,1];z=p[:,2];j=n3(p,26,5)*.03
    front=z>.05
    # socks (Lucy: vorne rechts hoch weiß, sonst kurze Socken)
    hR=np.where(p[:,0]<0,.36+.05*np.clip((z-.25)/.05,-1,1),.205); w=np.where(front,smooth(.015,-.015,y-hR-j),0)
    hh=np.where(p[:,0]<0,.125,.15)+.55*np.clip((z+.485),0,.12); w=np.where(~front,smooth(.012,-.012,y-hh-j*.5),w)
    # bib
    hw=np.interp(y,[.42,.5,.62,.75,.9,1.0,1.08],[.10,.085,.075,.082,.06,.05,.055])+j*.7
    w=np.maximum(w,smooth(-.012,.012,hw-x)*smooth(.02,.05,z-np.interp(y,[.5,.7,1.06],[.27,.30,.53]))*(y>.40))
    w=np.maximum(w,smooth(.42,.40,y+0*z)*0)
    w=np.maximum(w,smooth(.02,-.01,x-.075-j)*smooth(.50,.46,y)*smooth(.02,.12,z)*(y>.35))
    return w
def tint(m,p,r):
    c=BLK*(1-m[:,None])+WHT*m[:,None]
    br=(n3(p,5,9)>.45)*(1-m); c=c+br[:,None]*V(.030,.012,-.012)  # leichter Braunstich wie auf den Fotos
    return c
# ---------------- meshes
out={}
def pack(name,v,n,t,c,I,w):
    out[name]=dict(nv=len(v),nt=len(t),v=v,n=n,t=t,c=c,I=I,w=w); print(name,len(v),len(t))
v,n,t=mesh(body,(-.42,-.02,-1.10),(.42,1.30,.80),.030)
I,w=bodyweights(v); m=white_body(v); c=tint(m,v,None)
pads=(v[:,1]<.012); c[pads]=V(.16,.13,.15)
pack('body',v,n,t,c,I,w); bv=(v,n,t)
v,n,t=mesh(headf,(-.30,-.30,-.36),(.30,.30,.56),.0165); v=v+H
l=v-H; wm,g=white_head(l); c=tint(np.clip(wm+g*.28*(1-wm),0,1),v,None)
# dunkle Augenumrandung
q=l*V(1,1,1);q=q.copy();q[:,0]=np.abs(q[:,0]);de=np.linalg.norm(q-EYE,axis=1);c=np.where((de<ER*1.18)[:,None],V(.055,.05,.065),c)
mouth=(l[:,1]<-.112)&(np.abs(l[:,0])<.052)&(l[:,2]>.05)&(l[:,2]<.365)&(n[:,1]<-.55); c[mouth]=V(.30,.10,.14); lipu=(l[:,1]<-.128)&(n[:,1]<-.25)&(l[:,2]>.05)&~mouth; c[lipu]=V(.10,.07,.09)
I,w=headweights(v); pack('head',v,n,t,c,I,w); hv=(v,n,t)
v,n,t=mesh(jawf,(-.12,-.26,-.06),(.12,-.04,.44),.0165); v=v+H; l=v-H; v=v+V(0,.010,0)
mm=smooth(.10,.24,l[:,2]); c=tint(np.clip(.25+.7*mm,0,1),v,None); ins=(n[:,1]>.3)&(np.abs(l[:,0])<.034)&(l[:,2]>.02)&(l[:,2]<.345); c[ins]=V(.42,.15,.19)
lip=(n[:,1]>.35)&~ins; c[lip]=V(.13,.10,.12)
I,w=headweights(v,jaw); pack('jaw',v,n,t,c,I,w); jv=(v,n,t)
v,n,t=mesh(nosef,(-.09,-.11,.36),(.09,.04,.50),.0085); v=v+H; c=np.tile(V(.085,.080,.10),(len(v),1)); l=v-H
q=np.abs(l[:,0]); dn=np.linalg.norm(np.stack([q-.026,l[:,1]+.039,l[:,2]-.462],1),axis=1); c[dn<.0125]=V(.02,.02,.025)
I,w=headweights(v); pack('nose',v,n,t,c,I,w)
# ears: gewölbtes Blatt, Spitze klappt über die Knochen
def ear(sx,name):
    nu,nw=11,7; V_=[];N_=[];C_=[];W_=[];T_=[]
    prof=lambda t:np.interp(t,[0,.12,.3,.5,.7,.86,1],[.066,.080,.080,.063,.042,.023,.002])
    base=H+EB*V(sx,1,1)
    for side in (1,-1):
        for i in range(nu):
            t=i/(nu-1)
            for j in range(nw):
                s=(j/(nw-1))*2-1; hw=prof(t); cup=.045*(1-t*.6)*(s*s)-.030*(1-t)
                th=.011*(1-s*s*.9)*(1-t*.7)
                x=s*hw; y=t*.33-.02; z=cup+ (-th if side==1 else th)*1.0
                # ear faces forward-out
                P=V(x,y,z); nn=V(-s*.9,.1,-1.) if side==1 else V(-s*.5,.0,1.); 
                nn=nn if side==-1 else V(s*.8,.1,-1.)
                R=roty(sx*.55); P=R@P; nn=R@(nn/np.linalg.norm(nn)); V_.append(base+P);N_.append(nn)
                inner=side==-1
                C_.append(V(.165,.145,.165)*(1-.35*abs(s)) if inner and t<.75 and abs(s)<.75 else BLK)
                yy=y; w0=np.clip(1-(yy-.06)/.07,0,1); w2=np.clip((yy-.14)/.06,0,1); w1=max(0,1-w0-w2)
                r=np.zeros(len(B)); r[ix['e0'+name]]=w0; r[ix['e1'+name]]=w1; r[ix['e2'+name]]=w2
                if t<.01: r[head]=.6
                W_.append(r)
        o=0 if side==1 else nu*nw
        for i in range(nu-1):
            for j in range(nw-1):
                a,b,c_,d=o+i*nw+j,o+i*nw+j+1,o+(i+1)*nw+j,o+(i+1)*nw+j+1
                T_+= [[a,c_,b],[b,c_,d]] if side==1 else [[a,b,c_],[b,d,c_]]
    v=np.array(V_);n=np.array(N_);t=np.array(T_);I,w=top4(np.array(W_)); pack('ear'+name,v,n,t,np.array(C_),I,w); return v,n,t,np.array(W_)
eL=ear(1,'L');eR=ear(-1,'R')
# ---------------- fur strokes
TU=[]
def nrm(a): return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def addtufts(P,N,D,L,Wd,C,I,w,lift=.35):
    D=D-(D*N).sum(1,keepdims=True)*N; D=nrm(D); 
    for k in range(len(P)): TU.append((P[k],N[k],D[k],L[k],Wd[k],C[k],I[k],w[k],lift if np.isscalar(lift) else lift[k]))
def flow_body(p,n):
    x,y,z=p.T; d=np.zeros_like(p); d[:]=(0,-.28,-1)
    leg=np.clip((.52-y)/.12,0,1)[:,None]; d=d*(1-leg)+V(0,-1,-.12)*leg
    nk=(np.clip((z-.26)/.12,0,1)*np.clip((y-.5)/.1,0,1))[:,None]; d=d*(1-nk)+V(0,-1.0,-.45)*nk
    br=((z>.34)&(np.abs(x)<.12)&(y>.5)); d[br]=(0,-1,-.1)
    hq=(np.clip((-.44-z)/.08,0,1)*np.clip((.8-y)/.1,0,1)*(y>.26))[:,None]; d=d*(1-hq)+V(0,-1,-.35)*hq
    tl=(z<-.60)&(np.abs(x)<.10); d[tl]=(0,-.75,-.55)
    tl2=(z<-.86)&(np.abs(x)<.10); d[tl2]=(0,-1,-.18)
    pw=y<.095; d[pw]=(0,-.05,1.)
    d[:,0]+=np.sign(x)*.06
    return d
def isleg(p): return (p[:,1]<.40)&(p[:,2]>-.70)&(np.abs(p[:,0])>.05)
def dens_b(p,n):
    y=p[:,1]; z=p[:,2]; d=np.full(len(p),1050.); d[isleg(p)]=1500; d[y<.10]=900; d[y<.03]=0
    d[(z<-.60)&(np.abs(p[:,0])<.1)]=2600; d[(z>.30)&(y>.55)]=1500
    d[(y>1.02)&(z>.55)]=500; d[(np.abs(p[:,0])<.05)&(y<.55)&(z>-.3)&(z<.1)]=700
    return d
P,N=sample(*bv,dens_b,rng); d=flow_body(P,N); d+=rng.normal(size=d.shape)*.16
y=P[:,1];z=P[:,2];x=np.abs(P[:,0])
L=np.full(len(P),.085)
L+= .055*smooth(.28,.42,z)*smooth(.5,.62,y)                       # Halskrause
L+= .05*smooth(.36,.42,z)*(x<.1)*smooth(.45,.6,y)*(y<.95)         # Brust
L+= .05*smooth(.62,.54,y)*(y>.42)*(z>-.35)                        # Bauch
L=np.where((z<-.44)&(y>.28)&(y<.72)&(z>-.62),.135,L)              # Hosen
L=np.where(isleg(P),.045,L); L=np.where(isleg(P)&(z<.24)&(z>0)&(y>.18),.085,L) # Befederung vorn
L=np.where(y<.13,.030,L); tl=(z<-.60)&(x<.10); L=np.where(tl,.15+.07*rng.random(len(P)),L)
L*=rng.uniform(.75,1.25,len(P)); W=np.clip(L*.20,.008,.021)*rng.uniform(.8,1.2,len(P))
wm=white_body(P); nz=rng.random(len(P)); m=np.where(wm>nz*.9+.05,1,0).astype(float); c=tint(m,P,None)
v_=rng.random(len(P)); hi=(v_>.80)&(m<.5); c[hi]=V(.185,.19,.225); hi=(v_>.955)&(m<.5); c[hi]=V(.27,.285,.34)
lo=(v_<.25)&(m>.5); c[lo]=V(.80,.79,.80)
I,w=bodyweights(P); addtufts(P,N,d,L,W,c,I,w,np.where(tl,.55,np.where(L>.1,.42,.28)))
# head tufts
def dens_h(p,n):
    l=p-H; q=l.copy();q[:,0]=np.abs(q[:,0]); de=np.linalg.norm(q-EYE,axis=1)
    d=np.full(len(p),3400.); d[l[:,2]>.18]=6500; d[l[:,2]<-.12]=1800; d[de<ER*1.0]=0; d[(de>ER)&(de<ER*1.35)]=9000; d[(l[:,1]<-.10)&(np.abs(l[:,0])<.05)&(n[:,1]<-.3)]=0
    d[(l[:,2]>.39)&(l[:,1]>-.10)]=1500; d[l[:,2]>.440]=0; return d
P,N=sample(*hv,dens_h,rng); l=P-H; x=np.abs(l[:,0]);y=l[:,1];z=l[:,2]
d=np.zeros_like(P); d[:]=(0,.30,-1); muz=smooth(.16,.25,z)[:,None]; d=d*(1-muz)+V(0,-.10,-1)*muz
ck=(smooth(-.0,-.08,y)*smooth(.2,.08,z))[:,None]; d=d*(1-ck)+V(0,-.65,-.9)*ck; d[:,0]+=np.sign(l[:,0])*.25*smooth(.0,.1,x)
bk=smooth(-.05,-.15,z)[:,None]; d=d*(1-bk)+V(0,-.8,-.7)*bk; d+=rng.normal(size=d.shape)*.14
L=np.full(len(P),.040); L=np.where(z>.2,.022,L); L=np.where((z<.02)&(y<.02),.075,L); L=np.where(z<-.1,.07,L); L=np.where((np.abs(z-.17)<.045)&(y>.085)&(y<.14),.034,L)
q=l.copy();q[:,0]=np.abs(q[:,0]);ev=q-EYE;ev[:,0]*=np.sign(l[:,0]);de=np.linalg.norm(ev,axis=1);nr=smooth(ER*1.5,ER*1.05,de)[:,None];d=d*(1-nr*.8)+nr*.8*(ev/de[:,None]+V(0,.1,-.5));L=np.where(de<ER*1.4,.020,L)
L*=rng.uniform(.75,1.25,len(P)); W=np.clip(L*.17,.0042,.012)
wm,g=white_head(l); nz=rng.random(len(P)); m=(wm>nz*.92+.04).astype(float); gz=(rng.random(len(P))<g*.62)
br=(np.abs(z-.165)<.06)&(y>.075)&(y<.16)&(x>.03)&(x<.175); bz=br&(rng.random(len(P))<.17); gz|=bz; W[bz]*=.6; L[bz]*=.9
c=tint(m,P,None); c[gz&(m<.5)]=V(.70,.70,.74); v_=rng.random(len(P)); hi=(v_>.80)&(m<.5)&~gz; c[hi]=V(.19,.20,.25); hi=(v_>.955)&(m<.5)&~gz; c[hi]=V(.30,.325,.40)
lo=(v_<.22)&(m>.5); c[lo]=V(.80,.79,.80)
I,w=headweights(P); addtufts(P,N,d,L,W,c,I,w,np.where((z<.02)&(y<.02),.35,.16))
# Schnurrhaare
for sx in (1,-1):
    for k,(yy,zz,a,b) in enumerate([(-.075,.36,.5,.1),(-.085,.34,.75,.0),(-.095,.35,.6,-.25),(-.085,.31,.9,-.1),(-.10,.32,.8,-.35)]):
        p0=H+V(sx*.088,yy,zz); I4,w4=headweights(p0[None]); addtufts(p0[None],V(0,1,0)[None],V(sx*1.,b,.25-a*.6)[None],np.array([.13+.03*(k%3)]),np.array([.0032]),V(.80,.80,.84)[None],I4,w4,.0)
# jaw tufts
P,N=sample(*jv,lambda p,n:np.where((n[:,1]<.1),4200.,0.),rng); l=P-H; d=np.zeros_like(P); d[:]=(0,-.15,-1); d+=rng.normal(size=d.shape)*.15
L=np.where(l[:,2]<.12,.045,.024)*rng.uniform(.8,1.2,len(P)); W=np.clip(L*.18,.0045,.010); mm=.25+.75*smooth(.08,.22,l[:,2]); m=(rng.random(len(P))<mm).astype(float); c=tint(m,P,None); c[rng.random(len(P))<.2]=V(.62,.62,.66)
I,w=headweights(P,jaw); addtufts(P,N,d,L,W,c,I,w,.18)
# ear fringe + back of the ears
for (v,n,t,WW),nm,sx in ((eL,'L',1),(eR,'R',-1)):
    nu,nw=11,7
    for k in range(330):
        side=0 if rng.random()<.62 else 1; i=rng.integers(0,nu-1); fr=rng.random()
        edge=rng.random()<.42; j=(0 if rng.random()<.5 else nw-1) if edge else rng.integers(0,nw)
        a=side*nu*nw+i*nw+j; b=a+nw; p=v[a]*(1-fr)+v[b]*fr; nn=n[a]; r=WW[a]*(1-fr)+WW[b]*fr
        s=(j/(nw-1))*2-1; R=roty(sx*.55); dr=R@V(s*(.55 if edge else .15),(1. if i>3 else .75),0.)+rng.normal(size=3)*.10
        inner=side==1
        if inner and not edge and i<8 and rng.random()<.7: continue
        lo=(.055 if edge else .042)*(1.35 if edge and i<6 else 1)*(1-.35*i/nu)*rng.uniform(.8,1.3)
        cc=BLK if rng.random()<.72 else V(.205,.215,.265); 
        if rng.random()<.05: cc=V(.30,.325,.40)
        I4,w4=top4(r[None]); addtufts(p[None],nn[None],nrm(dr)[None],np.array([lo]),np.array([lo*.20]),cc[None],I4,w4,.10)
print('tufts',len(TU))
# ---------------- export
buf=bytearray(); meta=dict(bones=[[b['n'],b['p'],*np.round(b['pos'],4).tolist()] for b in B],H=H.tolist(),eye=EYE.tolist(),er=ER,parts=[])
def put(a): 
    global buf
    while len(buf)%4: buf+=b'\0'
    o=len(buf); buf+=a.tobytes(); return o
def q16(v): return np.clip(np.round(v*16384),-32767,32767).astype('<i2')
def q8(n): return np.clip(np.round(n*127),-127,127).astype('i1')
def u8(c): return np.clip(np.round(c*255),0,255).astype('u1')
for k,m in out.items():
    ww=u8(m['w']); ww[:,0]+= (255-ww.sum(1)).astype('u1') if False else 0
    meta['parts'].append(dict(k=k,nv=m['nv'],ni=m['nt']*3,p=put(q16(m['v'])),n=put(q8(m['n'])),c=put(u8(m['c'])),j=put(m['I'].astype('u1')),w=put(ww),i=put(m['t'].astype('<u2').reshape(-1))))
T=TU; meta['tufts']=dict(n=len(T),p=put(q16(np.array([t[0] for t in T]))),nn=put(q8(np.array([t[1] for t in T]))),d=put(q8(np.array([t[2] for t in T]))),
  l=put(np.array([[t[3],t[4],t[8]*.25] for t in T]).__mul__(16384).round().astype('<i2')),c=put(u8(np.array([t[5] for t in T]))),j=put(np.array([t[6] for t in T]).astype('u1')),w=put(u8(np.array([t[7] for t in T]))))
json.dump(meta,open('src/gen/dog.json','w')); open('src/gen/dog.bin','wb').write(bytes(buf)); print('bytes',len(buf))
