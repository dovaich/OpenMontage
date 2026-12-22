import json
K='../../../docs/briefs/doc-toolkit/'
kit=open('../../washer/build/kit2.js').read();dlg=kit[kit.index('drawDialogueV = function'):].replace("l.s !== 'anno'","l.s !== 'narr'")
dur=json.loads(open('lines.js').read()[len('window.LINES_DATA='):-1])['dur']
e=open('engine8.js').read()
for a,b in [('const DUR = 76.0;',f'const DUR = {dur};'),('const W = 640, H = 480;','const W = 540, H = 960, PX = 2;'),("glCanvas.width = W; glCanvas.height = H;","glCanvas.width = W * PX; glCanvas.height = H * PX;"),
 ("antialias: false","antialias: true"),("renderer.setPixelRatio(1); renderer.setSize(W, H, false);","renderer.setPixelRatio(PX); renderer.setSize(W, H, false);"),("ctx.imageSmoothingEnabled = false;","ctx.scale(PX, PX); ctx.imageSmoothingEnabled = true;"),
 ("hud.width = W; hud.height = H; const h = hud.getContext('2d');","hud.width = W * PX; hud.height = H * PX; const h = hud.getContext('2d'); h.scale(PX, PX);")]:
    assert a in e,a;e=e.replace(a,b)
open('scene.js','w').write('\n'.join([e]+[open(p).read() for p in ('samir_car.js','vertical_common.js',K+'common.js',K+'cars.js','street.js','bus.js','ep.js')]+[dlg]))
s=open('scene.js').read();a="import * as THREE from 'three';";assert a in s
s=s.replace(a,a+"\nawait Promise.all([document.fonts.load('10px PS2P'), document.fonts.load('20px Lalezar', 'ع'), document.fonts.load('700 20px ReemKufi', 'ع')]);",1);open('scene.js','w').write(s)
h=open('index.html').read().replace('width="540" height="960"','width="1080" height="1920"');open('index.html','w').write(h);print('DUR',dur)
