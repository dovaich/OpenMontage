import sys
from PIL import Image,ImageDraw
out=sys.argv[1];ts=[float(x) for x in sys.argv[2].split(',') if x];W,H=int(sys.argv[3]) if len(sys.argv)>3 else 270,0;H=W*16//9
c=min(8,len(ts));r=-(-len(ts)//c);S=Image.new('RGB',(c*W,r*H))
for i,t in enumerate(ts):
    im=Image.open(f'st/t{t:.2f}.jpg').resize((W,H),Image.LANCZOS);ImageDraw.Draw(im).text((4,4),f'{t:.2f}',fill='red');S.paste(im,(i%c*W,i//c*H))
S.save(out,quality=88)
