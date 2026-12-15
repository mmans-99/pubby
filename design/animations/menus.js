/* Menu transition concept, laid over the real Pubby 4.5.0 screens. */
(()=>{
const LOGO=/*LOGOS*/;
let speed=1,on=true;const RM=matchMedia('(prefers-reduced-motion:reduce)');
const EO='cubic-bezier(.2,.8,.25,1)',BK='cubic-bezier(.3,1.45,.5,1)',EI='cubic-bezier(.5,0,.8,.4)';
const css=document.createElement('style');css.textContent=`
.fxg{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:60;color:var(--t-text);font-family:var(--t-font-body)}
.fxg.low{z-index:5}.fxg main{position:absolute;left:0;right:0;width:100%}
.logo-img{width:min(86vw,340px);aspect-ratio:340/212;max-height:36vh;object-fit:contain;display:block}
html body .sheet,html body .overlay{animation:none}
.fxpill{position:absolute;pointer-events:none;z-index:0}
.fxmv{position:relative;isolation:isolate}.fxmv>button{position:relative;z-index:1}.fxmv>button.on{background:transparent!important;box-shadow:none!important}
.fxcard{position:absolute;width:var(--w);aspect-ratio:5/7;border-radius:7%/5%;background:var(--t-back-img) center/100% 100% no-repeat;box-shadow:0 8px 22px rgba(0,0,0,.45);will-change:transform}
.fxcard.flat{box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.fxcover{position:absolute;inset:0;z-index:9;border-radius:inherit;background:var(--t-back-img) center/100% 100% no-repeat}
.fxon .card-back.flying{display:none}.fxon .deck.shuffling .card-back{visibility:hidden}.fxon .hand.fresh .card{animation:none}
.fxdeal.fxon .table-seat.not-turn{opacity:1}.fxdeal.fxon .seat-quiet.turn .edge-back{filter:none}.fxdeal.fxon .table-seat,.fxdeal.fxon .table-seat *{animation:none!important}
.sound-sheet .sheet-head{top:-16px!important}
#fxbar{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:90;display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(0,0,0,.72);font:600 12px system-ui,sans-serif}
#fxbar button{min-height:32px;padding:0 11px;border-radius:999px;background:none;color:#fff;font:inherit;box-shadow:none;text-transform:none;letter-spacing:0}
#fxbar button[aria-pressed=true]{background:#fff;color:#111}
.screen:not(.game){padding-bottom:64px}.sheet{padding-bottom:64px!important}button.sticky{bottom:50px!important}body:has(main.game) #fxbar{top:54px;bottom:auto;opacity:.75}
@media(orientation:landscape) and (max-height:520px){#fxbar{left:auto;right:6px;transform:none}}
`;document.head.append(css);
const act=()=>on&&!RM.matches;
// One running animation per element; it can be picked up again after the app redraws.
const an=(el,kf,ms,o={})=>{const a=el.animate(kf,{duration:ms,easing:EO,fill:'backwards',...o});a.playbackRate=speed;return a};
const ghost=(low)=>{const g=document.createElement('div');g.className='fxg'+(low?' low':'');g.setAttribute('aria-hidden','true');document.body.append(g);return g};
const keyOf=m=>!m?'':m.classList.contains('home')?'home':m.classList.contains('bye')?'bye':/\bgame\b/.test(m.className)?'game':'page:'+(m.querySelector('.top-bar h1')?.textContent||'');
const kids=m=>m?[...m.children].filter(e=>getComputedStyle(e).display!='none'):[];
const homeParts=m=>[m.querySelector('.logo'),...m.querySelectorAll(':scope>.stack>*,:scope>button,:scope>p')].filter(Boolean);
const oldMain=(m,g)=>{const c=m.cloneNode(true),r=m.getBoundingClientRect();c.style.cssText+=`;top:${r.top}px;min-height:0;height:${r.height}px;max-width:none;margin:0;left:${r.left}px;width:${r.width}px;right:auto`;c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));g.append(c);return c};
let cur=null;// the running page change: {key,start,run}
function enter(m,dir,at){const items=keyOf(m)=='home'?homeParts(m):kids(m),home=keyOf(m)=='home';
 items.forEach((e,i)=>{const d=110+Math.min(i,9)*20,logo=e.classList.contains('logo');
  const kf=logo?[{opacity:0,transform:'translateY(-46px) scale(.86)'},{opacity:1,transform:'none'}]
   :home?[{opacity:0,transform:`translate(${dir*70}px,10px) rotate(-2deg)`},{opacity:1,transform:'none'}]
   :[{opacity:0,transform:`translate(${dir*54}px,14px) rotate(${dir*1.2}deg)`},{opacity:1,transform:'none'}];
  const a=an(e,kf,logo?320:240,{delay:d,easing:logo?BK:EO});if(at)a.currentTime=at})}
function leave(old,dir){const g=ghost(true),c=oldMain(old,g),home=keyOf(old)=='home';
 const items=home?homeParts(c):[c];items.forEach((e,i)=>{const logo=e.classList.contains('logo');
  an(e,[{opacity:1,transform:'none'},logo?{opacity:0,transform:'translateY(-60px) scale(.8)'}:{opacity:0,transform:`translate(${-dir*(home?120:70)}px,0) rotate(${home?-dir*3:0}deg)`}],130,{delay:home&&!logo?i*7:0,easing:EI,fill:'both'})});
 setTimeout(()=>g.remove(),200/speed)}
// Starting or leaving a game: rows of card backs slide over from both sides, hold, and slide on out.
const frames=n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()});
let covered=false;
async function cover(){const G=ghost();G.style.zIndex=80;const W=innerWidth,H=innerHeight,w=Math.max(150,Math.min(W,H)*.5),h=w*1.4,cols=Math.ceil(W/(w*.56))+2,rows=Math.ceil(H/(h*.5))+1,base=document.createElement('div');
 base.style.cssText='position:absolute;inset:0;background:var(--t-bg);opacity:0';G.append(base);const far=W+w*1.4,R=[];
 for(let r=0;r<rows;r++){const row=document.createElement('div');row.style.cssText=`position:absolute;left:0;top:${r*h*.5-h*.32}px;width:${W}px;height:${h}px;will-change:transform;transform:translateX(${r%2?far:-far}px)`;
  for(let c=0;c<cols;c++){const e=document.createElement('div');e.className='fxcard flat';e.style.cssText=`--w:${w}px;left:${c*w*.56-w*.5}px;top:0;transform:rotate(${((r*7+c*5)%7-3)*2}deg)`;row.append(e)}G.append(row);R.push(row)}
 await frames(2);
 const go=R.map((e,i)=>an(e,[{transform:`translateX(${i%2?far:-far}px)`},{transform:'none'}],340,{delay:i*15,easing:'cubic-bezier(.25,.7,.3,1)',fill:'both'}));
 an(base,[{opacity:0},{opacity:1}],80,{delay:260+rows*15,fill:'both'});
 await Promise.all(go.map(x=>x.finished));
 return async()=>{await frames(2);base.remove();const o=R.map((e,i)=>an(e,[{transform:'none'},{transform:`translateX(${i%2?-far:far}px)`}],360,{delay:i*14,easing:'cubic-bezier(.4,0,.8,.75)',fill:'both'}));await Promise.all(o.map(x=>x.finished));G.remove()}}
async function sweep(old){const g=ghost(true);g.style.zIndex=55;g.style.background='var(--t-bg-art),var(--t-bg)';oldMain(old,g);const open=await cover();g.remove();open()}
let pass=false;
document.addEventListener('click',e=>{const b=e.target.closest?.('main button');if(!b||pass||!act())return;const t=b.textContent.trim();if(b.disabled||!/^(Start game|Carry on game)/.test(t))return;
 e.stopImmediatePropagation();e.preventDefault();if(covered)return;covered=true;
 cover().then(open=>{const n=b.isConnected?b:[...document.querySelectorAll('main button')].find(x=>x.textContent.trim()==t);window.__fxHold=430/speed;pass=true;n?.click();pass=false;window.__fxHold=0;open();covered=false})},true);
// The shuffle: cut, riffle card by card, bridge, square up
window.__fxShuffle=hold=>{if(act())setTimeout(()=>requestAnimationFrame(shuffle),hold)};
function shuffle(){const d=root.querySelector('.deck.shuffling');if(!d)return;const q=d.getBoundingClientRect(),G=ghost(true),N=20,m=(N-1)/2,k=1.5,ms=1250;
 for(let i=0;i<N;i++){const e=document.createElement('div');e.className='fxcard';e.style.cssText=`--w:${q.width}px;left:${q.left}px;top:${q.top}px;box-shadow:${i?'0 1px 2px rgba(0,0,0,.28)':'0 8px 20px rgba(0,0,0,.45)'}`;G.append(e);const L=i%2?1:-1,a=.22+i/N*.3,sy=-(i>>1)*1.3,f=(o,x,y,r,z,ez='ease-in-out')=>({offset:o,transform:`translate(${x}px,${y}px) rotate(${r}deg) scale(${z})`,easing:ez});
  an(e,[f(0,0,0,0,1),f(.15,L*62,sy,L*9,k),f(a,L*62,sy,L*9,k,'ease-in'),f(a+.055,L*30,-34-i*.4,L*3,k,'ease-out'),f(a+.11,0,-i*.7,0,k),f(.67,0,-i*.7,0,k),f(.77,(i-m)*7,-(1-((i-m)/m)**2)*26,(i-m)*2.4,k),f(.88,0,-i*.5,0,k),f(1,0,0,0,1)],ms,{easing:'linear',fill:'both'})}
 setTimeout(()=>G.remove(),(ms+70)/speed)}
// The deal: solid cards fly in an arc and land in their place in the fan; yours pile up, then turn over
let D0=null,pend={},dG=null,flipS=null;
const cnt=e=>Number((e.querySelector('.disc-count,.pill-count')?.textContent||'0').replace(/\D/g,''))||0;
const hideLast=()=>{for(const e of root.querySelectorAll('[data-seat]')){const b=[...e.querySelectorAll('.edge-back')],n=pend[e.dataset.seat]||0;b.forEach((x,i)=>x.style.visibility=i>=b.length-n?'hidden':'')}};
const pileAt=()=>{const p=root.querySelector('.me-pill');if(!p)return null;const q=p.getBoundingClientRect();return{x:q.left+q.width/2,y:q.top-38}};
function pile(n){const P=pileAt();if(!P||!dG)return;let h=dG.querySelector('.mine');if(!h){h=document.createElement('div');h.className='mine';dG.append(h)}h.replaceChildren(...Array.from({length:Math.min(n,18)},(_,i)=>{const c=Math.min(n,18),o=i-(c-1)/2,st=Math.min(12,150/c),e=document.createElement('div');e.className='fxcard';e.style.cssText=`--w:42px;left:${P.x-21+o*st}px;top:${P.y-29+o*o*.28}px;transform:rotate(${o*2.4}deg);box-shadow:0 1px 3px rgba(0,0,0,.35)`;return e}))}
function launch(id,from,i=0,ms=340){const s=root.querySelector(`[data-seat="${id}"]`);if(!s||!dG)return;let x,y,r=0,w;const me=s.classList.contains('me-pill');
 if(me){const P=pileAt(),n=Math.min(cnt(s),18),o=(n-1)/2;x=P.x+o*Math.min(12,150/n);y=P.y+o*o*.28;r=o*2.4;w=42}else{const b=[...s.querySelectorAll('.edge-back')],t=b[b.length-(pend[id]||1)]||b[b.length-1]||s,q=t.getBoundingClientRect();x=q.left+q.width/2;y=q.top+q.height/2;w=parseFloat(getComputedStyle(t).width)||35;r=s.className.includes('edge-left')?90:s.className.includes('edge-right')?-90:0}
 const e=document.createElement('div');e.className='fxcard';e.style.cssText=`--w:${from.w}px;left:${from.x-from.w/2}px;top:${from.y-from.w*.7}px;z-index:3;box-shadow:0 5px 12px rgba(0,0,0,.4)`;dG.append(e);const dx=x-from.x,dy=y-from.y,l=Math.hypot(dx,dy)||1,bx=-dy/l*24,by=dx/l*24,z=w/from.w,R=r+(dx>=0?360:-360);
 const a=an(e,[{transform:'none'},{transform:`translate(${dx*.5+bx}px,${dy*.5+by}px) rotate(${R*.55}deg) scale(${(1+z)/2*1.15})`},{transform:`translate(${dx}px,${dy}px) rotate(${R}deg) scale(${z})`}],ms,{delay:i,easing:'cubic-bezier(.3,.5,.35,1)',fill:'both'});
 a.onfinish=()=>{e.remove();if(pend[id])pend[id]--;hideLast();if(me&&D0)pile(Math.max(0,(D0.c[id]||0)-(pend[id]||0)))}}
function dealing(){const deck=root.querySelector('#deck'),sh=root.querySelector('.deck.shuffling');document.body.classList.toggle('fxdeal',!!deck||!!sh);
 if(deck){const q=deck.getBoundingClientRect(),from={x:q.left+q.width/2,y:q.top+q.height/2,w:q.width},left=Number(deck.querySelector('.deck-count')?.textContent)||0,c={};
  const n=Math.ceil(left/7);[...deck.querySelectorAll('.card-back')].forEach((e,i)=>{e.style.transform='none';e.style.boxShadow=i?'none':Array.from({length:n},(_,k)=>`0 ${k+1}px 0 ${k%2?'#b9b2a2':'#f3eddd'}`).join(',')+`,0 ${n+6}px 14px rgba(0,0,0,.5)`});
  root.querySelectorAll('[data-seat]').forEach(e=>c[e.dataset.seat]=cnt(e));
  if(!D0||left>D0.left){D0=null;pend={};dG?.remove();dG=ghost(true)}
  const was=D0?.c||{};D0={c,left,from,P:pileAt()};const me=root.querySelector('.me-pill')?.dataset.seat;
  for(const id in c){const k=c[id]-(was[id]||0);if(k>0&&k<3)for(let i=0;i<k;i++){pend[id]=(pend[id]||0)+1;launch(id,from)}}
  if(me)pile(Math.max(0,c[me]-(pend[me]||0)));hideLast()}
 else if(D0){const o=D0,G=dG;D0=null;pend={};const hand=root.querySelector('.hand.fan');G?.querySelector('.mine')?.remove();G?.querySelectorAll('.fxcard').forEach(e=>e.remove());
  let wait=60;if(hand&&o.left>3&&G){const ids=Object.keys(o.c);wait=230;for(let i=0;i<Math.min(o.left,24);i++)launch(ids[i%ids.length],o.from,i*11,300)}
  setTimeout(()=>{G?.remove();if(dG==G)dG=null},900/speed);
  if(hand){flipS={start:performance.now(),wait,P:o.P};flip(0)}}
 else if(flipS){const t=(performance.now()-flipS.start)*speed;if(t<1400&&root.querySelector('.hand.fan'))flip(t);else flipS=null}}
function flip(at){const P=flipS.P||pileAt(),cs=[...root.querySelectorAll('.hand.fan .card')];if(!P||!cs.length)return;cs.forEach((e,i)=>{const q=e.getBoundingClientRect(),dx=P.x-(q.left+q.width/2),dy=P.y-(q.top+q.height/2),o={delay:flipS.wait+i*22,fill:'both',easing:'linear'},v=document.createElement('span');v.className='fxcover';e.append(v);
  const a=an(e,[{transform:`translate(${dx}px,${dy}px) scale(.55)`,easing:'cubic-bezier(.3,.5,.4,1)'},{transform:`translate(${dx*.12}px,-22px) scale(.05,1.04)`,offset:.55,easing:'ease-out'},{transform:'none'}],430,o),b=an(v,[{opacity:1},{opacity:1,offset:.55},{opacity:0,offset:.551},{opacity:0}],430,o);if(at){a.currentTime=at;b.currentTime=at}b.onfinish=()=>v.remove()})}
// Settings, rules and the exit question
const SHEETS=['sound','rules','exit','csv'];
function sheetIn(o){const s=o.querySelector('.sheet')||o.firstElementChild;an(o,[{backgroundColor:'rgba(0,0,0,0)'},{}],200);if(s){an(s,[{transform:'translateY(100%)'},{transform:'none'}],320,{easing:'cubic-bezier(.2,1.12,.35,1)'});
 [...s.children].slice(1,9).forEach((e,i)=>an(e,[{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],240,{delay:90+i*26}))}}
function sheetOut(o,top){const g=ghost(),c=o.cloneNode(true);c.classList.add('seen');g.append(c);const s=c.querySelector('.sheet')||c.firstElementChild;if(s&&top)s.scrollTop=top;an(c,[{},{backgroundColor:'rgba(0,0,0,0)'}],190,{fill:'both'});if(s)an(s,[{transform:'none'},{transform:'translateY(105%)'}],190,{easing:EI,fill:'both'});setTimeout(()=>g.remove(),200/speed)}
// Tabs and choices: the highlight slides from the old choice to the new one
const GR='.seg,.results-tabs,.style-choices,.chips';
const snap=r=>[...r.querySelectorAll(GR)].map(g=>{const a=[...g.children].filter(e=>e.matches('button.on'));if(a.length!=1)return null;const b=a[0],q=g.getBoundingClientRect(),z=b.getBoundingClientRect();return{i:[...g.children].indexOf(b),n:g.children.length,x:z.left-q.left,y:z.top-q.top,w:z.width,h:z.height}});
function pills(r,was){[...r.querySelectorAll(GR)].forEach((g,k)=>{const o=was[k];const a=[...g.children].filter(e=>e.matches('button.on'));if(!o||a.length!=1||g.children.length!=o.n)return;const b=a[0],i=[...g.children].indexOf(b);if(i==o.i)return;
  const q=g.getBoundingClientRect(),z=b.getBoundingClientRect(),cs=getComputedStyle(b),p=document.createElement('span');p.className='fxpill';p.style.cssText=`left:${z.left-q.left}px;top:${z.top-q.top}px;width:${z.width}px;height:${z.height}px;background:${cs.backgroundColor};border-radius:${cs.borderRadius};box-shadow:${cs.boxShadow}`;
  g.classList.add('fxmv');g.prepend(p);const x=o.x-(z.left-q.left),y=o.y-(z.top-q.top);
  an(p,[{transform:`translate(${x}px,${y}px)`,width:o.w+'px',height:o.h+'px'},{transform:'none',width:z.width+'px',height:z.height+'px'}],240,{easing:'cubic-bezier(.3,1.2,.4,1)'}).onfinish=()=>{p.remove();g.classList.remove('fxmv')};
  if(g.matches('.results-tabs')){const d=i>o.i?1:-1;let n=g.nextElementSibling;while(n){an(n,[{opacity:0,transform:`translateX(${d*46}px)`},{opacity:1,transform:'none'}],240);n=n.nextElementSibling}}})}
// A new table style: the old look is swept away by a line of the new cards
function restyle(html,oldT,sc){const g=ghost();g.style.zIndex=70;g.setAttribute('data-theme-preview',oldT);const d=document.createElement('div');d.style.cssText='position:absolute;inset:0;background:var(--t-bg-art),var(--t-bg);color:var(--t-text)';d.innerHTML=html;d.querySelectorAll('.overlay,.sheet').forEach(e=>e.classList.add('seen'));
 d.querySelectorAll('main .logo-img').forEach(e=>e.src=LOGO[oldT]);g.append(d);const s=d.querySelector('.sheet');if(s)s.scrollTop=sc;
 const W=innerWidth,H=innerHeight,ms=600,w=Math.max(110,Math.min(W,H)*.3),h=w*1.4,sw=w*1.5,n=Math.ceil(H/(h*.55))+2,ez={easing:'cubic-bezier(.42,0,.75,.72)',fill:'both'};
 // the old look sits in a window that slides right while its content stays still
 const win=document.createElement('div');win.style.cssText=`position:absolute;top:0;bottom:0;left:0;width:${W+sw+140}px;overflow:hidden;will-change:transform`;d.style.right='auto';d.style.width=W+'px';d.querySelectorAll('.overlay').forEach(e=>{e.style.position='absolute'});d.style.willChange='transform';win.append(d);g.append(win);if(s)s.scrollTop=sc;
 const c=ghost(),st=document.createElement('div');c.style.zIndex=71;st.style.cssText=`position:absolute;top:0;left:0;width:${sw}px;height:100%;will-change:transform;transform:translateX(${-sw-60}px)`;c.append(st);
 for(let i=0;i<n;i++)for(let k=0;k<2;k++){const e=document.createElement('div');e.className='fxcard';e.style.cssText=`--w:${w}px;left:${k*w*.42+(i%2)*6}px;top:${(i-.5)*h*.55+(k?h*.22:0)}px;transform:rotate(${(i*5+k*3)%7*3-9}deg)`;st.append(e)}
 const x0=-sw-60,x1=W+60;frames(2).then(()=>{an(st,[{transform:`translateX(${x0}px)`},{transform:`translateX(${x1}px)`}],ms,ez).onfinish=()=>{g.remove();c.remove()};
  an(win,[{transform:`translateX(${x0+sw/2}px)`},{transform:`translateX(${x1+sw/2}px)`}],ms,ez);an(d,[{transform:`translateX(${-x0-sw/2}px)`},{transform:`translateX(${-x1-sw/2}px)`}],ms,ez)})}
const raise=r=>{const l=r.querySelector('main.home .logo');if(l){const t=document.documentElement.dataset.theme||'classic';l.innerHTML='<h1 style="position:absolute;width:1px;height:1px;overflow:hidden;font-size:1px">Pubby</h1>';const i=new Image;i.className='logo-img';i.alt='';i.src=LOGO[t];l.append(i)}};
const root=document.getElementById('app'),native=root.replaceChildren.bind(root);let first=true,lastT=null,openP=0;
root.replaceChildren=(...parts)=>{
 const t=document.documentElement.dataset.theme,old=root.querySelector(':scope>main'),ok=keyOf(old),sh={};let html='',sc=0,pt=0;
 root.querySelectorAll('[data-layer]').forEach(e=>sh[e.dataset.layer]=e);
 const sheetEl=root.querySelector('.overlay .sheet');if(sheetEl)sc=sheetEl.scrollTop;
 const was=act()&&old?snap(root):[],go=act()&&!first&&old;
 if(go&&lastT&&t!=lastT)html=root.innerHTML;
 let left=false;
 const next=parts.find(p=>p.matches?.('main')),nk=keyOf(next);
 if(go&&ok!=nk&&nk){const toG=nk=='game',frG=ok=='game';if(toG||frG){if(!covered)sweep(old)}else{const dir=nk=='home'?-1:1;leave(old,dir);left=dir}}
 native(...parts);raise(root);
 if(go){const now=performance.now();
  if(left){cur={key:nk,dir:left,start:now};enter(next,left,0)}
  else if(ok!=nk)cur=null;
  else if(cur&&cur.key==nk&&(now-cur.start)*speed<650)enter(next,cur.dir,(now-cur.start)*speed);
  if(html)restyle(html,lastT,sc);
  else if(ok==nk)pills(root,was);
  const nw={};root.querySelectorAll('[data-layer]').forEach(e=>nw[e.dataset.layer]=e);
  for(const k of SHEETS){if(nw[k]&&!sh[k])sheetIn(nw[k]);if(!nw[k]&&sh[k])sheetOut(sh[k],sc)}
  const pr=root.querySelector('.profile.open,.record.open'),pk=pr?.querySelector('.name')?.textContent||'';if(pr&&pk!=openP&&pr.lastElementChild)an(pr.lastElementChild,[{opacity:0,transform:'translateY(-14px)'},{opacity:1,transform:'none'}],230);openP=pk}
 if(act())dealing();
 first=false;lastT=document.documentElement.dataset.theme};
const b=document.createElement('div');b.id='fxbar';b.setAttribute('role','group');b.setAttribute('aria-label','Transitions');b.innerHTML='<button data-s="1">New</button><button data-s=".25">Slow</button><button data-s="0">Off (today)</button>';
const mark=()=>b.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',on?Number(x.dataset.s)==speed:x.dataset.s=='0'));const pace=()=>{window.__fxMs=act()?1250/speed:undefined;window.__fxDeal=act()?140/speed:undefined;document.body.classList.toggle('fxon',act())};
b.onclick=e=>{const x=e.target.closest('button');if(!x)return;const v=Number(x.dataset.s);on=v>0;if(on)speed=v;cur=null;mark();pace()};document.body.append(b);mark();pace();
// decode the card backs early so the first sweep has nothing to load
for(const t of Object.keys(LOGO)){const e=document.createElement('span');e.dataset.themePreview=t;e.innerHTML='<span class="fxcard" style="--w:2px;left:-9px;top:-9px"></span>';document.body.append(e)}
})();
