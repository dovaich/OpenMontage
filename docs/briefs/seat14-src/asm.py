# fake: python3 asm.py fake | real: python3 asm.py  (needs cuts.json {key:[start,end]} in take seconds)
import json,sys,re,wave,numpy as np
from script import S,TAIL
SR=44100;fake=len(sys.argv)>1
def rms(x): return float(np.sqrt(np.mean(x**2)+1e-12))
def voiced(x,ms=0.13):
    h=SR//100;e=np.array([rms(x[i:i+h]) for i in range(0,len(x)-h,h)]);sp=e>max(0.012,np.percentile(e,95)*0.07);out=[];i=0
    while i<len(sp):
        if sp[i]:
            j=i;last=i
            while j<len(sp) and j-last<ms*100:
                if sp[j]: last=j
                j+=1
            if last-i>5: out.append([i/100,(last+1)/100])
            i=j
        else: i+=1
    return out
phr=lambda s:[p for p in re.split(r'(?<=[!؟?.،…:])\s+',s) if p.strip()]
if not fake:
    C=json.load(open('cuts.json'));R={}
    for r in ('r1','r2','r3'):
        w=wave.open(f'../assets/audio/google/{r}_44.wav');R[r]=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768
cl=[]
for k,s,r,pb,ar,en in S:
    if fake:
        v=[];u=0.05
        for p in phr(ar): d=max(0.45,len(p)/11.5);v.append([u,u+d]);u+=d+0.45
        cl.append([np.zeros(int((u-0.35)*SR)),v,1,[p for p,_ in v]])
    else:
        a,b,P=C[k];x=R[r][max(0,int((a-0.05)*SR)):int((b+0.12)*SR)].copy();v=voiced(x);cl.append([x,v,rms(np.concatenate([x[int(p*SR):int(q*SR)] for p,q in v])),[p-max(0,a-.05) for p in P]])
med=np.median([c[2] for c in cl]);t=0;L=[];out=[]
for (k,s,r,pb,ar,en),(x,v,vr,ps) in zip(S,cl):
    t=round(t+pb,3);g=float(np.clip(med/vr,0.35,3));y=x*g;f=int(0.012*SR);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f);out.append((int(t*SR),y));t1=round(t+len(y)/SR,3)
    L.append(dict(id=k,s=s,t0=t,t1=t1,ar=ar,en=en,gain=round(g,2),ph=[round(t+p,2) for p in ps],vox=[[round(t+p,2),round(t+q,2)] for p,q in v]));t=t1
for i,l in enumerate(L): l['gap_after']=round(L[i+1]['t0']-l['t1'],2) if i+1<len(L) else 0.4
DUR=round(t+TAIL,1);buf=np.zeros(int(DUR*SR)+SR)
for i,y in out: buf[i:i+len(y)]+=y
D=dict(title='الراكب رقم ١٤',dur=DUR,lines=L);json.dump(D,open('../artifacts/lines.json','w'),ensure_ascii=False,indent=1)
open('lines.js','w').write('window.LINES_DATA='+json.dumps(D,ensure_ascii=False)+';')
if fake: env=[0.5+0.5*np.sin(i*0.9) if any(p<=i/30<q for l in L for p,q in l['vox']) else 0 for i in range(int(DUR*30)+2)]
else:
    buf=np.clip(buf,-1,1);w=wave.open('../assets/audio/dialogue.wav','wb');w.setparams((1,2,SR,0,'NONE',''));w.writeframes((buf[:int(DUR*SR)]*32767).astype(np.int16).tobytes());w.close()
    h=SR//30;e=np.array([rms(buf[i:i+h]) for i in range(0,int(DUR*SR),h)]);env=np.clip(e/np.percentile(e[e>0.003],95),0,1)
open('env.js','w').write('window.ENV='+json.dumps(dict(fps=30,env=[round(float(e),3) for e in env]))+';')
for l in L: print(l['id'],l['t0'],l['t1'],l['gain'],len(phr(l['ar']))==len(l['ph']))
print('DUR',DUR)
