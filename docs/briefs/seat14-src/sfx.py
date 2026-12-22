# sound design + Lyria music beds + ducking for «seat14». times come from marks.json and lines.json (output seconds)
import json,wave,os,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;M=json.load(open('marks.json'));D=json.load(open('../artifacts/lines.json'));LN={l['id']:l for l in D['lines']};DUR=D['dur'];N=int(DUR*SR)+SR;rs=np.random.RandomState(14)
C=lambda n:M['c_'+n];order=sorted((v,k[2:]) for k,v in M.items() if k[:2]=='c_');E=lambda n:next((order[i+1][0] if i+1<len(order) else DUR) for i,(v,k) in enumerate(order) if k==n)
tt=lambda d:np.arange(int(d*SR))/SR;nz=lambda d:rs.uniform(-1,1,int(d*SR))
def flt(x,f,k='low',o=2): return sosfilt(butter(o,np.array(f)/(SR/2),k,output='sos'),x)
def edge(x,a=.05,r=.05):
    x=x.copy();n=len(x);p,q=min(n//2,int(a*SR)),min(n//2,int(r*SR));x[:p]*=np.linspace(0,1,p);x[n-q:]*=np.linspace(1,0,q);return x
sfx=np.zeros((N,2));amb=np.zeros((N,2));mus=np.zeros((N,2))
def put(b,x,t,g=1.,pan=0.):
    i=int(t*SR);
    if i<0: x=x[-i:];i=0
    x=x[:max(0,N-i)];st=x if x.ndim==2 else np.stack([x*min(1,1-pan),x*min(1,1+pan)],1);b[i:i+len(st)]+=st*g
sin=lambda f,d:np.sin(2*np.pi*f*tt(d))
def reverb(x,d=1.6,wet=.35): ir=nz(d)*np.exp(-tt(d)*4.2/d);ir=flt(ir,3200);ir/=np.sqrt((ir**2).sum());return np.concatenate([x,np.zeros(len(ir)-1)])+wet*fftconvolve(x,ir)
def boom(t,g=.5,d=2.6,f=40): x=np.sin(2*np.pi*(f*tt(d)+f*.5*(1-np.exp(-tt(d)*9))/9*2))*np.exp(-tt(d)*1.7);put(sfx,edge(x,.004,.3),t,g)
def engine(d,rpm=13.,rough=.5):  # old diesel: firing pulses + body resonance + rattle
    t=tt(d);w=1+.02*np.sin(2*np.pi*.37*t)+.012*np.sin(2*np.pi*1.1*t);ph=np.cumsum(rpm*w)/SR;x=np.zeros(len(t))
    for k,a in [(1,.5),(2,1),(3,.5),(4,.7),(6,.35),(8,.25)]: x+=a*np.sin(2*np.pi*k*ph*2+k)
    p=(ph*2)%1;rat=flt(nz(d),[500,2600],'band')*np.exp(-p*7)*rough;return flt(x,260)*.35+rat*.35
def clink(t,g=.2,f=3100,pan=0): d=.5;x=sum(a*sin(f*r,d)*np.exp(-tt(d)*k) for r,a,k in [(1,1,11),(1.51,.6,15),(2.32,.4,22),(2.94,.25,30)]);put(sfx,edge(reverb(x,.7,.2),.001,.1),t,g,pan)
def wind(a,b,g=.5): d=b-a;t=tt(d);x=flt(nz(d),[180,700],'band')*(.55+.45*np.sin(2*np.pi*.13*t+a))+flt(nz(d),[900,1500],'band')*.18*(.5+.5*np.sin(2*np.pi*.21*t));y=np.roll(x,900);put(amb,edge(np.stack([x,y],1),.4,.4) if False else np.stack([edge(x,.4,.4),edge(y,.4,.4)],1),a,g)
def step(t,g=.2): d=.14;put(sfx,flt(nz(d),900)*np.exp(-tt(d)*34),t,g)
def door(t,g=.35):  # sliding door: rail rumble then latch clunk
    d=1.5;x=flt(nz(d),[160,1400],'band')*(.6+.4*np.sin(2*np.pi*17*tt(d)))*np.minimum(1,tt(d)*4);put(sfx,edge(x,.05,.1),t,g);k=.35;put(sfx,reverb((sin(110,k)+flt(nz(k),2000))*np.exp(-tt(k)*20),.8,.25),t+d-.05,g*1.4)
def heart(a,b,bpm0,bpm1,g=.5):
    t=a
    while t<b: 
        for o,s in((0,1),(.19,.7)): d=.24;put(sfx,sin(52,d)*np.exp(-tt(d)*16),t+o,g*s)
        t+=60/(bpm0+(bpm1-bpm0)*(t-a)/(b-a))
def ring(t,g=.16): 
    d=1.1;x=sum(np.where((tt(d)*7%1)<.5,sin(f,d),0) for f in(880,1108))+.4*np.where((tt(d)*7%1)>=.5,sin(1318,d),0);put(sfx,edge(reverb(x,.5,.15)),t,g);put(sfx,edge(flt(np.sign(sin(155,.9))*.6,500)),t,g*1.4)
def riser(a,b,g=.05): d=b-a;t=tt(d);x=(sin(1975,d)+sin(2093,d)+.7*sin(1864,d))*(t/d)**2.4;put(sfx,edge(x,.1,.02),a,g)
# --- ambience: night wind outside, engine inside, water when they turn
outs=[(0,C('driver')),(C('board'),C('sit')),(C('mom'),C('help')),(C('mom2'),C('morn')),(C('year'),DUR)]
for a,b in outs: wind(a,b,.42)
eng=[(0,C('door0'),.32,'in'),(C('door0'),C('walk'),.2,''),(C('stop'),C('driver'),.3,'in'),(C('driver'),C('board'),.2,''),(C('board'),C('sit'),.22,''),(C('sit'),C('blank')-.1,.2,''),(C('n'+'ile') if 'c_nile' in M else C('sink'),M['T_HIT'],.24,''),(C('stop87'),C('took'),.24,'out'),(C('year')+max(1,(E('year')-C('year'))*.5),C('mirror'),.24,'in'),(C('away'),DUR,.2,'')]
for a,b,g,m in eng:
    d=b-a;x=engine(d,13 if m!='in' else 15);k=np.ones(len(x));t=tt(d)
    if m=='in':k=np.clip(t/min(d*.75,5),0.02,1)**1.6
    if m=='out':k=np.clip(1-t/(d*.95),.03,1)**1.4
    put(amb,edge(x*k,.08,.08),a,g)
for a,b in [(C('blank'),C('mom')),(C('help'),C('mom2')),(M['T_HIT'],C('stop87'))]:
    d=b-a;x=flt(nz(d),240)*2.2+flt(nz(d),[300,600],'band')*.2;put(amb,edge(x,.15,.1),a,.34)
    for i in range(int(d*7)): e=.05+rs.rand()*.07;t=tt(e);f=380+rs.rand()*700;put(sfx,edge(np.sin(2*np.pi*(f*t+f*3*t*t))*np.sin(np.pi*t/e),.004,.01),a+rs.rand()*d*.97,.05+.05*rs.rand(),rs.uniform(-.6,.6))
for i in range(9): t0=C('morn')+.4+i*.55+rs.rand()*.3; d=.16;f=2700+800*np.sin(tt(d)*55); 
for a,b in [(C('morn'),C('sink')),(C('took'),C('year'))]:
    t0=a+.3
    while t0<b-.4: d=.16;put(amb,edge(np.sin(2*np.pi*np.cumsum(2700+800*np.sin(tt(d)*(45+rs.rand()*25)))/SR)*np.exp(-tt(d)*12)),t0,.03,rs.uniform(-.7,.7));t0+=.5+rs.rand()*1.3
for a,b in [(C('stop87'),C('took')),(C('sink'),M['T_HIT'])]: d=b-a;put(amb,edge(flt(nz(d),500)*(.5+.5*np.sin(2*np.pi*.35*tt(d))),.3,.3),a,.22)
# --- events
boom(0.02,.45);door(M['T_DOOR'],.3);boom(LN['n1b']['vox'][-1][0]-.05,.4)
t=C('walk')+.2
while t<C('stop')-.1: step(t,.24);t+=np.pi/6.2
d=1.0;x=flt(nz(d),[1500,3300],'band')*.3+sum(sin(f,d) for f in(2130,2390))*.2;put(sfx,edge(x*np.sin(np.pi*tt(d)/d),.05,.2),M['T_STOP']-1.0,.16);door(M['T_STOP']+.5,.36)
for i in range(4): step(C('board')+.3+i*.42,.2)
boom(M['T_HAND'],.3,1.8)
for a in [M['T_HAND']+.2,M['T_TAKE'],*M['T_P']]: d=.3;put(sfx,flt(nz(d),[1200,6000],'band')*np.sin(np.pi*tt(d)/d)**2,a,.1)
for i in range(3): clink(M['T_BACK']+.55+i*.1,.17,3000+i*260);clink(C('coins')+.38+i*.16,.2,2800+i*330)
clink(C('coins')+.95,.1,3500)
for a,b in [(C('coins'),E('coins')),(C('palm'),E('palm'))]:
    t0=a+.5
    while t0<b: d=.14;t=tt(d);put(sfx,reverb(np.sin(2*np.pi*(900*t+2600*t*t))*np.exp(-t*26),.9,.4),t0,.09);t0+=1.8*.34+.3
riser(C('woman')-2.2,LN['w1']['t0']-.1,.02);boom(LN['w1']['t0']-.15,.3)
heart(C('pull'),M['T_TURN']-.2,72,118,.42)
riser(C('turn')+.3,M['T_TURN'],.035);d=.35;put(sfx,reverb(flt(nz(d),[300,2500],'band')*np.sin(np.pi*tt(d)/d),1.2,.5),M['T_TURN']-.02,.35);boom(M['T_TURN']+.05,.6,3,38)
boom(LN['n7b']['t0']-.1,.6,3.4,34);d=2.6;put(sfx,edge(reverb(sum(sin(f*(1+.004*k),d)*np.exp(-tt(d)*.9) for k,f in enumerate((466,493,523,554))),2,.6),.25,.8),LN['n7b']['t1']-.1,.028)
t=M['T_RING']
while t<LN['m1']['t0']-.35: ring(t);t+=1.45
for l in('m1',): d=.12;put(sfx,sin(1200,d)*np.exp(-tt(d)*30),LN[l]['t0']-.22,.1)
boom(LN['d5']['t0']-.25,.35);boom(C('empty')+.1,.25);boom(M['T_OPEN'],.3);[clink(M['T_OPEN']+.35+i*.13,.1,2900+i*300) for i in range(3)]
hit=M['T_HIT'];d=2.2;put(sfx,edge(flt(nz(d),1800)*np.exp(-tt(d)*2.2)+flt(nz(d),300)*np.exp(-tt(d)*1.6)*1.5,.01,.3),hit,.6);boom(hit,.7,3,36)
boom(LN['s4']['vox'][-1][0]-.05,.45,3,36)
for t in M['T_CNT']: d=.05;put(sfx,reverb(sin(1500,d)*np.exp(-tt(d)*80),.8,.3),t-.05,.22)
boom(M['T_CNT'][3]-.05,.4)
heart(C('lift14'),M['T_LIFT'],62,96,.42);riser(M['T_LIFT']-1.2,M['T_LIFT']+.9,.03);boom(M['T_LIFT']+.75,.55,3,36);boom(LN['n11d']['t0']-.1,.65,3.6,33)
boom(LN['n11e']['vox'][-1][0]-.05,.5,3,36)
# --- music: Lyria beds, gain per section; [file, start, end, offset in file, gain]
def load(f):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout;x=np.frombuffer(r,np.float32).reshape(-1,2).astype(float);a=np.abs(x).max(1);i=np.argmax(a>.01);x=x[i:];return x/np.sqrt((x**2).mean())*.1
Q='../assets/music/';have=os.path.exists(Q+'h1_dread.mp3')
if have:
    h1,h2,h3=[load(Q+f) for f in('h1_dread.mp3','h2_tension.mp3','h3_sorrow.mp3')]
    def bed(x,a,b,off,g,fi=1.5,fo=1.2):
        d=b-a;n=int(d*SR);y=x[int(off*SR):]
        while len(y)<n: k=int(3*SR);f=np.linspace(0,1,k)[:,None];z=x.copy();y=np.concatenate([y[:-k],y[-k:]*(1-f)+z[:k]*f,z[k:]])
        y=y[:n].copy();i,j=int(min(fi,d/2)*SR),int(min(fo,d/2)*SR);y[:i]*=np.sin(np.linspace(0,np.pi/2,i))[:,None];y[n-j:]*=np.cos(np.linspace(0,np.pi/2,j))[:,None];put(mus,y,a,g)
    bed(h1,0,C('look')+1,0,1.0,.3,2.5); bed(h2,C('look')-1,M['T_TURN']-.12,0,1.05,2.5,.1)
    bed(h2,LN['n7b']['t1']+.3,LN['n7c']['t0'],40,.7,1,.3); bed(h2,LN['d4']['t0']-.3,LN['d5']['t0']-.35,45,.95,.5,.2)
    bed(h1,C('empty')+.2,C('morn')+.8,30,.95,1.5,1.5); bed(h3,C('morn')+.2,LN['s4']['t1']+2.4,0,1.1,1.5,2.0)
    bed(h1,C('year')+.2,M['T_LIFT']-.1,8,1.0,1.5,.3); bed(h2,LN['n11d']['t1']+.4,M['T_LOOP']+1.0,30,.85,.8,2.0); bed(h1,M['T_LOOP']-.3,DUR,0,.9,1.0,.15)
# silences before the scares
for a,b in [(M['T_TURN']-.55,M['T_TURN']-.03),(LN['n7a']['t1']+.5,LN['n7b']['t0']-.12),(LN['n11c']['t1']+.35,LN['n11d']['t0']-.12)]:
    i,j=int(a*SR),int(b*SR);f=int(.12*SR)
    for z in(mus,amb): z[i:i+f]*=np.linspace(1,.08,f)[:,None];z[i+f:j]*=.08
w=wave.open('../assets/audio/dialogue.wav');dia=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768;dia=np.pad(dia,(0,max(0,N-len(dia))))[:N]
for a,b in [(LN[k]['t0']-.05,LN[k]['t1']+.1) for k in('m1','m2')]: i,j=int(a*SR),int(b*SR);dia[i:j]=flt(dia[i:j],[320,3400],'band')*1.55  # mom is on the phone
k=int(.05*SR);e=np.sqrt(fftconvolve(dia**2,np.ones(k)/k,'same').clip(0));lvl=np.sqrt((dia[np.abs(dia)>.02]**2).mean());dia*=.13/lvl;act=np.clip(e/(.35*lvl),0,1);k=int(.35*SR);act=fftconvolve(act,np.hanning(k)/np.hanning(k).sum(),'same').clip(0,1)[:,None]
MG=.62;out=dia[:,None]+mus*MG*(1-.55*act)+sfx*.5*(1-.25*act)+amb*.34*(1-.4*act);out=out[:int(DUR*SR)]
db=lambda x:round(20*np.log10(np.sqrt((x**2).mean())+1e-9),1);v=act[:len(out),0]>.7;print('voice',db(dia[:len(out)][v]),'music under voice',db((mus[:len(out)]*MG*(1-.55*act[:len(out)]))[v]),'amb',db((amb[:len(out)]*.34*.6)[v]),'sfx',db((sfx[:len(out)]*.5*.75)[v]),'music',have)
out=np.tanh(out/np.abs(out).max()*1.25)/np.tanh(1.25)*.95;o=wave.open('../assets/audio/final_mix.wav','wb');o.setparams((2,2,SR,0,'NONE',''));o.writeframes((out*32767).astype(np.int16).tobytes());o.close();print('mix',len(out)/SR)
