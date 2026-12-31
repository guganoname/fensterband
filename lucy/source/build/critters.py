import numpy as np, json, sys, os
sys.path.insert(0,os.path.dirname(__file__))
from sdf import *
def hx(s): return np.array([int(s[i:i+2],16)/255 for i in (0,2,4)])
def E(c,r,col,sym=0,k=.06,rot=None): return ('e',c,r if not np.isscalar(r) else (r,r,r),col,sym,k,rot)
def C(a,b,ra,rb,col,sym=0,k=.05): return ('c',a,b,ra,rb,col,sym,k)
def build(prims,h,bump=None,eyes=()):
    def D(p):
        q=p.copy(); q[:,0]=np.abs(q[:,0]); ds=[];ks=[]
        for a in prims:
            if a[0]=='e': ds.append(ell(q if a[4] else p,a[1],a[2],a[6])); ks.append(a[5])
            else: ds.append(rcone(q if a[6] else p,a[1],a[2],a[3],a[4])); ks.append(a[7])
        return ds,ks
    def f(p):
        ds,ks=D(p); d=ds[0]
        for x,k in zip(ds[1:],ks[1:]): d=smin(d,x,k)
        if bump is not None: d=d+bump(p)
        return d
    lo=np.full(3,1e9);hi=-lo
    for a in prims:
        sy=a[4] if a[0]=='e' else a[6]
        for c,r in ([(a[1],max(a[2]))] if a[0]=='e' else [(a[1],a[3]),(a[2],a[4])]):
            c=np.array(c,float); lo=np.minimum(lo,c-r); hi=np.maximum(hi,c+r)
            if sy: m=c*V(-1,1,1); lo=np.minimum(lo,m-r); hi=np.maximum(hi,m+r)
    v,n,t=mesh(f,lo-h*2.5,hi+h*2.5,h); ds,_=D(v); ds=np.stack(ds,1); cols=np.array([hx(a[3] if a[0]=='e' else a[5]) for a in prims])
    w=np.exp(-(ds-ds.min(1,keepdims=True))/(h*.45)); w/=w.sum(1,keepdims=True); c=w@cols
    rr=np.random.default_rng(3); c=np.clip(c*(1+(rr.random((len(c),1))-.5)*.07),0,1)
    for (cx,cy,cz,r,col) in eyes: v,n,t,c=ball(v,n,t,c,(cx,cy,cz),r,hx(col))
    return v,n,t,c
def ball(v,n,t,c,ctr,r,col,a=8,b=6):
    P=[];T=[]
    for i in range(b+1):
        for j in range(a):
            th=np.pi*i/b;ph=2*np.pi*j/a; P.append((np.sin(th)*np.cos(ph),np.cos(th),np.sin(th)*np.sin(ph)))
    for i in range(b):
        for j in range(a):
            x,y,z,w=i*a+j,i*a+(j+1)%a,(i+1)*a+j,(i+1)*a+(j+1)%a
            T+=[[x,y,z],[y,w,z]]
    P=np.array(P);T=np.array(T); vv=P*r+np.array(ctr); fn=np.cross(vv[T[:,1]]-vv[T[:,0]],vv[T[:,2]]-vv[T[:,0]]); 
    if (fn*P[T[:,0]]).sum()<0: T=T[:,::-1]
    return np.vstack([v,vv]),np.vstack([n,P]),np.vstack([t,T+len(v)]),np.vstack([c,np.tile(col,(len(P),1))])
def eye(x,y,z,r,o=.35): # beidseitig, mit Glanzpunkt
    L=[]
    for s in (1,-1): L+=[(s*x,y,z,r,'17141c'),(s*x+r*.35,y+r*.45,z+r*.72,r*.36,'ffffff')]
    return L
cr={}
def wool(p):
    f=17; return -.018*(np.abs(np.sin(p[:,0]*f+p[:,1]*5)*np.sin(p[:,1]*f*1.1+p[:,2]*4)*np.sin(p[:,2]*f+p[:,0]*6))**.6)
BR='6b4632';BD='4a2f24';BL='8a5f43'
cr['boar']=dict(b=build([E((0,.56,-.10),(.27,.29,.44),BR),E((0,.62,.18),(.27,.31,.30),BR),E((0,.86,.02),(.06,.10,.42),BD,0,.08),E((0,.40,0),(.2,.16,.4),BL),C((0,.62,-.5),(0,.48,-.62),.025,.014,BD)],.05),
  h=build([E((0,0,.02),(.20,.21,.24),BR),C((0,-.05,.16),(0,-.12,.46),.13,.085,BL,0,.08),E((0,-.12,.51),(.095,.08,.035),'d98f8a',0,.015),E((.17,.19,-.02),(.06,.12,.035),BD,1,.03,rotz(-.4)),C((.09,-.14,.36),(.14,-.03,.42),.020,.008,'f3ead6',1,.01),E((.035,-.12,.545),(.018,.024,.014),'5a2f33',1,.006)],.033,eyes=eye(.135,.06,.175,.034)),
  hp=[0,.66,.44],legs=[.15,.34,-.34,.36,.055,BD])
cr['sheep']=dict(b=build([E((0,.62,-.02),(.32,.29,.44),'f2ece0'),E((0,.72,.16),(.27,.24,.27),'f2ece0'),E((0,.62,-.32),(.25,.24,.2),'f2ece0')],.052,wool),
  h=build([E((0,0,.03),(.13,.15,.16),'4a4552'),C((0,-.02,.10),(0,-.09,.25),.105,.075,'4a4552',0,.06),E((.19,.03,-.02),(.10,.04,.05),'4a4552',1,.03,rotz(-.35)),E((0,.14,-.04),(.15,.10,.14),'f2ece0',0,.02)],.031,eyes=eye(.098,.035,.135,.030)),
  hp=[0,.86,.42],legs=[.16,.26,-.28,.38,.045,'3d3844'])
W='f4efe4'
cr['goose']=dict(b=build([E((0,.42,-.02),(.21,.20,.34),W),E((0,.40,.18),(.17,.17,.19),W),C((0,.46,-.26),(0,.56,-.48),.10,.035,W),C((0,.50,.22),(0,.86,.26),.10,.062,W,0,.08)],.036),
  h=build([E((0,.0,.02),(.075,.078,.10),W),C((0,-.012,.09),(0,-.035,.22),.042,.026,'e08a2c',0,.015)],.017,eyes=eye(.062,.02,.055,.017)),
  w=build([E((0,0,-.08),(.045,.12,.27),'ddd6cc'),E((0,.02,.08),(.05,.11,.14),W)],.032),wp=[.19,.46,.02],hp=[0,.92,.27],legs=[.08,.0,0,.24,.022,'e08a2c'])
cr['duck']=dict(b=build([E((0,.17,-.02),(.14,.12,.22),'8a6a4c'),E((0,.18,.12),(.11,.11,.10),'6b4632'),C((0,.22,-.18),(0,.29,-.28),.06,.02,'5a4538'),E((0,.10,0),(.12,.07,.18),'c9b79a')],.024),
  h=build([E((0,.0,0),(.072,.078,.08),'2f6b52'),C((0,-.015,.05),(0,-.035,.14),.032,.026,'e3b23c',0,.012),E((0,-.09,-.02),(.058,.03,.055),'f4efe4',0,.02)],.0145,eyes=eye(.055,.02,.042,.0135)),
  w=build([E((0,0,-.04),(.03,.075,.16),'a98a68'),E((0,-.01,-.10),(.026,.04,.07),'3a5fae')],.022),wp=[.13,.20,.0],hp=[0,.36,.14],legs=[.05,0,0,.07,.014,'e08a2c'])
cr['chick']=dict(b=build([E((0,.10,-.01),(.085,.08,.11),'f0cf55'),C((0,.12,-.08),(0,.15,-.13),.035,.012,'d9ae3c'),E((0,.21,.06),(.068,.066,.068),'f0cf55',0,.03),C((0,.20,.11),(0,.19,.16),.022,.014,'e08a2c',0,.008)],.0155,eyes=eye(.048,.225,.10,.0125)),legs=None)
cr['pigeon']=dict(b=build([E((0,.17,-.01),(.095,.09,.16),'8c8a96'),E((0,.20,.09),(.075,.085,.075),'6d7f8f'),C((0,.19,-.12),(0,.17,-.28),.055,.03,'6a6874')],.0185),
  h=build([E((0,0,0),(.048,.05,.052),'7c7a88'),C((0,-.008,.04),(0,-.02,.085),.014,.007,'3a3540',0,.008),E((0,-.05,-.01),(.05,.035,.045),'5d8a74',0,.02)],.011,eyes=eye(.038,.012,.026,.010)),
  w=build([E((0,0,-.03),(.022,.055,.13),'a5a3b0'),E((0,-.01,-.09),(.020,.03,.06),'4a4757')],.017),wp=[.088,.19,.0],hp=[0,.31,.12],legs=[.035,0,0,.09,.010,'d9808a'])
O='b5562b'
cr['squirrel']=dict(b=build([E((0,.17,-.01),(.095,.13,.10),O),E((0,.15,.05),(.07,.10,.06),'f2e4cf',0,.02),E((.055,.05,.05),(.035,.03,.065),O,1,.02),C((.075,.22,.05),(.045,.17,.12),.024,.018,O,1,.02)],.018),
  h=build([E((0,0,0),(.082,.075,.085),O),E((0,-.025,.065),(.045,.035,.04),'f2e4cf',0,.02),E((.05,.085,-.01),(.022,.045,.015),O,1,.015),E((0,-.010,.108),(.012,.010,.010),'2a1d1a',0,.004)],.0145,eyes=eye(.058,.018,.052,.0165)),
  w=build([C((0,0,0),(0,.16,-.10),.05,.085,O),C((0,.16,-.10),(0,.30,-.05),.085,.06,'cf7440'),C((0,.30,-.05),(0,.33,.02),.06,.03,'cf7440')],.026),wp=[0,.08,-.09],hp=[0,.34,.02],legs=None)
cr['mole']=dict(b=build([E((0,.20,0),(.16,.24,.15),'403b4a'),E((0,.40,.02),(.125,.12,.12),'403b4a',0,.08),C((0,.38,.08),(0,.37,.20),.065,.032,'5b5466',0,.03),E((0,.375,.225),(.028,.024,.02),'e88a93',0,.008),E((.17,.20,.10),(.05,.055,.03),'e8a39c',1,.02,rotz(.5))],.024,eyes=eye(.062,.45,.115,.014)),legs=None)
cr['hen']=dict(b=build([E((0,.27,-.02),(.15,.14,.19),'b0532f'),E((0,.32,.10),(.105,.13,.10),'c4683a'),C((0,.33,-.14),(0,.48,-.26),.08,.035,'8a3a24')],.025),
  h=build([E((0,0,0),(.062,.068,.064),'c4683a'),C((0,-.005,.045),(0,-.018,.10),.022,.008,'eab93e',0,.01),E((0,.07,.01),(.014,.035,.045),'c9302c',0,.01),E((0,-.06,.05),(.016,.030,.014),'c9302c',0,.01)],.0135,eyes=eye(.048,.012,.036,.0115)),
  w=build([E((0,0,-.03),(.028,.075,.115),'8a3a24')],.022),wp=[.135,.29,.0],hp=[0,.50,.14],legs=[.05,0,0,.15,.013,'eab93e'])
cr['fly']=dict(b=build([E((0,0,-.05),(.055,.052,.08),'2c2a36'),E((0,.005,.05),(.045,.045,.04),'3a3746',0,.02),E((.032,.015,.075),(.030,.034,.026),'b23a2e',1,.006)],.0125),legs=None)
cr['fish']=dict(b=build([E((0,0,0),(.05,.09,.18),'e08a2c'),E((0,0,-.22),(.014,.09,.06),'d8662f',0,.04)],.02,eyes=eye(.045,.02,.10,.014)),legs=None)
buf=bytearray(); meta={}
def put(a):
    while len(buf)%4: buf.append(0)
    o=len(buf); buf.extend(a.tobytes()); return o
tot=0
for k,m in cr.items():
    mm={}
    for part in 'bhw':
        if part not in m: continue
        v,n,t,c=m[part]; tot+=len(t); mm[part]=[len(v),len(t)*3,put(np.round(v*8192).astype('<i2')),put(np.clip(np.round(n*127),-127,127).astype('i1')),put(np.round(np.clip(c,0,1)*255).astype('u1')),put(t.astype('<u2').reshape(-1))]
    for q in ('hp','wp','legs'):
        if m.get(q): mm[q]=m[q]
    meta[k]=mm; print(k,{p:mm[p][:2] for p in 'bhw' if p in mm})
json.dump(meta,open('src/gen/critters.json','w')); open('src/gen/critters.bin','wb').write(bytes(buf)); print(len(buf),tot)
