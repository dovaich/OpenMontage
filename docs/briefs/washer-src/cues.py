# word cues inside the lines (seconds, absolute): sheet pull, invention card, "brings back anything", the glove
import json,sys
D=json.loads(open('lines.js').read()[len('window.LINES_DATA='):].split('\nwindow.CUES')[0].rstrip(';'))['lines']
v3=D[2]['vox'];v11=D[10]['vox']
C=dict(sheet=v3[1][1]+0.1,card=v3[2][0]+0.5,up=v3[3][0],glove=v11[1][0]+0.1)
C.update({k:float(x) for k,x in (a.split('=') for a in sys.argv[1:])})
s=open('lines.js').read().split('\nwindow.CUES')[0];open('lines.js','w').write(s+'\nwindow.CUES='+json.dumps(C)+';');print(C)
