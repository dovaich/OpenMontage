# bash chk.sh [scene,scene...] : rebuild, two stills per scene, tile
python3 build.py && node marks.cjs > marks.json; head -c 90 marks.json; echo
python3 - "$1" <<'P'
import json,sys
m=json.load(open('marks.json'));c=sorted((v,k[2:]) for k,v in m.items() if k[:2]=='c_');c.append((m['DUR'],'end'));w=sys.argv[1].split(',') if sys.argv[1] else None
t=[]
for (a,k),(b,_) in zip(c,c[1:]):
    if not w or k in w: t+=[a+(b-a)*.15,a+(b-a)*.85]
open('tl.txt','w').write(','.join(f'{x:.2f}' for x in t)+',')
P
node render_par.cjs st 30 4 $(cat tl.txt)
python3 - <<'P'
import subprocess
t=[x for x in open('tl.txt').read().split(',') if x]
for i in range(0,len(t),16): subprocess.run(['python3','sheet.py',f'/tmp/claude-0/s/923943161443/scratchpad/s{i//16}.jpg',','.join(t[i:i+16])+',','250'])
P
