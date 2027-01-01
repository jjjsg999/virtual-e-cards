// The card itself: the scene, the music and what happens when it is touched.
import { YEAR, TXT, readCard } from './words.js';

const INVITE=false; // true shows a "Make one with names" button to the receiver at the end
const $=i=>document.getElementById(i), TAU=Math.PI*2, {sin,cos,min,max,abs,pow,exp,round,floor,hypot,random}=Math;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

let card=readCard(),L=TXT[card.lang];

/* ---------- sound: every instrument is made here, no audio files ---------- */
const BPM=96,BEAT=60/BPM,FLY=calm?BEAT*2:BEAT*8,SR=44100,VOL=.86;
let ac=null,out,wetIn,padIn,muted=false,song=null,bufs=new Map();
const hz=m=>440*pow(2,(m-69)/12);
function partials(f,secs,list,knock=0){
 const n=floor(SR*secs),d=new Float32Array(n);
 for(const[r,a,tau]of list){const w=TAU*f*r/SR;if(w>2.6)continue;
  const q=exp(-1/(tau*SR)),k=2*q*cos(w),q2=q*q;let y1=0,y2=-a*sin(w)/q;
  for(let i=0;i<n;i++){const y=k*y1-q2*y2;y2=y1;y1=y;d[i]+=y}}
 if(knock){let lp=0;for(let i=0;i<500;i++){lp+=.35*(random()*2-1-lp);d[i]+=lp*knock*exp(-i/90)}}
 for(let i=0;i<60;i++)d[i]*=i/60;for(let i=0,e=floor(SR*.06);i<e;i++)d[n-1-i]*=i/e;return d}
function pluck(f,secs){/* harp: a plucked delay line */
 const n=floor(SR*secs),d=new Float32Array(n),N=SR/f-.5,I=floor(N),fr=N-I,c=(1-fr)/(1+fr),buf=new Float32Array(I),q=pow(.001,1/(f*secs*1.15));
 let lp=0;for(let p=0;p<3;p++)for(let i=0;i<I;i++){lp+=.5*(random()*2-1-lp);buf[i]=lp}
 let mean=0;for(const v of buf)mean+=v/I;let pk=0;for(let i=0;i<I;i++){buf[i]-=mean;pk=max(pk,abs(buf[i]))}
 let j=0,last=0,ax=0,ay=0;for(let i=0;i<n;i++){const v=buf[j],s=q*.5*(v+last);last=v;ay=c*(s-ay)+ax;ax=s;buf[j]=ay;d[i]=v/pk;j=j+1===I?0:j+1}
 for(let i=0;i<40;i++)d[i]*=i/40;for(let i=0,e=floor(SR*.1);i<e;i++)d[n-1-i]*=i/e;return d}
const MAKE={
 box(f){const k=pow(523/f,.4);return partials(f,2.6,[[1,.62,.75*k],[2.003,.2,.42*k],[3.01,.13,.28*k],[5.42,.1,.1*k],[8.6,.05,.04*k]],.35)},
 bell(f){return partials(f,4.2,[[1,.5,1.5],[1.004,.16,1.3],[2,.24,1],[3.005,.26,.8],[4.17,.1,.4],[5.43,.08,.22],[6.8,.04,.12]],.12)},
 harp(f){return pluck(f,2.6)},
 bass(f){return partials(f,1.9,[[1,.6,.7],[2,.3,.5],[3,.14,.3],[4,.06,.2]],.15)},
 sleigh(){const d=new Float32Array(floor(SR*.34));for(const f of[5230,6120,6890,7710,8930]){const p=partials(f*(.99+random()*.02),.34,[[1,.1,.05+random()*.05]]);for(let i=0;i<d.length;i++)d[i]+=p[i]*(1+.6*sin(i/SR*TAU*31))}return d},
 boom(){const n=floor(SR*1.5),d=new Float32Array(n);let lp=0,ph=0;for(let i=0;i<n;i++){const t=i/SR;lp+=(.02+.16*exp(-t*9))*(random()*2-1-lp);ph+=TAU*(44+70*exp(-t*14))/SR;d[i]=sin(ph)*.7*exp(-t*5)+lp*1.5*exp(-t*3.4)}for(let i=0;i<40;i++)d[i]*=i/40;return d},
 crackle(){const n=floor(SR*1.3),d=new Float32Array(n);for(let k=0;k<70;k++){const s=floor(pow(random(),.8)*n*.9),a=.5*(1-s/n)*random();for(let i=0;i<160&&s+i<n;i++)d[s+i]+=(random()*2-1)*a*exp(-i/28)}return d},
 whoosh(){const n=floor(SR*.9),d=new Float32Array(n);let a=0,b=0;for(let i=0;i<n;i++){const u=i/n,w=.03+.16*u;const x=random()*2-1;a+=w*(x-a);b+=w*.5*(a-b);d[i]=(a-b)*sin(Math.PI*pow(u,.7))*.9}return d}};
function sample(kind,m=0){const key=kind+m;let b=bufs.get(key);if(!b){const d=MAKE[kind](hz(m));b=new AudioBuffer({length:d.length,sampleRate:SR,numberOfChannels:1});b.copyToChannel(d,0);bufs.set(key,b)}return b}
const warm=[];for(const m of[72,74,77,79,81,84,86,89,91,93])warm.push(['box',m]);for(const m of[53,57,58,60,62,64,65,67,69,70,72,74,77,79,81,84,86,89])warm.push(['harp',m]);
for(const m of[41,43,45,46,48,50])warm.push(['bass',m]);for(const m of[53,60,65,69,72,77])warm.push(['bell',m]);for(const k of['sleigh','boom','crackle','whoosh'])warm.push([k,0]);
const warmUp=()=>{const t=performance.now();while(warm.length&&performance.now()-t<9)sample(...warm.shift());if(warm.length)setTimeout(warmUp,24)};
setTimeout(warmUp,500);
const SEND={box:.34,bell:.5,harp:.3,bass:.06,sleigh:.22,boom:.5,crackle:.35,whoosh:.3};
function play(kind,m,t,v=.5,pan=0){if(!ac)return;const s=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner(),w=ac.createGain();
 s.buffer=sample(kind,m);g.gain.value=v;p.pan.value=pan;w.gain.value=SEND[kind];s.connect(g).connect(p);p.connect(out);p.connect(w).connect(wetIn);s.start(max(t,ac.currentTime))}
function pad(ms,t,len,v){for(const m of ms)for(const c of[-7,6]){const o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';o.frequency.value=hz(m);o.detune.value=c;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+min(.5,len*.4));g.gain.setValueAtTime(v,t+len-.1);g.gain.linearRampToValueAtTime(0,t+len+.7);o.connect(g).connect(padIn);o.start(t);o.stop(t+len+.8)}}
function openSound(){
 if(ac){ac.resume?.();return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 ac=new AC({latencyHint:'interactive'});ac.resume?.();
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3.5;comp.attack.value=.006;comp.release.value=.22;
 const air=ac.createBiquadFilter();air.type='highshelf';air.frequency.value=2600;air.gain.value=5;
 const lim=ac.createDynamicsCompressor();lim.threshold.value=-5;lim.knee.value=2;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.12;
 const vol=ac.createGain();vol.gain.value=muted?0:VOL;comp.connect(air).connect(lim).connect(vol).connect(ac.destination);openSound.vol=vol;
 out=ac.createGain();out.gain.value=.8;out.connect(comp);
 const conv=ac.createConvolver(),n=floor(ac.sampleRate*3.1),ir=ac.createBuffer(2,n,ac.sampleRate);
 for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const u=i/n;lp+=mix(.75,.1,pow(u,.5))*(random()*2-1-lp);d[i]=lp*pow(1-u,2.6)*(i<900?i/900:1)}}
 conv.buffer=ir;wetIn=ac.createGain();const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=190;wetIn.connect(hp).connect(conv).connect(out);
 padIn=ac.createBiquadFilter();padIn.type='lowpass';padIn.frequency.value=950;padIn.Q.value=.3;const ps=ac.createGain();ps.gain.value=.45;padIn.connect(out);padIn.connect(ps).connect(wetIn)}

/* The tune is the traditional "Auld Lang Syne"; the arrangement is written for this card. [beat, beats held, note] */
const TUNE=[[[0,1.5,65],[1.5,.5,65],[2,1,65],[3,1,69]],[[0,1.5,67],[1.5,.5,65],[2,1,67],[3,1,69]],[[0,1.5,65],[1.5,.5,65],[2,1,69],[3,1,72]],[[0,3,74],[3,1,74]],
[[0,1.5,72],[1.5,.5,69],[2,1,69],[3,1,65]],[[0,1.5,67],[1.5,.5,65],[2,1,67],[3,1,69]],[[0,1.5,65],[1.5,.5,62],[2,1,62],[3,1,60]],[[0,3,65],[3,1,74]],
[[0,1.5,72],[1.5,.5,69],[2,1,69],[3,1,65]],[[0,1.5,67],[1.5,.5,65],[2,1,67],[3,1,74]],[[0,1.5,72],[1.5,.5,69],[2,1,69],[3,1,72]],[[0,3,74],[3,1,74]],
[[0,1.5,72],[1.5,.5,69],[2,1,69],[3,1,65]],[[0,1.5,67],[1.5,.5,65],[2,1,67],[3,1,69]],[[0,1.5,65],[1.5,.5,62],[2,1,62],[3,1,60]],[[0,3,65],[3,1,60]]];
const CH={F:[41,[57,60,65,69]],A:[45,[57,60,65,69]],C:[48,[58,60,64,67]],B:[46,[58,62,65,69]],D:[50,[57,60,62,65]],G:[43,[58,62,65,67]],M:[45,[57,60,64,67]]};
const PROG='FF CC FA BB FD GC BC FF DB CG FM BB AD GC BC FF'.split(' ');
const PENTA=[65,67,69,72,74,77,79,81,84,86,89,91,93,96];
function takeoff(t){/* harp climbs with the star, bells shake, strings swell */
 const run=[53,57,60,65,67,69,72,74,77,79,81,84,86,89];let b=0,i=0;const end=FLY/BEAT;
 while(b<end-.12){const u=b/end,m=run[min(run.length-1,floor(u*run.length*.8)+[0,1,2,1][i%4])];play('harp',m,t+b*BEAT,.3+.25*u,sin(i*.9)*.5);if(u>.45&&i%2)play('box',m+12>93?m:m+12,t+b*BEAT,.1+.14*u,-sin(i*.9)*.5);b+=u<.45?.5:u<.84?.25:.125;i++}
 for(let k=0;k<end;k++)play('sleigh',0,t+k*BEAT,.1+.03*k,.3);
 if(!calm){pad([53,57,60],t,BEAT*4,.022);pad([55,58,60,64],t+BEAT*4,BEAT*4,.03)}play('whoosh',0,t+FLY-.85,.5)}
function landing(t){for(const[m,v]of[[53,.5],[65,.4],[72,.32],[77,.34]])play('bell',m,t,v,(m-65)/24);[77,81,84,89].forEach((m,i)=>play('box',m,t+i*.05,.34,i*.25-.4));play('boom',0,t,.42);play('sleigh',0,t,.3);play('bass',41,t,.42);pad(CH.F[1],t,BEAT*4,.03)
 ;[60,65,69,72,77,72].forEach((m,i)=>play('harp',m,t+(1+i*.5)*BEAT,.3,sin(i)*.4));play('box',72,t+3*BEAT,.4);song.seen.push([t+3*BEAT,72])}
function bar(i,t){/* one bar of the arrangement; it fills out as the verses go by */
 const k=i%16,part=floor(i/8)%4,tune=TUNE[k],ch=[CH[PROG[k][0]],CH[PROG[k][1]]];
 song.ch.push([t,ch[0][1]],[t+2*BEAT,ch[1][1]]);if(song.ch.length>8)song.ch.splice(0,2);
 for(const[b,len,m]of tune){const at=t+b*BEAT+random()*.006;song.seen.push([at,m]);
  if(part!==2)play('box',m+12,at,len>=1?.46:.36,-.08);if(part===1&&b%2===0)play('bell',m,at,.2,.12);
  if(part===2){play('bell',m,at,.34,-.05);play('harp',m+12,at,.16,.2)}
  if(part===3){play('bell',m+12,at,.14,.2);const under=ch[b<2?0:1][1].map(x=>x+12).filter(x=>x<m+10).pop();if(under&&len>=1)play('box',under,at,.2,.25)}}
 for(let h=0;h<2;h++){const[b,v]=ch[h],at=t+h*2*BEAT;
  if(i>=4)play('bass',b,at,part?.5:.36);
  const pat=[v[0],v[1],v[2],v[3],v[2]+(part===2?12:0),v[3],v[1]+12,v[2]];
  if(part===0){play('harp',v[0],at,.24,-.3);play('harp',v[2],at+BEAT,.18,.3);if(i>=4)play('harp',v[1]+12,at+1.5*BEAT,.14,.1)}
  else for(let e=0;e<4;e++)play('harp',pat[(h*4+e)%8],at+e*BEAT/2,e?.2:.28,sin(e*1.7+h)*.45);
  if(part===2)for(const e of[.5,1.5])play('box',v[3]+12,at+e*BEAT,.1,.4)}
 if(part===1||part===3)for(let b=0;b<4;b+=part===3?.5:1)play('sleigh',0,t+b*BEAT,b%1?.07:b%2?.2:.12,.35);
 const pv=[.018,.026,.022,.032][part];
 if(PROG[k][0]===PROG[k][1])pad(ch[0][1],t,BEAT*4,pv);else{pad(ch[0][1],t,BEAT*2,pv);pad(ch[1][1],t+BEAT*2,BEAT*2,pv)}}
function conduct(){if(!ac||!song||ac.state!=='running')return;while(song.next<ac.currentTime-.2)song.next+=BEAT*4;while(song.next<ac.currentTime+.45){bar(song.i++,song.next);song.next+=BEAT*4}}
setInterval(conduct,90);
function startSong(){openSound();if(!ac)return;const t=ac.currentTime+.06;song={i:0,next:t+FLY+BEAT*4,seen:[],ch:[[0,CH.F[1]]],t0:t};takeoff(t);landing(t+FLY)}
function stopSong(){if(!ac)return;const old=ac;ac=null;song=null;try{openSound.vol.gain.linearRampToValueAtTime(0,old.currentTime+.15);setTimeout(()=>old.close(),220)}catch{}}
const fits=m=>{const c=song?.ch.filter(x=>x[0]<=ac.currentTime).pop()?.[1]||CH.F[1];let best=m,d=9;for(const x of c)for(let o=-24;o<=36;o+=12)if(abs(x+o-m)<d){d=abs(x+o-m);best=x+o}return best};
const MOTIF=[[0,2,4,7],[0,3,2,4],[4,2,1,0],[0,1,2,5],[2,0,3,5],[0,4,3,7]];
function jingle(i,pan){/* first note at once, the rest on the beat, always in the chord being played */
 if(!ac)return;const t=ac.currentTime,base=i%7,mo=MOTIF[i%6],step=BEAT/4;let g=t+step;if(song){const r=(t-song.t0)%step;g=t+step-r;if(g-t<.07)g+=step}
 const ns=mo.map((d,k)=>{const m=PENTA[min(PENTA.length-1,base+d)];return k===0||k===3?fits(m):m});
 play('bell',ns[0]+(ns[0]<72?12:0),t,.42,pan);play('box',ns[0]+12>96?ns[0]:ns[0]+12,t,.3,pan);
 for(let k=1;k<4;k++)play('box',ns[k]<76?ns[k]+12:ns[k],g+(k-1)*step,.4-.04*k,pan*(1-k*.3))}

/* ---------- layout and painted scene ---------- */
const stage=$('stage'),fx=$('fx'),starEl=$('star'),facets=['#fffaf0','#f2c39a','#ffe7c6','#d4523a','#f6cda6','#ab3326','#ffdfba','#dd6c56','#fff0da','#e69b78'];
{let s='';const P=i=>{const r=i%2?19.5:48,a=i*Math.PI/5-Math.PI/2;return`${(cos(a)*r).toFixed(1)},${(sin(a)*r).toFixed(1)}`};
 for(let i=0;i<10;i++)s+=`<polygon points="0,0 ${P(i)} ${P((i+1)%10)}" fill="${facets[i]}" stroke="${facets[i]}" stroke-width=".6"/>`;
 starEl.querySelector('svg').innerHTML=s+`<polygon points="${[...Array(10).keys()].map(P).join(' ')}" fill="none" stroke="#fffaf0" stroke-width="1.6" stroke-linejoin="round"/>`}
let W=0,H=0,D=1,wide=false,cx,by,TH,starRest,room;
const words=$('words'),nameEl=$('name'),yearEl=$('year');
const spans=(el,ls)=>{if([...el.children].map(x=>x.textContent).join('\n')!==ls.join('\n'))el.replaceChildren(...ls.map(s=>{const x=document.createElement('span');x.textContent=s;return x}))};
/* Sizes come from the letters as they stand on the page, never from a guess: the lettering may still be loading. */
const widest=el=>{el.style.fontSize='100px';return max(1,...[...el.children].map(x=>x.getBoundingClientRect().width))/100};
function twoLines(s){const ch=[...s],mid=ch.length/2;let best=-1,d=1e9;ch.forEach((c,i)=>{if(/[\s、，,&＆及同和]/.test(c)&&i&&i<ch.length-1&&abs(i+.5-mid)<d){d=abs(i+.5-mid);best=i}});
 if(best<0&&/[\u3000-\u9fff]/.test(s)&&ch.length>5)best=Math.ceil(mid)-1;
 return best>0?[ch.slice(0,best+1).join('').trim(),ch.slice(best+1).join('').trim()]:[s]}
function place(){
 const sf=getComputedStyle($('safe')),[st,sr,sb,sl]=['Top','Right','Bottom','Left'].map(x=>parseFloat(sf['padding'+x])||0),w=words.style,top=max(st+10,stage.clientHeight*.03);
 W=stage.clientWidth;H=stage.clientHeight;D=min(window.devicePixelRatio||1,2);wide=W/H>1.15;
 const foot=H-sb;/* the part above the home bar */
 let low,big;
 if(wide){cx=W*.69;by=min(H*.83,foot-84-min(H*.043,38));TH=min(H*.66,W*.5,(by-st-30)/1.02);w.left=max(W*.05,sl+14)+'px';room=W*.69-TH*.44-parseFloat(w.left)-10;room=min(room,W*.46);low=by-H*.13;big=min(W*.1,H*.24,150)}
 else{cx=W/2;by=foot*.8;const side=max(16,sl+12,sr+12);w.left=side+'px';room=W-side*2;low=by-H*.33-50;big=min(W*.25,H*.135,150)}
 w.width=room+'px';w.top=top+'px';
 const full=card.to||L.hello;spans(yearEl,[YEAR]);spans(nameEl,[full]);
 const fit=room*.95;let one=widest(nameEl);if(fit/one<big*.62&&twoLines(full)[1]){spans(nameEl,twoLines(full));one=widest(nameEl)}
 const yr=widest(yearEl);let b=0;
 for(const k of[1,.92,.85,.78,.7,.62,.55]){words.style.setProperty('--k',k);nameEl.style.fontSize=min(big*k,fit/one)+'px';yearEl.style.fontSize=min(big*k,fit/yr)+'px';b=words.offsetTop+words.offsetHeight;if(b<=low)break}
 if(wide)w.top=max(top,(low+top-words.offsetHeight)/2)+'px';else TH=clamp(by-b-50,H*.24,min(H*.54,W*1.2));
 const tip=by-TH*1.02,it=$('intro').style,hs=$('hint').style;
 it.left=w.left;it.width=w.width;it.fontSize='';const ih=()=>$('intro').offsetHeight,hi=(wide?low:tip-14)-top;
 for(let px=parseFloat(getComputedStyle($('intro')).fontSize);ih()>hi&&px>16;px-=1.5)it.fontSize=px+'px';
 it.top=top+max(0,(hi-ih())*(wide?.5:.42))+'px';
 starRest=[cx,by+min(H*.043,38)];const t=$('tap').style;t.left=cx+'px';t.top=starRest[1]+'px';
 if(wide){hs.left=w.left;hs.width=w.width;hs.bottom=(H<500?sb+14:H*.085)+'px'}else{hs.left='0';hs.width='100%';hs.bottom=max(16,sb+6)+54+'px'}
 const now=[W,H,D,by,TH].join();if(now!==painted){painted=now;paint($('bg'),0);paint($('lit'),1)}sizeFx()}
let painted='';
let Q=1;/* drops on phones that cannot keep up */
const sizeFx=()=>{const w=round(W*D*Q),h=round(H*D*Q);if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h}};
const mc=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
function paint(cv,lit){
 cv.width=round(W*D);cv.height=round(H*D);const g=cv.getContext('2d'),R=seeded(11);g.scale(D,D);
 const hz=by-H*.075,lin=(y0,y1,...s)=>{const l=g.createLinearGradient(0,y0,0,y1);s.forEach(([o,c])=>l.addColorStop(o,c));return l};
 g.fillStyle=lit?lin(0,hz,[0,'#071c27'],[.45,'#0f4250'],[.76,'#3b7f80'],[.92,'#a9b59f'],[1,'#f3bf9b']):lin(0,hz,[0,'#04111a'],[.45,'#0a303d'],[.76,'#275f67'],[.92,'#76958f'],[1,'#d3a08a']);g.fillRect(0,0,W,hz+2);
 for(let i=0;i<150;i++){const y=pow(R(),1.5)*hz*.8,r=.4+R()*1.1;g.globalAlpha=(1-y/hz)*(.35+R()*.6);g.fillStyle='#eafaf5';g.beginPath();g.arc(R()*W,y,r,0,TAU);g.fill()}g.globalAlpha=1;
 const u=H/844;
 /* mountains: a lit face, a shaded face and a snow cap each */
 const peak=(x,w,h,base,face,shade,cap,seed)=>{const Q=seeded(seed),jag=(x0,y0,x1,y1,n,j)=>[...Array(n)].map((_,i)=>{const t=(i+1)/n;return[mix(x0,x1,t)+(i<n-1?(Q()-.5)*j:0),mix(y0,y1,t)+(i<n-1?(Q()-.5)*j:0)]}),
  poly=(c,...p)=>{g.beginPath();p.flat().forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fillStyle=c;g.fill()},top=[x,base-h],L=jag(...top,x-w,base,7,h*.1),Rr=jag(...top,x+w*.9,base,7,h*.1),M=jag(...top,x+w*.16,base,8,h*.13);
  poly(face,[top],L,[[x+w*.9,base]],Rr.slice().reverse());poly(shade,[top],Rr,M.slice().reverse());
  const zz=[L[2],[mix(L[2][0],x,.35),L[2][1]-h*.1],[mix(L[2][0],x,.55),L[2][1]+h*.06],[mix(L[2][0],x,.8),L[2][1]-h*.07],M[2]];poly(cap[0],[top],L.slice(0,2),zz,M.slice(0,2).reverse());
  poly(cap[1],[top],Rr.slice(0,2),[[mix(Rr[1][0],M[2][0],.3),Rr[1][1]+h*.11],[mix(Rr[1][0],M[2][0],.6),Rr[1][1]-h*.01]],M.slice(0,3).reverse())};
 const MC=lit?['#94aca4','#5f8a8b',['#fff3e0','#c3d3c9']]:['#5b8287','#3a666f',['#c3d6d2','#86a8ab']],MN=lit?['#6c9694','#3f7073',['#fbeede','#aac6c0']]:['#3f6c74','#274f5a',['#aac6c6','#6d9499']];
 [[.08,.2,.1],[.37,.22,.125],[.66,.2,.11],[.95,.24,.13]].forEach(([x,w,h],i)=>peak(W*x,max(W*w,H*h*1.25),H*h,hz+14*u,...MC,20+i));
 [[-.04,.2,.085],[.21,.19,.08],[.53,.2,.07],[.8,.19,.092],[1.05,.2,.075]].forEach(([x,w,h],i)=>peak(W*x,max(W*w,H*h*1.4),H*h,hz+20*u,...MN,40+i));
 /* village */
 const house=(x,y,s,f)=>{const w=30*s,h=17*s;g.fillStyle=lit?'#3b2b2c':'#14333d';g.fillRect(x-w/2,y-h,w,h+5*s);
  g.beginPath();g.moveTo(x-w*.64,y-h+2*s);g.lineTo(x-w*.06,y-h-15*s);g.lineTo(x+w*.06,y-h-15*s);g.lineTo(x+w*.64,y-h+2*s);g.quadraticCurveTo(x,y-h+5*s,x-w*.64,y-h+2*s);g.fillStyle=lit?'#f1eee2':'#a5c4c6';g.fill();
  g.fillStyle=lit?'#ffd89a':f?'#c98f5c':'#1f4954';for(const k of[-.25,.2])g.fillRect(x+w*k-2.500*s,y-h+6*s,6*s,7*s);
  if(lit){const r=g.createRadialGradient(x,y-h*.4,1,x,y-h*.4,w*1.3);r.addColorStop(0,'#ffcf8a77');r.addColorStop(1,'#ffcf8a00');g.fillStyle=r;g.fillRect(x-w*1.4,y-w*1.6,w*2.8,w*2.6)}};
 const pine=(x,y,h,c,s)=>{for(let k=0;k<3;k++){const t=y-h+h*k*.26,b=t+h*.46,w=h*(.15+.09*k);g.beginPath();g.moveTo(x,t);g.quadraticCurveTo(x+w*.35,b-h*.1,x+w,b);g.quadraticCurveTo(x,b+h*.06,x-w,b);g.quadraticCurveTo(x-w*.35,b-h*.1,x,t);g.fillStyle=c;g.fill();
   g.beginPath();g.moveTo(x,t);g.quadraticCurveTo(x-w*.35,b-h*.1,x-w,b);g.quadraticCurveTo(x-w*.4,b-h*.06,x,t);g.fillStyle=s;g.fill()}};
 const gy=hz+22*u,sc=clamp(W/390,1,1.9)*u;
 for(const[x,s]of[[.03,1],[.13,1.25],[.235,.95],[.315,.8],[.7,.85],[.79,1.1],[.89,1.3],[.985,1]]){pine(W*x+20*sc*s,gy+2*u,34*s*sc,lit?'#1f5a58':'#123d48',lit?'#7fb3a8':'#3c6c74');house(W*x,gy+(s-1)*10*u,s*sc,R()>.55)}
 {const x=W*.255,y=gy-6*u,s=sc;g.fillStyle=lit?'#4a3432':'#173943';g.fillRect(x-6*s,y-34*s,12*s,40*s);g.beginPath();g.moveTo(x-9*s,y-33*s);g.lineTo(x,y-62*s);g.lineTo(x+9*s,y-33*s);g.fillStyle=lit?'#f1eee2':'#a5c4c6';g.fill();g.fillStyle=lit?'#ffd89a':'#c98f5c';g.fillRect(x-2*s,y-26*s,4*s,7*s)}
 /* snow */
 const land=(y0,dy,c0,c1)=>{g.beginPath();g.moveTo(0,y0+dy);g.bezierCurveTo(W*.25,y0-dy,W*.4,y0-dy*.6,W*.55,y0);g.bezierCurveTo(W*.72,y0+dy*.7,W*.85,y0-dy*.3,W,y0-dy*.5);g.lineTo(W,H);g.lineTo(0,H);g.closePath();g.fillStyle=lin(y0-abs(dy),H,[0,c0],[1,c1]);g.fill()};
 land(by-H*.032,9*u,lit?'#e2ebe2':'#86acb2',lit?'#7fb0b3':'#2d616d');
 land(by-H*.006,-11*u,lit?'#fbf4e6':'#9fc0c3',lit?'#6ba3aa':'#1d4b58');
 if(lit){const r=g.createRadialGradient(cx,by+H*.01,4,cx,by+H*.01,TH*.95);r.addColorStop(0,'#ffcf96d9');r.addColorStop(.35,'#ffc08a70');r.addColorStop(1,'#ffb98a00');g.save();g.beginPath();g.rect(0,by-H*.012,W,H);g.clip();g.translate(0,(by+H*.01)*.64);g.scale(1,.36);g.fillStyle=r;g.fillRect(0,0,W,H*4);g.restore()}
 /* footprints walking up to the star */
 for(let i=0;i<9;i++){const t=i/9,y=mix(H*1.01,starRest[1]+H*.035,pow(t,.8)),k=mix(1.25,.5,t)*u,x=cx+sin(t*3.1)*W*.1*(1-t)+(i%2?10:-10)*k;g.save();g.translate(x,y);g.rotate(.12*(i%2?1:-1));g.fillStyle=lit?'#5b93a0':'#1c4a57';g.globalAlpha=.55;g.beginPath();g.ellipse(0,0,5.500*k,9*k,0,0,TAU);g.fill();g.beginPath();g.ellipse(0,11*k,4.200*k,4.500*k,0,0,TAU);g.fill();g.restore()}
 /* shadow and trunk */
 g.save();g.translate(cx,by+H*.004);g.scale(1,.15);{const r=g.createRadialGradient(0,0,TH*.05,0,0,TH*.42),c=lit?'110,72,62':'12,52,66';r.addColorStop(0,`rgba(${c},.75)`);r.addColorStop(1,`rgba(${c},0)`);g.fillStyle=r;g.beginPath();g.arc(0,0,TH*.42,0,TAU);g.fill()}g.restore();
 const tw=TH*.032;g.beginPath();g.moveTo(cx-tw*.8,by-TH*.2);g.lineTo(cx+tw*.8,by-TH*.2);g.quadraticCurveTo(cx+tw,by-TH*.02,cx+tw*1.5,by+TH*.012);g.quadraticCurveTo(cx,by+TH*.024,cx-tw*1.5,by+TH*.012);g.quadraticCurveTo(cx-tw,by-TH*.02,cx-tw*.8,by-TH*.2);g.fillStyle=lit?'#5b372b':'#1b2b30';g.fill();
 g.beginPath();g.moveTo(cx-tw*.8,by-TH*.2);g.lineTo(cx-tw*.2,by-TH*.2);g.lineTo(cx-tw*.3,by+TH*.014);g.lineTo(cx-tw*1.5,by+TH*.012);g.quadraticCurveTo(cx-tw,by-TH*.02,cx-tw*.8,by-TH*.2);g.fillStyle=lit?'#8a5740':'#2c444a';g.fill()}

/* ---------- the tree: real boughs in 3D, built once ---------- */
const cone=y=>.4*pow(max(0,1-y),.86)+.012,needles=[],bulbs=[],balls=[];
{const R=seeded(4),T=19;
 /* each needle: start xyz, end xyz, tone, kind (0 green, 1 snowy, 2 dark heart of the tree) */
 for(let k=0;k<T;k++){const h=.13+.875*pow(k/(T-1),.86),len=cone(h),n=round(6+len*25);
  if(k>1)for(let j=0;j<n*2;j++){const a=j/n/2*TAU+R()*.3,r=len*(.12+R()*.5),y=h-r*.52-.005,nl=.05+len*.1;needles.push([cos(a)*r,y,sin(a)*r,cos(a)*(r+nl),y-nl*.55,sin(a)*(r+nl),R()*.4,2])}
  for(let j=0;j<n;j++){const a=j/n*TAU+k*1.15+R()*.34,l=len*(.82+R()*.32),c=round(10+l*135),ca=cos(a),sa=sin(a);
   for(let i=0;i<c;i++){const s=(i+.6)/c,r=s*l,y=h-l*(.6*s-.24*s*s)+(R()-.5)*.006,side=i%3-1,nl=(.017+.03*(1-s*.75)*(len+.4))*(.7+R()*.6),f=side?.8:1,q=side*.55;
    needles.push([ca*r,y,sa*r,ca*r+(ca*f-sa*q)*nl,y-nl*(.25+.5*R()),sa*r+(sa*f+ca*q)*nl,s*.6+R()*.4,R()<.03+.3*s*s*(side?1:1.4)?1:0])}}}
 const C=['#ffb13d','#ff3524','#ffe6b0','#19d3b4','#ff7420','#ff5a8c'].map(rgb);let a=.4,y=.075,i=0;
 while(y<.955){const r=cone(y+.035)*.97;bulbs.push({a,y,r,c:C[i++%6],p:R()*TAU,f:0});const d=min(.55,.064/max(r,.03));a+=d;y+=d*.0205}
 const B=['#c9281f','#f4e6cf','#0f8f80','#d98a3d','#e2677a'].map(rgb);
 [.15,.2,.25,.31,.35,.41,.46,.52,.58,.64,.71,.78].forEach((y,i)=>balls.push({i,a:i*2.4+.5,y:y-.03,r:cone(y)*.93,c:B[i%5],s:.036-.008*y,k:0,v:0,sw:0,w:0,x:0,sy:0,z:0}))}

/* ---------- drawing sparks: WebGL, with a plain canvas as the fallback ---------- */
const CAP=17000,F=9,A=new Float32Array(CAP*F);let n=0;
const put=(x,y,s,a,r,g,b,o,k)=>{if(n>=CAP||o<.004)return;const i=n++*F;A[i]=x;A[i+1]=y;A[i+2]=s;A[i+3]=a;A[i+4]=r;A[i+5]=g;A[i+6]=b;A[i+7]=o;A[i+8]=k};
const GLOW=0,LEAF=1,BALL=2,SNOW=3,GLINT=4;
function glPainter(){
 const gl=/[?&]lite/.test(location.search)?null:fx.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false});if(!gl)return null;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
 const p=gl.createProgram();
 gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec4 p;attribute vec4 c;attribute float k;uniform vec3 u;varying vec4 C;varying float K;varying vec2 S;
 void main(){gl_Position=vec4(p.x/u.x*2.-1.,1.-p.y/u.y*2.,0.,1.);gl_PointSize=p.z*u.z;C=c;K=k;S=vec2(cos(p.w),sin(p.w));}`));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec4 C;varying float K;varying vec2 S;
 void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q);
 if(K<.5){float a=pow(max(0.,1.-d),2.4),h=smoothstep(.3,.04,d);gl_FragColor=vec4((C.rgb*(a*1.1+h*.5)+vec3(h*.6*S.x))*C.a,0.);}
 else if(K<1.5){vec2 r=vec2(q.x*S.x+q.y*S.y,q.y*S.x-q.x*S.y);float a=smoothstep(.2,.07,abs(r.y))*smoothstep(1.,.72,abs(r.x))*C.a;gl_FragColor=vec4(C.rgb*a,a);}
 else if(K<2.5){if(d>1.)discard;float z=sqrt(1.-d*d);vec3 N=vec3(q.x,-q.y,z);float f=max(0.,dot(N,normalize(vec3(-.3,.75,.6)))),s=pow(max(0.,dot(N,normalize(vec3(-.35,.55,.75)))),38.),e=pow(1.-z,2.5);
  vec3 o=C.rgb*(.3+.85*f)+vec3(1.,.93,.82)*s*.95+mix(C.rgb,vec3(1.,.8,.6),.6)*e*.5;float a=smoothstep(1.,.93,d)*C.a;gl_FragColor=vec4(o*mix(.45,1.,S.x)*a,a);}
 else if(K<3.5){float a=smoothstep(1.,.35,d)*C.a;gl_FragColor=vec4(C.rgb*a,a);}
 else{vec2 b=abs(q);float a=(pow(max(0.,1.-b.x),5.)*pow(max(0.,1.-b.y*9.),2.)+pow(max(0.,1.-b.y),5.)*pow(max(0.,1.-b.x*9.),2.)+pow(max(0.,1.-d*3.),2.))*C.a;gl_FragColor=vec4(mix(C.rgb,vec3(1.),.5)*a,0.);}}`));
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('link');gl.useProgram(p);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,A.byteLength,gl.DYNAMIC_DRAW);
 [['p',4,0],['c',4,16],['k',1,32]].forEach(([a,c,o])=>{const l=gl.getAttribLocation(p,a);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,c,gl.FLOAT,false,F*4,o)});
 const U=gl.getUniformLocation(p,'u');gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
 fx.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});fx.addEventListener('webglcontextrestored',()=>{lost=false;painter=glPainter()});
 return()=>{gl.viewport(0,0,fx.width,fx.height);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform3f(U,W,H,D*Q);gl.bufferSubData(gl.ARRAY_BUFFER,0,A.subarray(0,n*F));gl.drawArrays(gl.POINTS,0,n)}}
function flatPainter(){const g=fx.getContext('2d'),S=new Map();
 const spot=(r,gr,b)=>{const q=v=>round(clamp(v)*7)*36,c=q(r)+','+q(gr)+','+q(b);let s=S.get(c);if(!s){s=document.createElement('canvas');s.width=s.height=48;const x=s.getContext('2d'),l=x.createRadialGradient(24,24,0,24,24,24);l.addColorStop(0,'#fff');l.addColorStop(.14,`rgba(${c},.9)`);l.addColorStop(.4,`rgba(${c},.28)`);l.addColorStop(1,`rgba(${c},0)`);x.fillStyle=l;x.fillRect(0,0,48,48);S.set(c,s)}return s};
 return()=>{g.setTransform(D*Q,0,0,D*Q,0,0);g.clearRect(0,0,W,H);g.lineCap='round';
  for(let i=0,e=n*F;i<e;i+=F){const k=A[i+8],x=A[i],y=A[i+1],s=A[i+2],o=min(1,A[i+7]);
   if(k===LEAF){if((i/F)%2)continue;const c=cos(A[i+3])*s*.42,d=sin(A[i+3])*s*.42;g.globalAlpha=o;g.strokeStyle=`rgb(${A[i+4]*255|0},${A[i+5]*255|0},${A[i+6]*255|0})`;g.lineWidth=s*.2;g.beginPath();g.moveTo(x-c,y-d);g.lineTo(x+c,y+d);g.stroke()}
   else if(k===BALL||k===SNOW){const q=k===BALL?mix(.3,1.1,cos(A[i+3]))*255:255;g.globalAlpha=o;g.fillStyle=`rgb(${A[i+4]*q|0},${A[i+5]*q|0},${A[i+6]*q|0})`;g.beginPath();g.arc(x,y,s*(k===BALL?.48:.36),0,TAU);g.fill();if(k===BALL){g.fillStyle=`rgba(255,255,255,${.5*cos(A[i+3])})`;g.beginPath();g.arc(x-s*.14,y-s*.18,s*.1,0,TAU);g.fill()}}
   else{g.globalCompositeOperation='lighter';g.globalAlpha=o;g.drawImage(spot(A[i+4],A[i+5],A[i+6]),x-s/2,y-s/2,s,s);g.globalCompositeOperation='source-over'}}g.globalAlpha=1}}
let painter,lost=false;try{painter=glPainter()}catch{painter=null}const flat=!painter;if(flat)painter=flatPainter();

/* ---------- things that move ---------- */
let phase='idle',T=0,ft=0,yaw=.3,spin=.16,level=-.2,glow=0,starX=0,starY=0,beat=0,mood=0;
const sparks=[],rockets=[],waves=[],dots=[],plan=[];
const IV=rgb('#fff0d6'),CO=rgb('#ff7a5c'),GO=rgb('#ffc98a'),JA=rgb('#6fe0c8'),RO=rgb('#ff9fb0'),RD=rgb('#ff4a36'),PAL=[IV,CO,GO,JA,RO,RD];
const flakes=[...Array(calm?40:130)].map(()=>({x:random(),y:random(),z:.3+random()*.7,p:random()*TAU}));
const spark=(x,y,vx,vy,life,size,c,g=60,drag=1.2)=>{if(sparks.length<(flat?380:1400))sparks.push({x,y,vx,vy,t:0,life,size,c,g,drag})};
const later=(s,f)=>plan.push([T+s,f]);
function burst(x,y,kind,size){const N=flat?48:kind===3?90:120,c=PAL[floor(random()*6)],c2=PAL[floor(random()*6)];
 for(let i=0;i<N;i++){const a=i/N*TAU;let vx,vy,k=1;
  if(kind===0){const z=random()*2-1,r=Math.sqrt(1-z*z);vx=cos(a*7)*r;vy=z;k=.55+.5*pow(random(),.4)}
  else if(kind===1){vx=pow(sin(a),3)*1.05;vy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/15.5}
  else if(kind===2){const q=(a/TAU*5)%1,r=mix(1,.42,1-abs(q*2-1));const b=a-Math.PI/2;k=i%3===2?.62:i%3?1:.94;vx=cos(b)*r*1.1;vy=sin(b)*r*1.1}
  else{vx=cos(a);vy=sin(a)*.95;k=.35+.65*(i%3)/2}
  spark(x,y,vx*size*k*2.3,vy*size*k*2.3,1.5+random()*.9,mix(10,17,random()),i%3?c:c2,kind===0?46:26,2.1)}
 spark(x,y,0,0,.35,size*2.2,IV,0,0)}
function firework(x,y,loud=1){const t=.72,x0=x+(cx-x)*.16,y0=by-H*.05,pan=clamp(x/W*2-1,-.8,.8);rockets.push({x0,y0,x,y,t:0,d:t,k:floor(random()*4),s:min(W,H)*(.15+random()*.07)});
 if(ac){const a=ac.currentTime;play('whoosh',0,a,.34*loud,pan);play('boom',0,a+t,.5*loud,pan);play('crackle',0,a+t+.25,.2*loud,pan);const m=fits(77);[0,1,2].forEach(i=>play('box',fits(m+i*4),a+t+i*.07,.24*loud,pan))}}
function ring(b){b.w=1;b.k+=3.2;jingle(b.i,clamp((b.x-W/2)/W*1.6,-.7,.7));waves.push({x:b.x,y:b.sy,t:0,p:1.5});for(let i=0;i<18;i++){const a=random()*TAU,v=40+random()*130;spark(b.x,b.sy,cos(a)*v,sin(a)*v-40,.5+random()*.6,5+random()*7,i%2?b.c:IV,150)}}

/* letters made of sparks */
function letters(el){/* points on the ink of a line of text, in stage pixels */
 const box=stage.getBoundingClientRect(),px=parseFloat(getComputedStyle(el).fontSize),pts=[];
 for(const s of el.querySelectorAll('span')){const r=s.getBoundingClientRect(),w=Math.ceil(r.width)+20,h=Math.ceil(r.height)+20,cv=mc.canvas;cv.width=w;cv.height=h;mc.font=`900 ${px}px ${getComputedStyle(el).fontFamily}`;mc.fillStyle='#fff';
  const m=mc.measureText(s.textContent),u=m.fontBoundingBoxAscent||px*.9,d=m.fontBoundingBoxDescent||px*.25;mc.setTransform(r.width/max(1,m.width),0,0,1,10,10);mc.fillText(s.textContent,0,(r.height-u-d)/2+u);mc.setTransform(1,0,0,1,0,0);
   const a=mc.getImageData(0,0,w,h).data,st=max(2,round(px/26));for(let y=0;y<h;y+=st)for(let x=0;x<w;x+=st)if(a[(y*w+x)*4+3]>120)pts.push([r.left-box.left+x-10+(random()-.5)*st,r.top-box.top+y-10+(random()-.5)*st])}
 for(let i=pts.length-1;i>0;i--){const j=floor(random()*(i+1));[pts[i],pts[j]]=[pts[j],pts[i]]}return pts}
let written=null;/* the words that the sparks are forming now */
function write(el,from){written=el;const p=letters(el),N=min(p.length,flat?420:1500);if(!N)return;
 if(from)for(let i=0;i<N;i++){const a=random()*TAU,v=pow(random(),.5)*min(W,H)*1.1;dots.push({x:from[0],y:from[1],vx:cos(a)*v,vy:sin(a)*v,w:.15+random()*.5,p:random()*TAU,c:random()<.16?CO:random()<.3?GO:IV,s:4+random()*5})}
 while(dots.length<N){const o=dots[floor(random()*dots.length)];dots.push({...o,p:random()*TAU})}
 dots.forEach((d,i)=>{[d.tx,d.ty]=p[i%p.length];if(!from){d.w=random()*.5;const a=random()*TAU,v=60+random()*160;d.vx+=cos(a)*v;d.vy+=sin(a)*v}});mood=0}

/* ---------- the show ---------- */
const breaks=s=>s.replace(/[，。、！？；：]/g,'$&\u200b'); /* Chinese lines may break after a comma, never inside a phrase */
const show=(i,on)=>$(i).classList.toggle('off',!on);
function begin(){if(phase!=='idle'||!card.ok)return;place();phase='fly';ft=0;startSong();$('tap').hidden=true;show('intro',0);show('hint',0)}
function arrive(){phase='lit';level=2;$('lit').style.opacity=1;starEl.children[1].style.opacity=1;
 waves.push({x:starX,y:starY,t:0,p:2.4});
 for(let i=0;i<70;i++){const a=random()*TAU,v=60+random()*260;spark(starX,starY,cos(a)*v,sin(a)*v,.7+random(),5+random()*9,PAL[i%3],90)}
 if(!calm){firework(W*(wide?.52:.14),H*.3,.35);later(.5,()=>firework(W*.88,H*.36,.35))}
 write(yearEl,[starX,starY]);later(1.25,()=>show('year',1));
 later(BEAT*3.4,()=>{show('year',0);write(nameEl);later(1.25,()=>{show('name',1);show('hello',1)});later(2.4,()=>show('msg',1));later(3.3,()=>show('sign',1));
  later(4.6,()=>{$('make').hidden=!INVITE;$('again').hidden=false;show('hint',1)});later(16,()=>show('hint',0));let k=0;const more=()=>{if(calm||k++>14)return;firework(W*(random()<.5?mix(.06,.2,random()):mix(.8,.94,random())),by-H*mix(.3,.46,random()),.22);later(7+random()*6,more)};later(7,more)})}
function reset(){stopSong();phase='idle';ft=0;level=-.2;glow=0;plan.length=sparks.length=rockets.length=waves.length=dots.length=0;
 document.documentElement.lang=card.lang==='zh'?'zh-Hant-HK':'en';
 written=null;$('intro').textContent=breaks(card.ok?L.intro(card.to,card.from):L.lost);$('tap').textContent=L.tap;$('hello').textContent=L.hello;$('msg').textContent=breaks(card.msg||L.msg);$('sign').textContent=L.sign(card.from);$('hint').textContent=breaks(L.hint);$('make').textContent=L.make;
 for(const i of['hello','year','name','msg','sign','hint'])show(i,0);show('intro',1);$('tap').hidden=!card.ok;$('again').hidden=$('make').hidden=true;$('lit').style.opacity=0;starEl.children[1].style.opacity=0;place()}

function step(dt){
 T+=dt;for(let i=plan.length-1;i>=0;i--)if(plan[i][0]<=T)plan.splice(i,1)[0][1]();
 if(!calm)yaw+=spin*dt;if(!drag)spin=mix(spin,.16,1-exp(-dt*1.1));
 if(phase==='fly'){ft+=dt;if(ft>=FLY)arrive()}
 const seen=song?.seen;while(seen&&seen.length&&ac&&seen[0][0]<=ac.currentTime){const m=seen.shift()[1];beat=1;if(phase==='lit'&&!calm)waves.push({x:starX,y:starY,t:0,p:.55,m})}
 beat*=exp(-dt*3.4);
 for(let i=waves.length-1;i>=0;i--)if((waves[i].t+=dt)>1.5)waves.splice(i,1);
 for(const b of balls){b.v+=(-90*b.sw-3.2*b.v)*dt+b.k;b.k=0;b.sw+=b.v*dt;b.w*=exp(-dt*2.2)}
 for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];if((s.t+=dt)>s.life){sparks[i]=sparks[sparks.length-1];sparks.pop();continue}const q=exp(-s.drag*dt);s.vx*=q;s.vy=s.vy*q+s.g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt}
 for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];r.t+=dt;const u=min(1,r.t/r.d),e=1-pow(1-u,2.2),x=mix(r.x0,r.x,e),y=mix(r.y0,r.y,e);spark(x,y,(random()-.5)*26,40+random()*30,.4,6+random()*5,GO,40);if(u>=1){rockets.splice(i,1);burst(r.x,r.y,r.k,r.s)}}
 mood+=dt;for(const d of dots){if((d.w-=dt)>0){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vx*=exp(-dt*2.6);d.vy*=exp(-dt*2.6);continue}
  const q=min(dt,.034);d.vx+=((d.tx-d.x)*52-d.vx*11.5)*q;d.vy+=((d.ty-d.y)*52-d.vy*11.5)*q;d.x+=d.vx*q;d.y+=d.vy*q}}

function scene(){
 n=0;const ca=cos(yaw),sa=sin(yaw),G=phase==='idle'?0:1;
 glow=mix(glow,G,.03);
 /* star: rests on the snow, circles up, sits on top */
 let sx,sy,behind=false,turn=0,size=1;const topY=by-TH*1.02;
 if(phase==='idle'){sx=starRest[0];sy=starRest[1]+(calm?0:sin(T*1.7)*4);turn=calm?0:sin(T*1.1)*9;size=1+.05*sin(T*2.2)}
 else if(phase==='fly'){const u=clamp(ft/FLY),h=pow(u,1.12)*(1+.06*sin(u*Math.PI)),a=u*TAU*3.5,r=(cone(h)+.075)*(1-smooth(.9,1,u)),z=cos(a)*r;
  sx=cx+(calm?0:sin(a))*r*TH*(1+z*.3);sy=mix(by,topY,h)+z*TH*.12;const q=smooth(0,.1,u);sx=mix(starRest[0],sx,q);sy=mix(starRest[1],sy,q);behind=z<0&&u>.08&&u<.95;turn=calm?0:u*1080;size=mix(1,.82,u)*(1+z*.5);level=h-.02;
  if(!calm)for(let i=0;i<(flat?2:5);i++)spark(sx+(random()-.5)*12,sy+(random()-.5)*12,(random()-.5)*50,(random()-.5)*40+14,.5+random()*.8,4+random()*8,PAL[floor(random()*4)],70)}
 else{sx=cx;sy=topY;size=.82+.07*beat;turn=calm?0:sin(T*.8)*5}
 starX=sx;starY=sy;const ss=size*clamp(TH/420,.72,1.35);starEl.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) scale(${ss.toFixed(3)})`;starEl.lastElementChild.style.transform=`rotate(${turn.toFixed(1)}deg)`;starEl.style.zIndex=behind?1:3;
 const persp=.28,X=(x,z)=>cx+x*TH*(1+z*persp),Y=(y,z)=>by-y*TH+z*TH*.12;
 const on=y=>phase==='idle'?0:smooth(y-.02,y+.1,level);
 const wave=(x,y)=>{let s=0;for(const w of waves){const d=hypot(x-w.x,y-w.y)-w.t*TH*1.15;s+=w.p*exp(-d*d/(TH*TH*.0035))*(1-w.t/1.5)}return s};
 /* needles, back half first */
 const draw=front=>{for(let i=0,e=needles.length;i<e;i++){if(Q<.7&&i%3===2)continue;const q=needles[i],z0=q[2]*ca-q[0]*sa;if(z0>=0!==front)continue;
  const x0=q[0]*ca+q[2]*sa,x1=q[3]*ca+q[5]*sa,z1=q[5]*ca-q[3]*sa,ax=X(x0,z0),ay=Y(q[1],z0),bx=X(x1,z1),bbY=Y(q[4],z1),dx=bx-ax,dy=bbY-ay,len=max(5,hypot(dx,dy)*1.3),l=on(q[1]),sh=clamp(.56+z0*1.5+q[6]*.3),t=q[6];
  let r,g,b;if(q[7]===2){r=mix(.018,.03,l);g=mix(.085,.17,l);b=mix(.11,.15,l)}else if(q[7]){r=mix(.36,1,l)*sh;g=mix(.54,.96,l)*sh;b=mix(.6,.88,l)*sh}else{r=mix(.03+t*.03,.02+t*t*.3,l)*sh*1.2;g=mix(.12+t*.1,.2+t*.42,l)*sh*1.2;b=mix(.15+t*.1,.19+t*.16,l)*sh*1.15}
  put((ax+bx)/2,(ay+bbY)/2,len,Math.atan2(dy,dx),r,g,b,1,LEAF)}};
 const lights=front=>{for(const b of bulbs){const s=sin(b.a),c=cos(b.a),x=(c*ca+s*sa)*b.r,z=(s*ca-c*sa)*b.r;if(z>=0!==front)continue;const l=on(b.y);if(l<.02)continue;const px=X(x,z),py=Y(b.y,z),tw=calm?.8:.62+.38*sin(T*2.3+b.p),w=wave(px,py),o=l*(front?1:.35)*(tw+w*.9);put(px,py,TH*.074*(1+z*.5+min(.8,w*.35)),1.25,b.c[0],b.c[1],b.c[2],o,GLOW)}
  for(const b of balls){const s=sin(b.a),c=cos(b.a),x=(c*ca+s*sa)*b.r,z=(s*ca-c*sa)*b.r;if(z>=0!==front)continue;const l=on(b.y),d=b.s*TH*2*(1+z*.5)*(1+.16*b.w);b.x=X(x,z)+b.sw*TH*.05;b.sy=Y(b.y,z)+d*.3;b.z=z;const k=mix(.2,.72+min(.5,wave(b.x,b.sy)*.3)+b.w*.4,l);put(b.x,b.sy,d,Math.acos(clamp(k)),b.c[0],b.c[1],b.c[2],1,BALL);if(front&&l>.5)put(b.x-d*.16,b.sy-d*.2,d*(.9+b.w*1.4),0,1,.95,.85,.4+.5*b.w,GLINT)}};
 draw(false);lights(false);draw(true);lights(true);
 for(const s of sparks){const u=s.t/s.life,o=pow(1-u,1.3)*(s.life>.9?.75+.25*sin(s.t*40+s.x):1);put(s.x,s.y,s.size*(1-u*.4),0,s.c[0],s.c[1],s.c[2],o,GLOW);if(!flat&&s.drag>2){put(s.x-s.vx*.03,s.y-s.vy*.03,s.size*.8,0,s.c[0],s.c[1],s.c[2],o*.5,GLOW);put(s.x-s.vx*.06,s.y-s.vy*.06,s.size*.6,0,s.c[0],s.c[1],s.c[2],o*.25,GLOW)}}
 const calmDown=mix(1,.34,smooth(1.5,2.4,mood));for(const d of dots){const t=.6+.4*sin(T*5+d.p);put(d.x,d.y,d.s*1.5*mix(1,.8,smooth(1.5,2.4,mood)),0,d.c[0],d.c[1],d.c[2],calmDown*t,GLOW)}
 for(const f of flakes){const y=((f.y+(calm?0:T*.035*f.z))%1)*1.04*H-8,x=((f.x+(calm?0:T*.006*f.z)+sin(T*.6+f.p)*.012+1)%1)*W;put(x,y,mix(2.4,6.5,f.z*f.z),0,.93,.98,.97,mix(.35,.85,f.z),SNOW)}}

let last=0,lag=.016;
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000||.016,dt=min(.1,raw);last=t;if(raw<.3&&T>2){lag=mix(lag,raw,.03);if(lag>.03&&Q>.6){Q=Q>.9?.75:.6;lag=.016;sizeFx()}}step(dt);scene();if(!lost)painter()}

/* ---------- touch ---------- */
let drag=null;
stage.addEventListener('pointerdown',e=>{if(e.target.closest('#bar'))return;drag={x:e.clientX,y:e.clientY,l:e.clientX,far:0,jing:0}});
addEventListener('pointermove',e=>{if(!drag)return;const d=e.clientX-drag.l;drag.l=e.clientX;drag.far=max(drag.far,hypot(e.clientX-drag.x,e.clientY-drag.y));
 if(drag.far>9){yaw-=d/TH*2.6;spin=clamp(-d*.22,-5,5);if(phase==='lit'&&ac&&(drag.jing+=abs(d))>46){drag.jing=0;play('sleigh',0,ac.currentTime,.3,.2)}}});
addEventListener('pointerup',e=>{const d=drag;drag=null;if(!d||d.far>9||e.target.closest?.('#bar'))return;if(phase!=='lit')return;openSound();
 const r=stage.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 const b=balls.filter(b=>b.z>-.03).map(b=>[hypot(b.x-x,b.sy-y),b]).sort((p,q)=>p[0]-q[0])[0];
 if(hypot(x-starX,y-starY)<44){waves.push({x:starX,y:starY,t:0,p:2.2});if(ac)[65,69,72,77,81,84,89].forEach((m,i)=>play('harp',fits(m),ac.currentTime+i*.055,.34,i*.1-.3));play('bell',fits(77),ac?ac.currentTime+.38:0,.4);for(let i=0;i<60;i++){const a=random()*TAU,v=50+random()*240;spark(starX,starY,cos(a)*v,sin(a)*v,.7+random(),5+random()*8,PAL[i%4],130)}return}
 if(b&&b[0]<30)return ring(b[1]);
 if(y>by-H*.02){if(ac)play('sleigh',0,ac.currentTime,.4);for(let i=0;i<26;i++){const a=-random()*Math.PI;spark(x,y,cos(a)*(40+random()*110),sin(a)*(60+random()*160),.5+random()*.5,4+random()*6,IV,420,.6)}return}
 if(b&&b[0]<TH*.13&&abs(x-cx)<cone(clamp((by-y)/TH))*TH)return ring(b[1]);
 firework(x,y)});
addEventListener('pointercancel',()=>drag=null);
stage.addEventListener('click',e=>{if(!e.target.closest('#bar'))begin();if(ac&&ac.state!=='running')ac.resume()});
$('again').addEventListener('click',()=>{reset();begin()});
$('mute').addEventListener('click',()=>{muted=!muted;$('mute').setAttribute('aria-pressed',muted);if(ac)openSound.vol.gain.setTargetAtTime(muted?0:VOL,ac.currentTime,.04)});
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});

/* ---------- start ---------- */
addEventListener('hashchange',()=>{card=readCard();L=TXT[card.lang];reset();loadLetters()});
/* Fit again whenever the screen or the lettering changes: Safari's bars slide, phones turn, fonts arrive late. */
let wait;const refit=()=>{clearTimeout(wait);wait=setTimeout(()=>{place();if(phase==='lit'&&written&&dots.length)write(written)},60)};
new ResizeObserver(()=>{if(stage.clientWidth!==W||stage.clientHeight!==H)refit()}).observe(stage);
const lettering=new ResizeObserver(()=>{for(const el of[nameEl,yearEl])for(const s of el.children)if(s.offsetWidth>room+1)return refit();if(words.offsetTop+words.offsetHeight>by-TH&&!wide)refit()});for(const el of[words,nameEl,yearEl])lettering.observe(el);
document.fonts.addEventListener?.('loadingdone',refit);
const loadLetters=()=>Promise.all([document.fonts.load('900 60px Oleo',card.to+card.from+L.hello+YEAR),document.fonts.load('900 60px "Serif HK"',card.to+card.from+L.hello)]).then(refit,()=>{});
reset();loadLetters();addEventListener('load',()=>{loadLetters();refit()});requestAnimationFrame(frame);
/* for the tests */
window.card={state:()=>({phase,T,n,flat,W,H,TH,by,wide,sparks:sparks.length,balls:balls.filter(b=>b.z>0).map(b=>[round(b.x),round(b.sy)]),star:[starX,starY],sound:ac?ac.state:'none',time:ac?ac.currentTime:0})};
