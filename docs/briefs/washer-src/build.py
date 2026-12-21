import json, re, os
dur = json.loads(open('lines.js').read()[len('window.LINES_DATA='):].split('\nwindow.CUES')[0].rstrip(';'))['dur']
e = open('engine8.js').read().replace('const DUR = 76.0;', f'const DUR = {dur};').replace('const W = 640, H = 480;', 'const W = 540, H = 960, PX = 2;')
def rep(a, b):
    global e
    assert a in e, a; e = e.replace(a, b)
rep("glCanvas.width = W; glCanvas.height = H;", "glCanvas.width = W * PX; glCanvas.height = H * PX;")
rep("antialias: false", "antialias: true"); rep("renderer.setPixelRatio(1); renderer.setSize(W, H, false);", "renderer.setPixelRatio(PX); renderer.setSize(W, H, false);")
rep("ctx.imageSmoothingEnabled = false;", "ctx.scale(PX, PX); ctx.imageSmoothingEnabled = true;")
rep("hud.width = W; hud.height = H; const h = hud.getContext('2d');", "hud.width = W * PX; hud.height = H * PX; const h = hud.getContext('2d'); h.scale(PX, PX);")
v = open('vertical_common.js').read()
assert 'fc.width = 32; fc.height = 32;' in v and 'drawFace(fg, 32,' in v
v = v.replace('fc.width = 32; fc.height = 32;', 'fc.width = 128; fc.height = 128;').replace('drawFace(fg, 32,', 'drawFace(fg, 128,').replace('g.imageSmoothingEnabled = false; g.drawImage(fc', 'g.imageSmoothingEnabled = true; g.drawImage(fc')
open('scene.js', 'w').write('\n'.join([e, v, open('kit2.js').read(), open('ep.js').read()]))
h = open('index.html').read(); h = h.replace('width="540" height="960"', 'width="1080" height="1920"'); open('index.html', 'w').write(h)
print('DUR', dur)
