const TB={classic:[['#2a7d32','#185a1e','#0f3a14'],'#241915','#5d3a1a','#fbf6e9'],pub:[['#235a42','#1d4a36','#123023'],'#4a2a18','#d4a85a','#f3ead8'],modern:[['#1a625d','#14514d','#0e3b38'],'#0a2624','#1d4d49','#e9efee'],
deco:[['#145044','#0f3d33','#092720'],'#141414','#d8b65c','#d8b65c'],neon:[['#3a1c72','#2b1458','#190a38'],'#0d0620','#3ee6ff','#f7ecff'],warehouse:[['#343a3f','#262a2e','#17191b'],'#0a0a0a','#19d3ff','#ececec']};
const KEYS={A:'spades-14',K:'hearts-13',J:'joker',C:'clubs-2',B:'back',h5:'hearts-5',h9:'hearts-9',s10:'spades-10',d7:'diamonds-7',c8:'clubs-8',sQ:'spades-12'};
const MO={card:['Normal card',2.4],slap:['Slap',2.6],slap2:['Slap, short',1.65],joker:['Joker',2.3],joker2:['Joker, short',1.3],ult:['Ultimate',3.1],win:['Winner',3.9],last:['Last place',2.7]};
const $=id=>document.getElementById(id),cv=$('c');let g=cv.getContext('2d');
const TAU=Math.PI*2,CW=104;let W,H,D,u,vw,vh,cx,cy,tb,seats,base,th='classic',mo='card',S=null;const cache={};
const cl=x=>x<0?0:x>1?1:x,seg=(t,a,b)=>cl((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k;
const out=x=>1-(1-x)**3,io=x=>x<.5?4*x**3:1-(2-2*x)**3/2,back=(x,s=1.7)=>1+(s+1)*(x-1)**3+s*(x-1)**2;
const rnd=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)};
//SHARED//
async function load(k){if(cache[k])return cache[k];const t=T[k],o={t,words:{}};await Promise.all([...Object.entries(KEYS).map(async([a,n])=>{const i=new Image;i.src=`cards/${k}/${n}.webp`;await i.decode();o[a]=cardSprite(i,t.r);const m=document.createElement('canvas');m.width=138;m.height=186;const x=m.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(o[a],0,0,138,186);o['m'+a]=m}),
 document.fonts.load(`${t.logo.w} 90px "${t.logo.f}"`,'Pubby'),document.fonts.load(`${t.slap.w} 90px "${t.slap.f}"`,'SLAP!'),document.fonts.load(`700 14px ${getComputedStyle(document.documentElement).getPropertyValue('--t-font-body')||'sans-serif'}`)]);return cache[k]=o}
const word=(txt,o={})=>S.words[txt]||(S.words[txt]=logoSprite({...S.t.logo,t:txt,...o}));
function drawWord(s,x,y,z,r=0,a=1){if(a<=0||z<=0)return;g.save();g.globalAlpha*=a;g.translate(x,y);g.rotate(r);g.scale(z,z);g.drawImage(s.c,-s.w/2,-s.h/2,s.w,s.h);g.restore()}
const bodyFont=()=>getComputedStyle(document.documentElement).getPropertyValue('--t-font-body');
function plate(txt,x,y,a,s=1,size=17){if(a<=0)return;g.save();g.globalAlpha*=a;g.translate(x,y);g.scale(s,s);g.font=`700 ${size}px ${S.bf}`;g.letterSpacing='0px';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(txt).width+size*1.7,h=size*2;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.roundRect(-w/2,-h/2+3,w,h,h/2);g.fill();g.fillStyle='#fbf6e9';g.beginPath();g.roundRect(-w/2,-h/2,w,h,h/2);g.fill();g.fillStyle='#1d1d1b';g.fillText(txt,0,1);g.restore()}
function card(k,x,y,r,s=1,a=1,flip=1){if(a<=0)return;g.save();g.globalAlpha*=a;g.translate(x,y);g.rotate(r);g.scale(s*flip,s);const q=CW/400,m=s*u*D*CW<120?S['m'+k]:S[k];g.drawImage(m,-230*q,-310*q,460*q,620*q);g.restore()}
// card that tumbles in depth: shows its back when turned away
const tumble=(k,x,y,r,s,f,a=1)=>card(f<0?'B':k,x,y,r,s,a,Math.max(.06,Math.abs(f)));
function size(){const b=$('stage').getBoundingClientRect();D=Math.min(devicePixelRatio||1,3);W=b.width;H=b.height;cv.width=W*D;cv.height=H*D;u=Math.min(W/390,H/610);vw=W/u;vh=H/u;
 const w=Math.min(vw-20,880);tb={x:(vw-w)/2,y:12,w,h:vh-12-154};cx=vw/2;cy=tb.y+tb.h*.47;
 seats={Samir:[cx,tb.y+4,0,9],Asha:[tb.x+2,cy,-Math.PI/2,9],Adebayo:[tb.x+tb.w-2,cy,Math.PI/2,7]};
 if(S)makeBase()}
function makeBase(){S.bf=bodyFont();base=document.createElement('canvas');base.width=cv.width;base.height=cv.height;const o=g;g=base.getContext('2d');g.scale(D*u,D*u);const c=S.t.bg,t=TB[th];
 let q=g.createLinearGradient(0,0,0,vh);q.addColorStop(0,c[0]);q.addColorStop(.5,c[1]);q.addColorStop(1,c[2]);g.fillStyle=q;g.fillRect(0,0,vw,vh);
 const R=Math.min(84,tb.h*.3);g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=24*u*D;g.shadowOffsetY=8*u*D;g.fillStyle=t[1];g.beginPath();g.roundRect(tb.x,tb.y,tb.w,tb.h,R);g.fill();g.shadowColor='transparent';
 g.strokeStyle=t[2];g.lineWidth=1.5;g.beginPath();g.roundRect(tb.x+1,tb.y+1,tb.w-2,tb.h-2,R);g.stroke();
 q=g.createRadialGradient(cx,cy,10,cx,cy,Math.max(tb.w,tb.h)*.62);t[0].forEach((k,i)=>q.addColorStop(i/2,k));g.fillStyle=q;g.beginPath();g.roundRect(tb.x+8,tb.y+8,tb.w-16,tb.h-16,R-8);g.fill();
 g.strokeStyle=t[2];g.globalAlpha=.45;g.lineWidth=1;g.beginPath();g.roundRect(tb.x+15,tb.y+15,tb.w-30,tb.h-30,R-14);g.stroke();g.globalAlpha=1;
 const wx=tb.x+tb.w-78,wy=tb.y+tb.h-62;card('B',wx+3,wy+3,.04,.38);card('B',wx,wy,-.02,.38);g.font=`700 13px ${S.bf}`;g.textAlign='center';g.fillStyle=t[3];g.fillText('Waste 19',wx,wy+44);g=o}
// wob: {name: amount} rocks a seat. n: {name: count}
function seatsDraw(t,wob={},n={}){for(const[k,[x,y,r,c0]]of Object.entries(seats)){const w=wob[k]||0,c=n[k]??c0;g.save();g.translate(x+Math.sin(t*60)*7*w,y);g.rotate(r+Math.sin(t*48)*.06*w);g.scale(1+.12*w,1+.12*w);
  const m=Math.min(c,10);for(let i=0;i<m;i++){const p=i-(m-1)/2;card('B',p*8.5,20+Math.abs(p)*.9,-p*.045,.42)}g.restore();
  const dx=k=='Samir'?x:k=='Asha'?x+82:x-82,dy=k=='Samir'?y+72:y-6;g.fillStyle='#fbf6e9';g.beginPath();g.arc(dx,dy,15,0,TAU);g.fill();g.fillStyle='#1d1d1b';g.font=`800 12px ${S.bf}`;g.textAlign='center';g.textBaseline='middle';g.fillText(k.slice(0,2),dx,dy+1);
  g.fillStyle='#1d1d1b';g.beginPath();g.arc(dx+14,dy-12,9+2*w,0,TAU);g.fill();g.fillStyle='#fff';g.font=`800 11px ${S.bf}`;g.fillText(c,dx+14,dy-11.5);g.fillStyle=TB[th][3];g.font=`700 13px ${S.bf}`;g.fillText(k,dx,dy+27)}}
const HAND=['A','s10','sQ','d7','c8','C'];
const handPos=(i,n)=>{const p=i-(n-1)/2,s=Math.min(56,300/n);return[cx+p*s,vh-78+p*p*2.2,p*.055]};
function hand(list,fade=1,lift=0){list.forEach((k,i)=>{const[x,y,r]=handPos(i,list.length);if(k)card(k,x,y+lift,r,.82,fade)})}
const spot={Samir:[-24,-14,-.06],Adebayo:[14,-2,.08],You:[-2,20,-.03]};
function trick(o,s=.62){for(const[w,k]of Object.entries(o)){const[x,y,r]=spot[w];card(k,cx+x,cy+y,r,s)}}
const dim=a=>{if(a>0){g.fillStyle=`rgba(0,0,0,${a})`;g.fillRect(-40,-40,vw+80,vh+80)}};
function rays(x,y,R,rot,a,c1,n=12){if(a<=0)return;const q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,`rgba(${c1},${a})`);q.addColorStop(1,`rgba(${c1},0)`);g.fillStyle=q;for(let i=0;i<n;i++){const b=rot+i/n*TAU;g.beginPath();g.moveTo(x,y);g.arc(x,y,R,b,b+TAU/n/2);g.closePath();g.fill()}}
function ring(x,y,k,R,c='251,246,233'){if(k<=0||k>=1)return;g.strokeStyle=`rgba(${c},${.7*(1-k)})`;g.lineWidth=10*(1-k)+.5;g.beginPath();g.arc(x,y,mix(20,R,out(k)),0,TAU);g.stroke()}
function confetti(t,n,fade){const cs=[S.t.logo.face[1],S.t.logo.side[0],'#fbf6e9',`rgb(${S.t.comet})`];for(let i=0;i<n;i++){const d=rnd(i)*1.5,a=t-d;if(a<0)continue;const x=rnd(i+50)*vw+Math.sin(a*3+i)*16,y=-20+a*(230+190*rnd(i+90));if(y>vh+20)continue;g.save();g.globalAlpha=fade;g.translate(x,y);g.rotate(a*4+i);g.scale(1,Math.cos(a*9+i));g.fillStyle=cs[i%4];g.fillRect(-5,-3,10,6);g.restore()}}
const shake=(t,hits)=>{let k=0;for(const[h,a]of hits)if(t>=h)k+=a*Math.exp(-(t-h)*10);g.translate(Math.sin(t*95)*9*k,Math.cos(t*83)*11*k)};
const floor=()=>g.drawImage(base,0,0,vw,vh);
const SC={
slap(t,P=.3,HIT=.6,BOOM=1.5,V=.35,Z=1){const F=BOOM+.05,E=F+.12+V;shake(t,[[HIT,Z==1?1:.5],[BOOM,Z==1?.35:0],[E,.3]]);floor();
 const got=Math.min(3,[E-.12,E-.06,E].filter(x=>t>=x).length),w=t>E-.14?Math.exp(-40*(t-E+.07)**2):0;seatsDraw(t,{Adebayo:w},{Adebayo:7+got});
 const i=5,[hx,hy,hr]=handPos(i,6);hand(HAND.map((k,j)=>j==i&&t>=P?null:k));
 const ad=[tb.x+tb.w-10,cy],CS=Z==1?1.08:.86,CP=[0,-40*Z,-.07],tr=[['h5',spot.Samir,.62],['K',spot.Adebayo,.62],['C',CP,CS]];const bend=(k,q,j)=>{const[x,y,r]=tr[j][1],e=io(q);return[mix(cx+x,ad[0],e),mix(cy+y,ad[1],e)-70*Math.sin(e*Math.PI)*(j-.6),mix(r,r+TAU+Math.PI/2,e),mix(tr[j][2],.42,e)]};
 const trickCard=(k,j)=>{const q=seg(t,F+j*.06,F+V+j*.06);if(q>=1)return;if(q>0)for(let z=3;z>0;z--)card(k,...bend(k,Math.max(0,q-z*.05),j),.14);const sq=j<2&&t>=HIT?Math.exp(-(t-HIT)*9):0,[x,y,r,s]=bend(k,q,j);card(k,x+(j?1:-1)*sq*12,y,r+(j?1:-1)*sq*.2,s)};trickCard('h5',0);trickCard('K',1);
 if(t>=P&&t<HIT){const q=seg(t,P,HIT),at=(q,a)=>{const e=q**2.2,l=Math.sin(Math.min(q*1.5,1)*Math.PI/2);card('C',mix(hx,cx+CP[0],e),mix(hy,cy+CP[1],e)-60*Math.sin(q*Math.PI),mix(hr,CP[2],e)+Math.sin(q*Math.PI)*.4,mix(mix(.82,1.5,l),CS,e),a)};for(let z=3;z>0;z--)at(Math.max(0,q-z*.06),.14);at(q,1)}
 g.save();g.translate(cx,cy);g.scale(Z,Z);ring(0,0,seg(t,HIT,HIT+.4),230);const M0=g.getTransform();slap(t,HIT,BOOM,()=>{if(t>=F)return;g.save();g.setTransform(M0);g.scale(1/Z,1/Z);const b=1+.1*Math.exp(-(t-HIT)*12)+.012*Math.sin((t-HIT)*34);card('C',CP[0],CP[1],CP[2],CS*b);g.restore()});
 const p=seg(t,BOOM,BOOM+.5);if(p>0&&p<1)for(let i=0;i<9;i++){const a=i/9*TAU+.5,d=mix(40,210,out(p));star(Math.cos(a)*d,Math.sin(a)*d,10,4.5,p*7+i);g.globalAlpha=1-p*p;g.fillStyle=`rgb(${S.t.comet})`;g.fill();g.globalAlpha=1}
 g.restore();if(t>=F)trickCard('C',2);plate('You slapped Adebayo',cx,cy+128*Z,seg(t,HIT+.1,HIT+.2)*(1-seg(t,BOOM-.02,BOOM+.08)),mix(.7,1,back(seg(t,HIT+.1,HIT+.28))))},
slap2(t){SC.slap(t,.1,.32,1.0,.24,.78)},
card(t){floor();const list=['A','h9','K','d7','h5','C'],PL=[['Samir','sQ',.25],['Adebayo','s10',.85],['You','A',1.45]],L=.3;
 const left=n=>PL.some(p=>p[0]==n&&t>=p[2]);seatsDraw(t,{},{Samir:left('Samir')?8:9,Adebayo:left('Adebayo')?6:7});hand(list.map((k,j)=>j==0&&left('You')?null:k));
 for(const[w,k,d]of PL){if(t<d)continue;const q=seg(t,d,d+L),e=out(q),[x,y,r]=spot[w],me=w=='You',[a,b,c]=me?handPos(0,6):[w=='Samir'?cx:tb.x+tb.w-24,w=='Samir'?tb.y+28:cy,w=='Samir'?.2:1.3];
  const land=t>d+L?Math.exp(-(t-d-L)*16)*Math.sin((t-d-L)*34):0,s=(me?mix(.82,.62,e):mix(.42,.62,e))*(1+.16*Math.sin(q*Math.PI))*(1-.04*land);tumble(k,mix(a,cx+x,e),mix(b,cy+y,e)-18*Math.sin(q*Math.PI),mix(c,r,e),s,me?1:-Math.cos(Math.min(1,q*1.5)*Math.PI))}},
joker2(t){const P=.1,M=.48,D=.82,E=1.0;shake(t,[[E,.2]]);floor();seatsDraw(t);trick({Samir:'h5',Adebayo:'h9'});const list=['A','s10','sQ','d7','J','c8'],[hx,hy,hr]=handPos(4,6),[a,b,c]=spot.You;hand(list.map((k,j)=>j==4&&t>=P?null:k));
 const on=seg(t,.25,M)*(1-seg(t,D,E));rays(cx,cy,190,t*1.2,.5*on,S.t.comet);
 if(t>=P){const q=io(seg(t,P,M)),z=io(seg(t,D,E)),w=t>M&&t<D?Math.sin((t-M)*24)*.12:0;tumble('J',mix(mix(hx,cx,q),cx+a,z),mix(mix(hy,cy,q),cy+b,z),mix(hr,0,q)+w+c*z,mix(mix(.82,1.15,q),.62,z),Math.cos(q*TAU))}
 const k=seg(t,M,M+.14)*(1-seg(t,D,D+.1));if(k>0){const f=S.t.slap;g.save();g.globalAlpha=k;g.translate(cx+92,cy-72);g.rotate(.2);g.scale(back(k,2),back(k,2));g.font=`${f.w} 44px "${f.f}"`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=10;g.strokeStyle='#14110e';g.strokeText('HA!',1,3);g.fillStyle=S.t.logo.face[1];g.fillText('HA!',0,0);g.restore()}
 ring(cx,cy+16,seg(t,E,E+.25),80,S.t.comet)},
joker(t){const P=.25,UP=.72,DN=1.55,LAND=1.82;shake(t,[[LAND,.35]]);floor();seatsDraw(t);trick({Samir:'h5',Adebayo:'h9'});const list=['A','s10','sQ','d7','J','c8'],i=4,[hx,hy,hr]=handPos(i,6);
 hand(list.map((k,j)=>j==i&&t>=P?null:k));const on=seg(t,.45,.72)*(1-seg(t,DN,LAND));dim(.5*on);rays(cx,cy,300*mix(.5,1,out(on)),t*.9,.55*on,S.t.comet);
 if(t>=P){let x,y,r,s,f=1;if(t<UP){const q=io(seg(t,P,UP));x=mix(hx,cx,q);y=mix(hy,cy,q)-40*Math.sin(q*Math.PI);r=mix(hr,0,q)+q*0;s=mix(.82,2,back(q,1.2));f=Math.cos(q*TAU*1.5+0)*(q>=1?-1:1);if(q>=1)f=1;else f=Math.cos(q*TAU)}
  else if(t<DN){const l=t-UP,k=Math.exp(-l*1.4);x=cx;y=cy-Math.abs(Math.sin(l*15))*12*k;r=Math.sin(l*15)*.11*k;s=2+Math.sin(l*30)*.04*k}
  else{const q=io(seg(t,DN,LAND)),[a,b,c]=spot.You;x=mix(cx,cx+a,q);y=mix(cy,cy+b,q);r=mix(0,c-TAU,q);s=mix(2,.62,q)}
  tumble('J',x,y,r,s,f)}
 [[-118,-96,-.3,.8,44],[112,-120,.25,.95,54],[-112,92,.2,1.1,50],[118,78,-.18,1.22,42]].forEach(([x,y,r,d,z],i)=>{const q=seg(t,d,d+.2),o=1-seg(t,DN-.05,DN+.12);if(!q||o<=0)return;const c=S.t.slap;g.save();g.globalAlpha=o;g.translate(cx+x*Math.min(1,vw/400),cy+y-8*(t-d));g.rotate(r+Math.sin(t*20+i)*.05);const k=back(q,3);g.scale(k,k);g.font=`${c.w} ${z*(S.t.slap.f=='Slap'?1:.82)}px "${c.f}"`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=10;g.strokeStyle='#14110e';g.strokeText('HA!',1,3);g.fillStyle=S.t.logo.face[1];g.fillText('HA!',0,0);g.restore()});
 ring(cx,cy+16,seg(t,LAND,LAND+.35),110,S.t.comet)},
ult(t){const A=.75,B=1.1,X=2.45;shake(t,[[A,.8],[B,1]]);floor();seatsDraw(t);hand(HAND);const on=seg(t,.05,.5)*(1-seg(t,X+.05,3));dim(.8*on);
 if(on>0){const sw=mix(-.5,0,out(seg(t,.2,.85)))*1,al=seg(t,.15,.4)*(1-seg(t,X,X+.35));g.save();g.translate(cx,-60);g.rotate(sw);const L=cy+60+90,q=g.createLinearGradient(0,0,0,L);q.addColorStop(0,`rgba(${S.t.comet},${.5*al})`);q.addColorStop(1,`rgba(${S.t.comet},${.1*al})`);g.fillStyle=q;g.beginPath();g.moveTo(-18,0);g.lineTo(18,0);g.lineTo(190,L);g.lineTo(-190,L);g.closePath();g.fill();g.save();g.translate(0,L);g.scale(1,.28);const e=g.createRadialGradient(0,0,0,0,0,200);e.addColorStop(0,`rgba(${S.t.comet},${.5*al})`);e.addColorStop(1,`rgba(${S.t.comet},0)`);g.fillStyle=e;g.beginPath();g.arc(0,0,200,0,TAU);g.fill();g.restore();g.restore()}
 const o=seg(t,.5,.95),oo=seg(t,X,X+.4),N=10,orb=f=>{if(!o||oo>=1)return;for(let i=0;i<N;i++){const a=i/N*TAU+t*1.5,z=Math.sin(a);if((z>0)!=f)continue;const R=mix(60,Math.min(168,vw*.43),out(o))+oo**2*500;tumble(['K','J','A','sQ'][i%4],cx+Math.cos(a)*R,cy+26+z*R*(f?.62:.5),Math.cos(a)*.3,mix(.36,.56,(z+1)/2),Math.cos(a*1+t*2+i),seg(o,0,.3)*mix(.6,1,(z+1)/2))}};
 orb(false);
 const drop=(s,h,y,d)=>{const q=seg(t,h-.2,h),e=q**2.5,sq=t>=h?Math.exp(-(t-h)*9):0,ex=seg(t,X,X+.3);if(!q||ex>=1)return;drawWord(s,cx+d*ex**2*600,cy+y,mix(3.2,1,e)*(1+.06*sq)*1,d*.02,seg(q,0,.4))};
 drop(word('Ultimate',{max:310}),A,-42,-1);drop(word('Round',{max:240}),B,44,1);orb(true);
 const b=seg(t,A,A+.34);if(b>0&&b<1){g.save();g.globalAlpha=1-b**2;g.lineJoin='miter';for(const[x0,d]of[[-110,1],[120,-1]]){g.beginPath();[[0,-cy-40],[18,-210],[-12,-165],[14,-120],[-8,-82]].forEach(([x,y])=>g.lineTo(cx+x0+x*d,cy+y));g.strokeStyle=`rgba(${S.t.comet},.55)`;g.lineWidth=14;g.stroke();g.strokeStyle='#fff';g.lineWidth=4;g.stroke()}g.restore()}
 ring(cx,cy,seg(t,B,B+.45),280,S.t.comet);
 const p=seg(t,B,B+.6);if(p>0&&p<1)for(let i=0;i<26;i++){const a=rnd(i)*TAU,d=mix(60,120+190*rnd(i+3),out(p));g.fillStyle=`rgba(${S.t.comet},${1-p})`;g.beginPath();g.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.7+40*p*p,3.4*(1-p)+.5,0,TAU);g.fill()}},
win(t){const N=.75,CR=1.28;shake(t,[[.18,.4],[N+.22,.6],[CR,.35]]);floor();seatsDraw(t);const on=seg(t,.1,.6);dim(.66*on);
 rays(cx,cy,Math.max(vw,vh)*.62,t*.35,.42*seg(t,.5,1),S.t.comet,14);
 if(t<.18)hand(HAND);else{const ks=['A','B','K','s10','B','J','sQ','B','d7','h9','B','c8'];for(let i=0;i<30;i++){const d=.18+(i<6?0:(i-5)*.032),a=t-d;if(a<0)continue;const sx=(rnd(i+7)-.5)*720*Math.min(1.5,vw/420),vy=-(820+420*rnd(i+3))*Math.sqrt(vh/640),x=cx+sx*a*.8,y=vh-76+vy*a+760*a*a;if(y>vh+90&&a>.5)continue;tumble(i<6?HAND[i]:ks[i%12],x,y,(rnd(i)-.5)*9*a,mix(.8,.66,cl(a)),Math.cos(a*(5+5*rnd(i+12))))}}
 confetti(t-.55,90,1-seg(t,3.3,3.9));
 const q=seg(t,N,N+.4),s=word('Asha',{max:270,s:S.t.logo.s*1.15});if(q){const z=back(q,2.2);drawWord(s,cx,cy+6,mix(.1,1.12,z));}
 const c=seg(t,CR-.3,CR);if(c){const b=t>CR?Math.abs(Math.sin((t-CR)*13))*Math.exp(-(t-CR)*6)*18:0,L=S.t.logo,y=mix(-160,cy-74,c*c)-b;g.save();g.translate(cx,y);g.rotate(mix(-.5,-.05,out(c)));const cr=(dy)=>{g.beginPath();[[-46,22],[-54,-22],[-27,0],[0,-36],[27,0],[54,-22],[46,22]].forEach(([x,y])=>g.lineTo(x,y+dy));g.closePath()};g.lineJoin='round';g.lineWidth=9;g.strokeStyle=L.rim;for(let i=6;i>=0;i-=2){cr(i);g.stroke()}g.fillStyle=L.side[0];for(let i=6;i>0;i--){cr(i);g.fill()}const f=g.createLinearGradient(0,-36,0,24);f.addColorStop(0,L.face[0]);f.addColorStop(.5,L.face[1]);f.addColorStop(1,L.face[3]);g.fillStyle=f;cr(0);g.fill();g.strokeStyle=L.hi;g.lineWidth=1.5;g.stroke();for(const[x,y]of[[-54,-24],[0,-39],[54,-24]]){g.fillStyle=L.rim;g.beginPath();g.arc(x,y,8.5,0,TAU);g.fill();g.fillStyle=L.side[0];g.beginPath();g.arc(x,y,5.5,0,TAU);g.fill()}g.restore()}
 plate('wins the game!',cx,cy+84,seg(t,1.4,1.5),mix(.6,1,back(seg(t,1.4,1.65))),20)},
last(t){const ST=1.05;shake(t,[[ST,1]]);floor();seatsDraw(t);hand(HAND);const on=seg(t,0,.4);g.save();g.globalCompositeOperation='saturation';g.fillStyle=`rgba(128,128,128,${on})`;g.fillRect(-40,-40,vw+80,vh+80);g.restore();dim(.5*on);
 const ks=['B','s10','B','C','d7','B','h5','c8','B','J','h9','B'];for(let i=0;i<34;i++){const d=.1+i*.036,a=t-d;if(a<0)continue;const x=cx+(rnd(i+31)-.5)*Math.min(vw-50,470),fl=vh-34-rnd(i+5)*70-(i/34)*70*(1-Math.abs(x-cx)/260),T=.62,q=a/T,r1=(rnd(i+2)-.5)*2.6;if(q<1)tumble(ks[i%12],x,mix(-90,fl,q*q),r1+(1-q)*4,.66,Math.cos((1-q)*7*(rnd(i+9)+.4)));else{const l=a-T;card(ks[i%12],x,fl-Math.abs(Math.sin(l*14))*13*Math.exp(-l*9),r1,.66)}}
 const q=seg(t,ST-.22,ST);if(q){const e=q**2.5,sq=t>=ST?Math.exp(-(t-ST)*9):0,c=S.t.slap,s=word('PATHETIC!!!',{f:c.f,w:c.w,s:74,ls:0,max:340,cw:480,face:['#ff8a80','#e53935','#c62828','#8e1414'],hi:'#ffd9d4',lo:'#4a0808',side:['#3a3a3a','#0c0c0c'],rim:'#fbf6e9',glow:0,line:0});
  if(t>=ST){const p=seg(t,ST,ST+.5);if(p<1)for(let i=0;i<14;i++){const a=i/14*TAU,k=out(p);g.fillStyle=`rgba(225,225,225,${.5*(1-p)})`;g.beginPath();g.arc(cx+Math.cos(a)*(120+80*k),cy-10+Math.sin(a)*(44+50*k),(10+12*rnd(i))*(1-p*.4),0,TAU);g.fill()}}
  drawWord(s,cx,cy-14,mix(3.4,1,e)*(1-.05*sq),-.1+mix(-.25,0,e),seg(q,0,.5))}
 plate('Adebayo came last',cx,cy+66,seg(t,1.35,1.45),mix(.6,1,back(seg(t,1.35,1.6))),19)}};
function draw(t){g.setTransform(D*u,0,0,D*u,0,0);g.globalAlpha=1;g.imageSmoothingQuality='high';g.fillStyle=S.t.bg[1];g.fillRect(0,0,vw,vh);g.save();SC[mo](t);g.restore()}
let raf=0,now=0;const still=matchMedia('(prefers-reduced-motion:reduce)');
function play(r=1){cancelAnimationFrame(raf);const E=MO[mo][1];if(still.matches){now={card:2.4,slap:1.2,slap2:.6,joker:1.5,joker2:.6,ult:1.9,win:E,last:E}[mo];draw(now);return}let last=0;now=0;const f=ts=>{if(last)now+=Math.min((ts-last)/1000,.05)*r;last=ts;draw(Math.min(now,E));if(now<E)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
const mark=()=>{document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==mo));document.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==th))};
async function pick(k){document.documentElement.dataset.theme=k;const o=await load(k);th=k;S=o;size();mark()}
$('moments').innerHTML=Object.entries(MO).map(([k,m])=>`<button data-m="${k}">${m[0]}</button>`).join('');
$('styles').innerHTML=Object.entries(T).map(([k,t])=>`<button data-k="${k}" aria-label="${t.name}" title="${t.name}"><img src="cards/${k}/back.webp" alt=""></button>`).join('')+'<button class="t" id="r">Replay</button><button class="t" id="s">Slow</button>';
$('bar').onclick=async e=>{const b=e.target.closest('button');if(!b||!S)return;if(b.dataset.k)await pick(b.dataset.k);if(b.dataset.m){mo=b.dataset.m;mark()}play(b.id=='s'?.3:1)};
addEventListener('resize',()=>{if(S){size();draw(Math.min(now,MO[mo][1]))}});
window.frame=async(k,m,t)=>{cancelAnimationFrame(raf);await pick(k);cancelAnimationFrame(raf);mo=m;mark();now=t;draw(t)};
pick('classic').then(()=>{play();window.ready=1;Object.keys(T).reduce((p,k)=>p.then(()=>load(k)),Promise.resolve())});
}</script></body></html>
