import re,sys
sys.path.insert(0,'.')
s=open('../splash2/src.html').read()
def between(a,b): i=s.index(a); return s[i:s.index(b,i)]
T=between('const T={','const KEYS=')
sh=between('function cardSprite','async function load')+between('function star(','function slap(')+between('function slap(','const path=').replace('function slap(t)','function slap(t,HIT,BOOM,mid)').replace('g.rotate(-.1);g.font=','if(mid){mid();g.translate(0,62)}g.rotate(-.1);g.font=')
assert 'mid()' in sh
assert '292/' in sh and 'w=420' in sh
sh=sh.replace('292/','(L.max||292)/').replace('w=420','w=L.cw||420').replace('const q=4,','const q=3,')
css=open('/home/claude/pubby/src/ui/styles.css').read();th=[]
for t in 'classic pub modern deco neon warehouse'.split():
    b=re.search(r'html\[data-theme="%s"\], \[data-theme-preview="%s"\] \{(.*?)\n\}'%(t,t),css,re.S).group(1)
    th.append('html[data-theme=%s]{--t-font-body:%s}'%(t,re.search(r'--t-font-body: (.*?);',b).group(1)))
ff='\n'.join(re.findall(r'@font-face\{.*?\}',open('../splash2/index.html').read()))
h=open('head.html').read().replace('@FONTS@',ff).replace('@THEMES@','\n'.join(th))
open('index.html','w').write(h+T+open('tail.js').read().replace('//SHARED//',sh))
# pack: one json of pictures per style, fonts and thumbnails inside the page
import base64,json,os,io
from PIL import Image
os.makedirs('d',exist_ok=True)
u=lambda b,m:f'data:{m};base64,'+base64.b64encode(b).decode()
s=open('index.html').read()
s=re.sub(r'url\((fonts/[^)]+)\)',lambda m:'url('+u(open(m[1],'rb').read(),'font/woff2')+')',s)
th={}
for t in 'classic pub modern deco neon warehouse'.split():
    json.dump({f[:-5]:u(open(f'cards/{t}/{f}','rb').read(),'image/webp') for f in sorted(os.listdir(f'cards/{t}'))},open(f'd/{t}.json','w'),indent=0)
    b=io.BytesIO();Image.open(f'cards/{t}/back.webp').resize((84,118)).save(b,'WEBP',quality=80);th[t]=u(b.getvalue(),'image/webp')
def r(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
r("const t=T[k],o={t,words:{}};","const t=T[k],o={t,words:{}},P=await(await fetch(`d/${k}.json`)).json();")
r("i.src=`cards/${k}/${n}.webp`","i.src=P[n]")
r('src="cards/${k}/back.webp"','src="${TH[k]}"')
r("const MO=","const TH="+json.dumps(th)+";\nconst MO=")
os.makedirs('pub',exist_ok=True);open('pub/index.html','w').write(s);os.system('rm -rf pub/d; cp -r d pub/')
