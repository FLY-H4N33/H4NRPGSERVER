const $=q=>document.querySelector(q);
const hero=$('#home'), header=$('header'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
// Vertical travel in SVG units. Layers converge on the original composition.
const layers=Object.entries({night:44,peaks:134,island:209,castle:312,river:518,foreground:752,wood0:910,wood1:1210}).map(([id,speed])=>[$('#'+id),speed]);
const root=document.documentElement;
const quiet=()=>reduce.matches&&!root.classList.contains('full');
let timer;
function unlock(){
 root.classList.remove('playing');
 clearTimeout(timer);
}
function bypass(){
 unlock();
 document.body.classList.add('skip-intro');
}
$('nav a[href="#packs"]').addEventListener('click',bypass);
$('nav a[href="#home"]').addEventListener('click',bypass);

$('.pass').onclick=bypass;
addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.documentElement.classList.contains("locked"))bypass()});
const items=[...document.querySelectorAll('.pack-head,article,#download-info,.credit')];
function layout(t,h){
 const positions=items.map(el=>el.getBoundingClientRect().top-parseFloat(el.dataset.offset||0));
 items.forEach((el,i)=>{
  const ratio=quiet()||el.matches(':focus-within')?1:Math.min(1,Math.max(0,(innerHeight-positions[i])/(innerHeight*(i===4?.14:.36))));
  const k=(1-ratio)**2, y=k*(i===0?48:72);
  const x=(i===1?-1:i===2?1:0)*k*Math.min(innerWidth*.08,105);
  el.dataset.offset=y;
  el.style.translate=x+'px '+y+'px';
  el.style.opacity=1-k;
 });
 $('.intro').style.scale=1+t/h*.27;
}
const menuLinks=document.querySelectorAll('nav a');
let highlighted='',waiting=false;
function paint(){
  if(document.documentElement.classList.contains("locked")){waiting=false;return}
  const y=scrollY, h=hero.offsetHeight, t=quiet()?0:Math.max(0,Math.min(y,h));
  layout(t,h);
  header.classList.toggle('dark',y>30);
  const progress=Math.min(1,y/Math.max(1,$('#field').offsetTop-innerHeight*.6));
  const art=document.querySelector('.art');
  art.style.setProperty('--rise',quiet()?'0vh':(-progress*58)+'vh');
  const q=Math.min(1,Math.max(0,progress)),u=quiet()?0:(1-q)*(1-.58*q);
  // Near scenery sweeps past the viewer and settles into register at the foot of the page.
  for(const [layer,travel] of layers){
   const scale=1+(travel/752)*.115*Math.sin(q*Math.PI)*(quiet()?0:1);
   const dx=layer.id==='island'?105*u:0;
   const dy=travel*u*(travel>800?.85:1);
   layer.setAttribute('transform', 'translate('+(dx+510*(1-scale)).toFixed(2)+' '+(dy+450*(1-scale)).toFixed(2)+') scale('+scale.toFixed(4)+')');
  }
  art.style.setProperty('--landOpacity',Math.min(1,Math.max(0,(progress-.04)*4.4)));
  art.style.setProperty('--dim',Math.min(1,progress*3));
  
  $('.intro').style.translate='0 '+ t*.2 +'px';
  $('.intro').style.opacity=Math.max(0,1-t/h*1.9);
  $('.scroll').style.opacity=Math.max(0,1-t/130);
  
  const active=$('#atlas').getBoundingClientRect().top<innerHeight*.4?'#atlas':$('#field').getBoundingClientRect().top<innerHeight*.4?'#field':$('#packs').getBoundingClientRect().top<innerHeight*.4?'#packs':y>h*.94?'#access':'#home';
  if(active!==highlighted)menuLinks.forEach(a=>a.hash===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));highlighted=active;
  waiting=false;
}
function schedule(){if(!waiting){waiting=true;requestAnimationFrame(paint)}}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);addEventListener('focusin',schedule);reduce.addEventListener('change',schedule);paint();
const info=$('dialog[aria-labelledby=ready]');
document.querySelectorAll('[data-pack]').forEach(a=>{
  const name=a.dataset.pack,url=window.H4N_LINKS?.[name]?.trim();
  if(url && /^https?:\/\//i.test(url)){
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  }else{
    a.setAttribute('aria-haspopup','dialog');
    a.addEventListener('click',e=>{
      e.preventDefault();info.querySelector('p').textContent=name+' 팩은 아직 배포 준비 중입니다. 공개 후 이곳에서 받을 수 있어요.';info.showModal();
    });
  }
});
info.addEventListener('click',e=>{if(e.target===info)info.close()});

const sound=$('#sound'), song=$('#ascent'), statusBox=$('#audio-status');
song.volume=.45;
function soundState(){
 const on=!song.paused;
 sound.setAttribute('aria-pressed',String(on));
 sound.querySelector('span').textContent=on?'SOUND ON':'SOUND OFF';
}
song.addEventListener('play',soundState);
song.addEventListener('pause',soundState);
sound.onclick=async()=>{
 resumeAudio=false;
 if(!song.paused){song.pause();return}
 try{await song.play()}catch(e){
  if(e.name==='AbortError')return;
  soundState();statusBox.textContent='음악을 재생할 수 없습니다.';
  setTimeout(()=>statusBox.textContent='',3600);
 }
};
// Music is controlled by the listener, independently of canvas visibility.
let resumeAudio=false;
// Canvas callbacks retain their own timeline across tab changes.
const pendingFrames=new Set();
function unschedule(task){
 if(task.background)clearTimeout(task.id);
 else cancelAnimationFrame(task.id);
}
function scheduleScene(task){
 task.background=document.hidden;
 const step=()=>{
  if(!pendingFrames.delete(task))return;
  task.fn(performance.now());
 };
 task.id=task.background?setTimeout(step,80):requestAnimationFrame(step);
}
function sceneFrame(fn){
 const task={fn};pendingFrames.add(task);scheduleScene(task);return task;
}
function dropFrame(task){
 if(pendingFrames.delete(task))unschedule(task);
}
function updateSceneMode(){
 if(document.hidden)resumeAudio=resumeAudio||!song.paused;
 else{
  if(resumeAudio&&song.paused&&!song.error)song.play().catch(soundState);
  resumeAudio=false;
 }
 for(const task of pendingFrames){unschedule(task);scheduleScene(task)}
}
document.addEventListener('visibilitychange',updateSceneMode);
document.addEventListener('resume',updateSceneMode);
window.addEventListener('pageshow',updateSceneMode);
for(const btn of document.querySelectorAll('.get')){
 btn.addEventListener('pointermove',e=>{
  const rect=btn.getBoundingClientRect();
  btn.style.setProperty('--x',(e.clientX-rect.left)+'px');
  btn.style.setProperty('--y',(e.clientY-rect.top)+'px');
 });
}
// Celestial title sequence and continuous meteor field.
const field=$('.art canvas'), c=field.getContext('2d'),tau=2*Math.PI;
let w,h,stars,previous=-100,frame;
let start=null;
const sat=n=>Math.min(1,Math.max(0,n));
function resizeSky(){
 w=innerWidth;h=innerHeight;
 const d=Math.min(devicePixelRatio,1.4,Math.sqrt(2500000/(w*h)));
 field.width=w*d;field.height=h*d;c.setTransform(d,0,0,d,0,0);
 stars=Array.from({length:Math.min(810,Math.max(260,w*h/1580))},()=>[Math.random(),Math.random(),Math.random()**3,Math.random()*tau]);
}
function line(x,y,X,Y,color,width=1){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
}
function glow(x,y,r,a){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'white');g.addColorStop(.07,'#ffe6b3');g.addColorStop(.29,'#e2bb7744');g.addColorStop(1,'#e2bb7700');
 c.globalAlpha=sat(a);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
// The entire sequence is a function of elapsed time. No per-frame simulation state.
const smooth=(a,b,t)=>{let f=sat((t-a)/(b-a));return f*f*(3-2*f)};
const sin=Math.sin,cos=Math.cos;
let seed=9271;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const motes=Array.from({length:2250},()=>[rand(),rand(),rand(),rand()]);
function ring(r,color,width=1){
 c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function streak(x,y,r,angle,alpha){
 c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=sat(alpha);
 let g=c.createLinearGradient(-r,0,r,0);
 for(const [p,v] of [[0,'#c4822900'],[.38,'#e4993466'],[.5,'#fffae7'],[.62,'#e4993466'],[1,'#c4822900']])g.addColorStop(p,v);
 line(-r,0,r,0,g,1.3);c.scale(1,.045);glow(0,0,r,.48*alpha);c.restore()
}
// Staggered lines of type flatten from perspective into the page grid.
function typeStreams(t){
 if(t<7.45||t>=11.91)return;
 const rows=w<650?25:24, pitch=h/(rows+2);
 const text=['H4N   /   PROMINENCE II   ·   HASTURIAN ERA','더 넓은 세상으로    ✦    더 나은 세계로','PROMINENCE II   ✧   H4N RPG SERVER','HASTURIAN ERA    /    PROMINENCE II','H4N RPG SERVER    ·    더 넓은 세상으로'];
 c.save();c.translate(-w/2,-h/2);
 for(let i=0;i<rows;i++){
  const [a,b,z,k]=motes[i+100],dir=i%2?1:-1;
  const n=(i+.5)/rows,near=1-Math.abs(n-.46)*1.7;
  const age=t-7.46-a*1.09-Math.abs(n-.46)*.59;
  if(age<0)continue;
  const f=1-(1-sat(age/(1.13+z*.37)))**3;
  const settle=smooth(8.01,9.74,t);
  const exit=smooth(9.25+1.48*n+.21*k,10.37+1.42*n+.13*k,t);
  const size=Math.max(8,Math.min(24,pitch*(.38+.22*z)));
  const alpha=(.19+.48*k)*sat(age*3)*(1-exit)*(1-.93*smooth(8.96,9.68,t)*smooth(.23,.045,Math.abs(n-.43)));
  if(alpha<.004)continue;
  const y=(i+1.5)*pitch,slant=(n-.5)*.48*(1-settle);
  const drift=(age*84+230*(1-Math.exp(-age*2.6)))*(1.2+b);
  const lead=(w+130)*f-30;
  c.save();c.translate(w/2,y+sin(i*1.23+t*2)*pitch*.13*(1-settle));
  c.transform(1,slant,0,1,0,0);
  c.scale(dir*(1+.72*(1-f)),1);
  c.beginPath();c.rect(-w,-pitch*.52,lead+w*.5,pitch*1.04);c.clip();
  c.font=size+'px "Times New Roman",Batang,serif';
  c.textBaseline='middle';c.textAlign='center';
  const phrase=text[i%text.length],len=c.measureText(phrase).width+size*3;
  const offset=(drift+len*b+exit*90)%len;
  c.globalAlpha=alpha;c.fillStyle=i%7===0?'#fff7dc':'#dfb777';
  for(let x=-w*.5-len+offset;x<w*.5+len;x+=len){
   c.save();c.translate(x,0);c.scale(dir,1);c.fillText(phrase,0,0);c.restore();
  }
  c.globalAlpha=alpha*.44;line(lead-w*.5-w*.33,0,lead-w*.5,0,'#f6cb78',.7);
  glow(lead-w*.5,0,size*1.45,alpha);
  c.restore();
 }
 c.restore();
}
// Sweep the original headline's glyphs into place one line at a time.
const titlePieces=[...document.querySelectorAll('h1 span,.intro p')];
for(const [row,el] of titlePieces.entries()){
 const str=el.textContent;el.setAttribute('aria-label',str);el.textContent='';
 for(const [i,letter] of Array.from(str).entries()){
  const part=document.createElement('i');
  part.setAttribute('aria-hidden','true');part.textContent=letter===' '?'\u00a0':letter;
  part.style.setProperty('--delay',([15.34,16.31,17.21][row]+i*(row===2?.042:.071))+'s');
  part.style.setProperty('--from',(row===1?1:-1)*(i%2?1.8:3.3)+'em');
  el.append(part);
 }
}

// Six seconds between the orrery and typography. All distances use camera space.
function crossing(t,R,D){
 if(t<=7.38||t>=15.68)return;
 const u=t-7.38,enter=smooth(0,.97,u),flight=smooth(.15,3.6,u),spread=smooth(2.55,4.65,u),fold=smooth(4.84,6.05,u);
 const speed=1.35*u+1.15*u*u,exit=1-smooth(2.81,3.74,u);
 const roll=.48*sin(u*1.7)*(1-spread),fade=enter*exit;
 const fire=t-14.24;
 c.save();
 c.rotate(roll);
 if(fade>0){
  // Perspective arches and fine bronze tracery, stacked into the vanishing point.
  for(let j=10;j>=0;j--){
   const z=j+1-(speed%1),r=R*1.95/(.19+z);
   if(r>D*1.14)continue;
   const alpha=fade*(1-z/12)**2*smooth(.03,.65,z);
   c.save();c.translate(R*.22*sin(.54*z)*sin(u*1.7),R*.09*sin(z*.65)*cos(u*2));
   c.rotate(.27*z+u*.55);
   c.globalAlpha=.75*alpha;
   ring(r,'#f5c774',1.3);ring(r*.96,'#ffeab7',.6);
   c.beginPath();
   for(let i=0;i<24;i++){
    const a=i*tau/24,b=a+tau/24;
    c.moveTo(r*cos(a),r*sin(a));
    c.quadraticCurveTo(1.22*r*cos(a),1.22*r*sin(a),1.38*r*cos((a+b)/2),1.38*r*sin((a+b)/2));
    c.quadraticCurveTo(1.22*r*cos(b),1.22*r*sin(b),r*cos(b),r*sin(b));
    c.moveTo(.91*r*cos(a),.91*r*sin(a));c.lineTo(1.32*r*cos(a),1.32*r*sin(a));
   }
   c.strokeStyle='#d9a860';c.lineWidth=.85;c.stroke();
   for(let i=0;i<8;i++)glow(r*cos(i*tau/8),r*sin(i*tau/8),Math.min(34,r*.1),alpha);
   c.restore()
  }
  for(let i=0;i<(w<700?460:820);i++){
   const [a,b,z,q]=motes[i],depth=(z+100-speed*.137)%1+.02;
   const r=R*(.08+.56*b)/depth;if(r>D*.7)continue;
   const A=tau*a+.4*depth,tail=r/(1+(.03+.15*flight)/depth);
   c.globalAlpha=fade*(.1+.85*q)*(1-depth*.88);
   line(tail*cos(A),tail*sin(A),r*cos(A),r*sin(A),q>.63?'#fff3c7':'#bc873c',.45+1.4*b)
  }
  glow(0,0,R*.73,.95*fade)
 }
 c.restore();
 if(t<10.37)return;
 if(fire<0){
  // The camera rolls through the plane of a spinning disk of light.
  const birth=smooth(10.37,11.29,t),sweep=smooth(10.94,13.93,t),pinch=smooth(13.47,14.23,t);
  const radius=R*birth*(1.05+.36*sweep)*(1-pinch*.995);
  const angle=-.68+.96*sweep-.3*pinch;
  const tilt=.14+.66*(1-sweep)**2+.58*pinch;
  const phase=(t-10.4)*1.2+1.8*sweep+3*pinch;
  c.save();c.rotate(angle);
  for(let i=0;i<76;i++){
   const [a,b,z,k]=motes[i],r=.17+1.68*a*a;
   const base=b*tau+phase/(.42+r),len=.6+k*3;
   c.beginPath();
   for(let j=0;j<=54;j++){
    const A=base+j*len/54,v=r*(1-.29*j/54),p=3.8/(3.8-v*sin(A));
    const y=v*sin(A)*tilt+.05*sin(A*3+phase+r*6)*(1-sweep)+.028*cos(A+phase*2);
    c.lineTo(radius*v*cos(A)*p,radius*y*p);
   }
   c.globalAlpha=birth*(.13+.38*z)*(1-pinch);
   c.strokeStyle=i%4?'#edac53':'#fff6d4';c.lineWidth=.42+1.12*k;c.stroke()
  }
  for(let i=0;i<(w<600?1250:2200);i++){
   const [a,b,z,k]=motes[i],r=.12+1.71*a**1.6,A=b*tau+phase/(.42+r);
   const p=3.8/(3.8-r*sin(A)),x=radius*p*r*cos(A);
   const y=radius*p*(r*sin(A)*tilt+(z-.5)*(.065+.21*r)*(.2+k)+.028*cos(A+phase*2));
   c.globalAlpha=birth*(.22+k*.7);c.fillStyle=k>.64?'#fff3cc':'#d29239';
   const size=p*(.5+1.5*k);c.fillRect(x,y,size,size);
   if(i%113===0)glow(x,y,14*p,.58*birth)
  }
  for(let j=0;j<3;j++){
   const a=phase*1.55+j*tau/3;
   const x=radius*.74*cos(a),y=radius*.74*sin(a)*tilt;
   glow(x,y,R*.145,birth*.94);streak(x,y,R*.28,0,.62*birth)
  }
  glow(0,0,R*(.48+.22*pinch),birth*.92);
  streak(0,0,D*.57,0,birth*(.8+.2*pinch));
  streak(0,0,R*.73,Math.PI/2,birth*(.25+.72*pinch));
  c.restore()
 }else{
  const end=1-smooth(.35,1.43,fire),p=1-Math.exp(-3.5*fire);
  for(let i=0;i<980;i++){
   const [a,b,z,q]=motes[i],r=p*D*(.04+.69*b),A=tau*a,tail=r*(.97-.65*(1-p));
   c.globalAlpha=q*end*.8;
   line(tail*cos(A),tail*sin(A),r*cos(A),r*sin(A),z>.6?'#fff3cc':'#c18e47',.45+q)
  }
  c.globalAlpha=(1-p)*.83;ring(D*p*.67,'#fff6dc',2);
  glow(0,0,D*1.3,Math.exp(-fire*4));streak(0,0,w*.94,0,end)
 }
}

const accents=[.23,1.15,2.28,2.83,3.56,4.48,5.63,6.08,6.53,6.83,7.13,8.18,8.96,10.16,10.69,11.76,12.22,14.54,14.97,15.34,16.31,18.08];
function passage(t){
 const R=Math.min(w*.45,h*.48),D=Math.hypot(w,h);
 c.save();c.translate(w/2,h/2);c.globalCompositeOperation='lighter';
 const inrush=smooth(.18,3.65,t),cut=smooth(3.26,3.86,t);
 // Spiral infall with filaments following a logarithmic curve.
 if(t<3.86){
  const light=smooth(.14,1.5,t),K=1-cut;
  for(let i=0;i<1350;i++){
   const [a,b,z,q]=motes[i],r=R*(.07+1.7*a**1.45)*(1.3-.83*inrush)*K;
   const A=a*5.5+b*.36+(i%4)*tau/4+t*.54+inrush*2.8+q*.32;
   const X=r*cos(A),Y=r*sin(A)*(.35+.6*inrush)+(z-.5)*R*.15*K;
   c.globalAlpha=light*(.16+z*.63)*(1-a*.82);
   line(X,Y,X-r*sin(A)*(.014+q*.05),Y+r*cos(A)*(.014+q*.05)*(.35+.6*inrush),q>.86?'#fff7df':'#dcaa60',.45+z)
  }
  glow(0,0,R*(.17+light*.62),light);
  streak(0,0,R*(.35+inrush),0,light);streak(0,0,R*.28,Math.PI/2,light);
 }
 // The first orchestral accent opens a three-dimensional orrery.
 if(t>3.86&&t<8.5){
  const f=smooth(3.86,4.64,t),rush=smooth(6.48,8.38,t),alpha=1-smooth(7.53,8.38,t);
  let radius=R*(.06+.65*(1-(1-f)**3))*(1+3*rush**3);
  glow(0,0,radius*1.6,.25*alpha);
  for(let j=0;j<7;j++){
   c.save();c.rotate(j*.87+t*(j%2?.34:-.23)+rush*1.5);
   let tilt=.14+.86*Math.abs(sin(t*.83+j*.76)),r=radius*(.57+j*.085);
   c.scale(1,tilt);
   c.globalAlpha=.55*alpha;
   ring(r,'#dfb977',1.05);ring(r+4,'#9d7238',.6);
   c.globalAlpha=alpha*.8;
   for(let i=0;i<100;i++){
    const a=i*tau/100+t*(j%2?.65:-.65);
    const rr=r+(i%10?3:10);
    line(r*cos(a),r*sin(a),rr*cos(a),rr*sin(a),'#e4c089',i%10?.6:1.4);
   }
   const a=t*1.89+j*2.73;
   c.translate(r*cos(a),r*sin(a));c.scale(1,1/tilt);glow(0,0,22,alpha);
   c.restore()
  }
  for(let i=0;i<1300;i++){
   const [a,b,z,q]=motes[i],u=2*z-1,rad=Math.sqrt(1-u*u),A=a*tau+t*.64;
   const x=cos(A)*rad,y=sin(A)*rad,tilt=t*.48;
   const depth=y*sin(tilt)+u*cos(tilt),p=3/(3-depth),r=radius*(.42+.036*sin(8*A+5*u+t*3))*p;
   c.globalAlpha=alpha*p*(.18+.45*q);
   c.fillStyle=b>.8?'#fffdeb':'#d49b4a';
   c.fillRect(x*r,(y*cos(tilt)-u*sin(tilt))*r,p*1.3,p*1.3)
  }
  glow(0,0,R*.46,alpha*.87);
 }
 // Fly through the orbit plane. Perspective grows inversely with depth.
 if(t>6.35&&t<9.08){
  const v=smooth(6.35,7.95,t)*(1-smooth(7.89,9.08,t)),dist=(t-6.35)*.58;
  c.save();c.rotate(t*.19);c.translate(sin(t*2)*R*.08,0);
  for(let i=0;i<1080;i++){
   const [a,b,z,q]=motes[i],depth=(z-dist+4)%1+.02,r=R*(.028+.47*b)/depth;
   if(r>D*.66)continue;
   const A=tau*a,tail=r/(1+v*.06/depth);
   c.globalAlpha=v*(1-depth*.95)*(.38+.6*q);
   line(tail*cos(A),tail*sin(A),r*cos(A),r*sin(A),q>.68?'#fff8de':'#c09254',.4+1.4*q)
  }
  c.restore()
 }
 for(let i=0;i<accents.length;i++){
  const v=(t-accents[i])/.56;if(v<0||v>1)continue;
  const a=(1-v)**2,soft=t<3.6;
  if(soft){
   const x=R*cos(i*2.4)*.58,y=R*sin(i*2.4)*.37;
   glow(x,y,R*.14,a*.86);streak(x,y,R*.3,0,a*.8)
  }else{
   c.globalAlpha=a*.4;ring(R*(.14+1.24*v),'#ffe2ae',.9);
   glow(0,0,R*.61,a*.38)
  }
 }
 crossing(t,R,D);typeStreams(t-6.74);
 for(const hit of [3.86,7.42,10.97]){
  const dt=t-hit;
  if(dt<0||dt>.8)continue;
  const f=dt/.8;
  c.globalAlpha=(1-f)**3;
  ring(1+D*.7*(1-(1-f)**3),'#ffe9c7',1.4);
  glow(0,0,D*(.46+f),.94*(1-f)**3);
  streak(0,0,w*.69,0,1-f)
 }
 c.restore()
}
function meteor(t,period,delay,seed){
 const age=t-delay;if(age<0)return;
 const n=Math.floor(age/period),v=(age%period)/1.48;if(v>=1)return;
 const mix=Math.sin(n*42.37+seed)*453.43, rand=mix-Math.floor(mix);
 const dist=Math.min(w*.62,h*.91),x=w*(.36+.69*rand)-v*dist,y=h*(.06+.35*((rand*7)%1))+v*dist*.59;
 const l=Math.min(dist*.39,216)*sat(v*6),a=Math.sin(v*Math.PI);
 const tail=c.createLinearGradient(x,y,x+l,y-l*.59);
 tail.addColorStop(0,'#fff9e9');tail.addColorStop(.23,'#f9e7c080');tail.addColorStop(1,'#ffedca00');
 c.globalAlpha=a*.88;line(x,y,x+l,y-l*.59,tail,1.35);
 c.globalAlpha=a*.13;line(x,y,x+l,y-l*.59,tail,4);
 glow(x,y,10,a);
}
let introEpoch=0;
let synced=false,sceneTime=0,lastStamp=0,lastSound=0,changedAt=0,tracks=[];
function scoreTime(now){
 const audio=song.currentTime;
 if(audio!==lastSound){lastSound=audio;changedAt=now}
 const elapsed=Math.max(0,(now-lastStamp)/1000);lastStamp=now;
 if(synced&&(now-changedAt>1500||song.error||song.paused&&sceneTime>.05))synced=false;
 if(!synced&&!song.paused&&audio>0&&Math.abs(audio-sceneTime)<.22)synced=true;
 const wall=(Date.now()-introEpoch)/1000;
 if(wall>sceneTime+elapsed+1.6&&wall>audio+1.6){
  synced=false;sceneTime=wall;
 }else sceneTime=Math.max(sceneTime,synced?audio:sceneTime+elapsed);
 for(const effect of tracks)if(Math.abs(effect.currentTime-sceneTime*1000)>55)effect.currentTime=sceneTime*1000;
 if(sceneTime>=18.65){start=now-sceneTime*1000;unlock()}
 return sceneTime
}
function animate(now){
 if(quiet()||start===null)return;
 frame=sceneFrame(animate);
 const t=root.classList.contains('playing')?scoreTime(now):(now-start)/1000, intro=t<18.65&&!document.body.classList.contains('skip-intro');
 if(now-previous<(intro?15:(innerWidth<740?40:32)))return;
 previous=now;c.clearRect(0,0,w,h);
 const fade=intro?sat((t-.44)*.9):1;
 for(const [a,b,z,k] of stars){
  const x=(a*w+t*(1+z*6)+Math.sin(k+t*.3)*3+w)%w;
  const y=((b*h+scrollY*(-.035-z*.52)+t*(2+z*14))%h+h)%h;
  c.globalAlpha=fade*(.35+.24*Math.sin(t*(.6+z)+k))*(.52+z*.98);
  c.fillStyle=k<.7?'#efd497':'white';
  const size=.62+z*1.56;c.fillRect(x,y,size,size);
  if(z>.978){line(x-3,y+1,x+5,y+1,'#ffffff75');line(x+1,y-4,x+1,y+6,'#ffffff75')}
 }
 if(intro)passage(t);
 else{meteor(t,4.9,4.12,2);meteor(t,6.2,6.48,13);meteor(t,9.7,4.55,5)}
 c.globalAlpha=1;
}
resizeSky();addEventListener('resize',resizeSky);
reduce.addEventListener('change',()=>{dropFrame(frame);resizeSky();animate(performance.now())});
if('scrollRestoration' in history) history.scrollRestoration='manual';
function runIntro(replay){
 dropFrame(frame);
 clearTimeout(timer);
 root.classList.add('full');
 root.classList.add('reset','playing');
 document.body.classList.remove('skip-intro');
 $('#gate').hidden=true;
 root.classList.remove('locked');
 window.scrollTo({top:0,behavior:'instant'});
 $('main').focus({preventScroll:true});
 resizeSky();paint();
 void hero.offsetWidth;
 root.classList.remove('reset');
 song.currentTime=0;
 if(!replay&&song.paused)sound.onclick();
 introEpoch=Date.now();start=lastStamp=changedAt=performance.now();
 sceneTime=lastSound=0;synced=!song.paused;previous=-100;
 tracks=document.getAnimations?document.getAnimations().filter(e=>['compose','arrival','structure','frameIn','leave','cue'].includes(e.animationName)):[];
 animate(start);
 timer=setTimeout(unlock,23000);
}
$('#enter').addEventListener('click',()=>runIntro(false),{once:true});
for(const el of [$('#replay'),$('.brand')])el.onclick=e=>{e.preventDefault();runIntro(true)};

(()=>{
const early=Date.parse('2026-12-22T22:30:00+09:00'),launch=Date.parse('2026-12-26T00:00:00+09:00');
const countBadge=$('#early strong');
if(countBadge)countBadge.textContent=countBadge.textContent.replace(/\d+(?=\uBA85)/,'10');
const deadlines=[early,launch],clocks=[$('#early'),$('#public')];
const animated=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const rosette=Array.from({length:120},(_,i)=>'<path transform="rotate('+i*3+' 150 150)" d="M150 14v'+(i%10===0?14:i%2?3:7)+'"/>').join('');
for(const el of clocks){
 el.querySelector('.dial').innerHTML='<svg viewBox="0 0 300 300" aria-hidden="true" fill="none" stroke="#d6b16d"><g class="glyphs" opacity=".67">'+rosette+'<circle cx="150" cy="150" r="138" opacity=".45"/><circle cx="150" cy="150" r="116" opacity=".45"/></g><circle class="seconds" cx="150" cy="150" r="123" stroke-width="2" pathLength="60" stroke-dasharray="60" transform="rotate(-90 150 150)"/><g class="sweep"><path d="M18 150A132 132 0 0 1 150 18" opacity=".6"/><path d="M150 6l3 9 8 3-8 3-3 9-3-9-8-3 8-3Z" fill="#ffe8ad"/><circle cx="150" cy="282" r="3" fill="#f3ce8a"/></g></svg><div class="digits" role="timer" aria-live="off"></div>';
}
const watch=new IntersectionObserver(events=>events.forEach(({target,isIntersecting})=>{
 target.classList.toggle('inView',isIntersecting);
 if(isIntersecting&&animated){
  target.animate([{opacity:0,transform:'translateY(35px)'},{opacity:1,transform:'none'}],{duration:820,easing:'ease-out'});
  target.querySelector('svg').animate([{transform:'rotate(-135deg) scale(.48)',opacity:0},{transform:'rotate(0) scale(1)',opacity:1}],{duration:1400,easing:'cubic-bezier(.15,.7,.18,1)'});
 }
}));
clocks.forEach(el=>watch.observe(el));
function countdown(el,sec,label){
 if(el.dataset.value===String(sec))return;
 el.dataset.value=sec;
 const digits=el.querySelector('.digits');
 el.querySelector('.seconds').style.strokeDashoffset=sec?60-(sec%60||60):0;
 el.classList.toggle('live',!sec);
 if(!sec){
  digits.dataset.caption=label;
  digits.textContent='OPEN';
  if(animated)digits.animate([{opacity:0,transform:'scale(1.55)',filter:'blur(10px)'},{opacity:1,transform:'scale(1)',filter:'none'}],1100);
  return;
 }
 if(!digits.querySelector('b')){
  digits.innerHTML='<b></b><small>시간</small><b></b><small>분</small><b></b><small>초</small>';
  digits.dataset.caption='공개까지';
 }
 const values=[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60];
 digits.querySelectorAll('b').forEach((cell,i)=>{
  const v=String(values[i]).padStart(2,'0');
  if(cell.dataset.n===v)return;
  cell.dataset.n=v;
  const prev=cell.querySelector('em'),next=document.createElement('em');
  next.textContent=v;cell.replaceChildren(next);
  if(!prev||!animated||!el.classList.contains('inView'))return;
  prev.className='past';prev.setAttribute('aria-hidden','true');cell.append(prev);
  prev.animate([{transform:'none',opacity:1},{transform:'translateY(-45%) rotateX(85deg)',opacity:0}],{duration:310,fill:'forwards'}).onfinish=()=>prev.remove();
  next.animate([{transform:'translateY(45%) rotateX(-85deg)',opacity:0,color:'#e2bb77'},{transform:'none',opacity:1,color:'#fff'}],{duration:480,easing:'cubic-bezier(.18,.8,.18,1)'});
 });
}
const host=$('#host'),join=$('#join'),box=$('#codeBox'),code=$('#code'),note=$('#notice'),reason=$('#reason');
const address=(window.H4N_LINKS?.SERVER||'').trim();
let authenticated=false,stage=-1;
let celebrating=false;
const shown=new Set();
const addressPanel=$('.address');
function autoPlay(){
 if(celebrating||stage<1||shown.has(stage)||document.hidden||box.open)return;
 const cl=document.documentElement.classList;
 if(cl.contains('locked')||cl.contains('playing')||document.querySelector('dialog[open]'))return;
 const rect=addressPanel.getBoundingClientRect();
 const top=Math.max(0,document.querySelector('header')?.getBoundingClientRect().bottom||0);
 if(Math.min(innerHeight,rect.bottom)-Math.max(top,rect.top)<Math.min(26,rect.height*.15))return;
 celebrate(stage);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestAnimationFrame(autoPlay)});
document.addEventListener('resume',()=>requestAnimationFrame(autoPlay));
window.addEventListener('pageshow',()=>requestAnimationFrame(autoPlay));
const addressObserver=new IntersectionObserver(autoPlay,{threshold:[0,.15,.3,.6,1]});
addressObserver.observe(addressPanel);
window.addEventListener('scroll',autoPlay,{passive:true});
document.addEventListener('close',()=>requestAnimationFrame(autoPlay),true);

function celebrate(which,elapsedMs=0){
 shown.add(which);
 celebrating=true;
 join.disabled=true;host.value='';host.placeholder='공개 중…';note.textContent='';
 const screen=document.createElement('dialog');
 screen.id='nova';screen.setAttribute('aria-label','서버 공개 연출');
 screen.innerHTML='<canvas aria-hidden="true"></canvas><div class="oath"><span>'+(which===1?'EARLY ACCESS':'OFFICIAL LAUNCH')+'</span><strong>지금 함께하세요</strong></div><button type="button">건너뛰기　»</button>';
 document.body.append(screen);screen.showModal();
 const cv=screen.querySelector('canvas'),ctx=cv.getContext('2d'),title=screen.querySelector('.oath');
 const startAt=performance.now()-elapsedMs,tau=2*Math.PI,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
 let frame,last=-100,w,h,R,d;
 const sparks=Array.from({length:innerWidth<700?460:980},()=>[Math.random()*tau,Math.random(),Math.random(),Math.random()]);
 const limit=animated?12600:2800;
 const stop=setTimeout(end,Math.max(0,limit-elapsedMs));
 const finishAt=Date.now()+limit-elapsedMs;
 function checkFinish(){if(!document.hidden&&Date.now()>=finishAt)end()}
 document.addEventListener('visibilitychange',checkFinish);
 document.addEventListener('resume',checkFinish);
 function end(){
  if(!celebrating)return;
  document.removeEventListener('visibilitychange',checkFinish);
  document.removeEventListener('resume',checkFinish);
  clearTimeout(stop);dropFrame(frame);screen.close();screen.remove();
  celebrating=false;stage=-1;render();
  const label=$('#invitation');label.hidden=false;
  label.parentElement.scrollIntoView({behavior:'instant',block:'center'});
  join.focus({preventScroll:true});
 }
 screen.querySelector('button').onclick=end;
 screen.oncancel=e=>{e.preventDefault();end()};
 screen.onkeydown=e=>e.stopPropagation();
 function shine(x,y,r,a,ratio=1){
  if(a<=0||r<=0)return;
  ctx.save();ctx.translate(x,y);ctx.scale(r,r*ratio);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'#fffef0');g.addColorStop(.07,'#ffe2a8');g.addColorStop(.32,'#e6a44455');g.addColorStop(1,'#bf803300');
  ctx.globalAlpha=clamp(a);ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 function ring(r,angle,tilt,spin,n,alpha){
  if(alpha<=0||r<2)return;
  ctx.save();ctx.rotate(angle);ctx.scale(1,tilt);ctx.rotate(spin);
  ctx.strokeStyle='#f4d596';ctx.lineWidth=1;ctx.globalAlpha=clamp(alpha);
  for(const k of [1,.97,.845]){
   ctx.beginPath();ctx.arc(0,0,r*k,0,tau);ctx.stroke()
  }
  ctx.beginPath();
  for(let i=0;i<n;i++){
   const a=tau*i/n,c=Math.cos(a)*r,s=Math.sin(a)*r,p=i%6?.93:.85;
   ctx.moveTo(c*.97,s*.97);ctx.lineTo(c*p,s*p);
   if(i%12===0){ctx.lineTo(r*.85*Math.cos(a+tau/3),r*.85*Math.sin(a+tau/3))}
  }
  ctx.stroke();
  ctx.fillStyle='#fff4d7';ctx.font=Math.max(10,r*.08)+'px Georgia';ctx.textAlign='center';
  for(let j=0;j<12;j++){
   ctx.rotate(tau/12);ctx.fillText('✦◇✧✴'[j%4],0,-r*.76);
   if(j%3===0)shine(0,-r,r*.09,alpha)
  }
  ctx.restore()
 }
 function draw(now){
  const t=Math.max(now-startAt,limit+Date.now()-finishAt)/1000;
  if(t>=limit/1000){end();return}
  frame=sceneFrame(draw);
  if(now-last<15)return;last=now;
  if(cv.clientWidth!==w||cv.clientHeight!==h){
   w=cv.clientWidth;h=cv.clientHeight;R=Math.min(w,h)*.42;
   d=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2600000/Math.max(1,w*h)));
   cv.width=Math.round(w*d);cv.height=Math.round(h*d)
  }
  const reveal=animated?ease((t-9.85)/.72):ease(t/.4),fade=animated?ease((t-12)/.6):ease((t-2.35)/.45);
  screen.style.opacity=clamp(t*5)*(1-fade);
  title.style.opacity=reveal;title.style.transform='scale('+(1+(animated?.18:0)*(1-reveal))+')';
  title.style.filter='blur('+(1-reveal)*13+'px)';
  ctx.setTransform(d,0,0,d,w*d/2,h*d/2);ctx.clearRect(-w/2,-h/2,w,h);ctx.globalCompositeOperation='lighter';
  if(!animated){shine(0,0,R*2,.16);return}
  const warp=ease((t-3.4)/2.5)*(1-ease((t-6.7)/1.2)),collapse=ease((t-7.5)/1.55),burst=Math.max(0,t-9.05);
  const core=ease(t/1.2),flight=t*.043+Math.pow(Math.max(0,Math.min(4.3,t-3.45)),2)*.22;
  shine(0,0,R*2.2,.11+.19*warp);
  ctx.strokeStyle='#ffdda0';
  for(const [a,b,c,k] of sparks){
   const z=.055+((c+100-flight*(.64+.36*k))%1);
   const angle=a+t*.09+warp*(1-z)*.4;
   const r=R*(.025+b*.72)/z*(1-.99*collapse),x=Math.cos(angle),y=Math.sin(angle);
   if(burst===0){
    const tail=r*(1+warp*(.24+k*.65)+collapse*.6);
    ctx.globalAlpha=clamp((1-z)*(.28+.7*k)*core);
    ctx.lineWidth=.4+k*1.35;ctx.beginPath();ctx.moveTo(x*r,y*r);ctx.lineTo(x*(tail+1.6),y*(tail+1.6));ctx.stroke()
   }else{
    const travel=R*(.4+b*3.9)*(1-Math.exp(-burst*(.8+k*1.5)));
    const fall=R*.09*burst*burst*c;
    ctx.globalAlpha=clamp((1-burst/4.5)*(.55+.45*Math.sin(10*t+k*42))*(1-.65*reveal));
    ctx.fillStyle=k>.7?'#fff8df':'#e9ac50';const size=(.65+2*k)*(1+2*Math.exp(-burst*4));
    ctx.fillRect(x*travel,y*travel+fall,size,size*(1+c));
   }
  }
  for(let i=0;i<5;i++){
   const p=ease((t-i*.3)/1.55),spin=(i%2?1:-1)*(t*.33+flight+i);
   ring(R*(.46+i*.142)*p*(1+warp*1.8)*(1-collapse),i*.65+t*.27,1-.84*Math.sin(t*1.3+i*.7)**2,spin,96,p*(.64-.32*warp))
  }
  if(warp>0)for(let i=0;i<9;i++){
   const z=(i/9+flight*.5)%1;
   ring(R*(.07+3.8*z**3),t*.24,.96,z*.78,48,warp*Math.sin(Math.PI*z)*.48)
  }
  const energy=burst?Math.exp(-burst*3.1):core*(.48+.46*collapse);
  shine(0,0,R*(.33+warp*.6+collapse*.58),energy);
  shine(0,0,w*.77,energy,.012);shine(0,0,R*1.1,energy*.72,.025);
  if(burst>0){
   shine(0,0,Math.max(w,h)*1.35,Math.exp(-burst*3.3));
   for(let i=0;i<3;i++)ring(R*(burst*2.3-i*.32),i*.6,1,burst*.25,96,.68*Math.exp(-burst*1.9));
   shine(0,R*.32,R*1.5,.23*reveal,.032);
  }
 }
 frame=sceneFrame(draw);
}
function render(){
 if(celebrating)return;
 const now=Date.now();
 clocks.forEach((el,i)=>countdown(el,Math.max(0,Math.ceil((deadlines[i]-now)/1000)),i?'정식 공개':'얼리 액세스'));
 const next=now<early?0:now<launch?1:2;
 if(stage===next)return;
 const onTime=stage>=0&&next>stage&&next>0&&!document.documentElement.classList.contains('locked');
 $('#invitation').hidden=true;
 if(onTime&&!shown.has(next)){
  if(box.open)box.close();
  if(document.documentElement.classList.contains('playing'))bypass();
  authenticated=false;
  const age=now-deadlines[next-1];
  if(age<(animated?12600:2800)){
   stage=0;celebrate(next,age);return;
  }
  shown.add(next);$('#invitation').hidden=false;
 }
 stage=next;
 if(box.open)box.close();
 if(!stage)authenticated=false;
 host.value='';join.disabled=stage===0;join.textContent='접속하기';
 host.placeholder=['얼리 액세스 시작 후 공개됩니다','코드 인증 후 주소가 표시됩니다','서버 주소 등록 대기 중'][stage];
 note.textContent=['12월 23일 22시 30분 부터 접속할 수 있습니다.','얼리 액세스 참여자 10명만 접속할 수 있습니다.','정식 공개되었습니다.'][stage];
 if(stage===2||authenticated)reveal();
 autoPlay();
}
function reveal(){
 if(!address){
  host.placeholder='서버 주소 등록 대기 중';
  note.textContent=(stage===1?'코드 확인 완료. ':'')+'서버 주소가 등록되면 이곳에 표시됩니다.';
  return;
 }
 host.value=address; join.textContent='주소 복사';
 note.textContent='Minecraft Java Edition에서 멀티플레이 → 직접 연결에 주소를 붙여넣으세요.';
}
async function copyHost(){
 if(!host.value)return;
 try{await navigator.clipboard.writeText(host.value);note.textContent='복사 완료! 멀티플레이 → 직접 연결에 붙여넣고 서버에 참여하세요.'}
 catch{host.focus();host.select();note.textContent='선택된 주소를 복사한 뒤 멀티플레이 → 직접 연결에 붙여넣으세요.'}
}
join.onclick=()=>{
 render();
 if(!stage)return;
 if(stage===1&&!authenticated){
  code.value='';reason.textContent='';box.showModal();code.focus();return;
 }
 reveal();copyHost();
};
$('#cancelCode').onclick=()=>box.close();
const allowed=[
 "D5eG9FcbcyboNPIGQ5hDTH7SgRU2V0pqdFh63nAqwco=", 
 "JC0Ebz905vMalMV8SZBQLN3x7xu3TH1OjvPycsn7SK4=", 
 "hdVxpukAaC1lL/A2H1sJB4tGiXquH6QFlj5hwKl9D+0=", 
 "PANiS//pLRdv5T6xID8ST6tO+0R74wFzpbIk+58Rh0c=", 
 "PjMjEV3Xi5+oHH7JYFvROlK4DArYamz5WVxPcCnk6Tw=",
 "ZmfoJYOvjP6+8PQAabLIn8c4/XxWo2KuHGw1ya6WDWw="
, "XaB/PC/h73sTJNHEZHynXl9XQBc1n+Pl3yjLUbOSmCM="
, "RpJ53LyPto9pm/GvMh0/2nrRU9PZYlQ5R7Yd9yv6NRc="
, "WWsetezACCI1rYRgZ+FPNiRTComP6nKH31KM+Jv1kGU="
];
const encode=s=>new TextEncoder().encode(s);
async function verify(s){
 const key=await crypto.subtle.importKey('raw',encode(s),'PBKDF2',false,['deriveBits']);
 const result=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encode('e1f8c0d8aba66c5e8fe0aa50891b56ef'),iterations:600000},key,256);
 return allowed.includes(btoa(String.fromCharCode(...new Uint8Array(result))));
}
$('#codeForm').onsubmit=async e=>{
 e.preventDefault();render();
 if(stage!==1)return;
 const button=$('#checkCode');
 button.disabled=true;reason.textContent='코드 확인 중…';
 try{
  const ok=await verify(code.value.trim());render();
  if(!box.open||stage!==1)return;
  if(!ok){reason.textContent='코드가 일치하지 않습니다. 대소문자를 확인해 주세요.';code.select();return}
  authenticated=true;box.close();reveal();await copyHost();
 }catch{reason.textContent='코드 확인에는 HTTPS 또는 로컬 파일을 지원하는 브라우저가 필요합니다.'}
 finally{button.disabled=false}
};
box.onclose=()=>{code.value=''};
let clockTimer;
function tick(){
 clearTimeout(clockTimer);
 const now=Date.now();
 render();
 if(now<launch)clockTimer=setTimeout(tick,1010-Date.now()%1000);
}
for(const event of ['visibilitychange','resume'])document.addEventListener(event,tick);
window.addEventListener('pageshow',tick);
window.addEventListener('focus',tick);
tick();
})();
;(()=>{
const data=[
['첫걸음','FTB Quests','퀘스트북은 어디에 있을까?','E로 인벤토리를 열고 왼쪽 위 책 아이콘을 누르세요. 퀘스트를 선택하면 왼쪽에는 목표가, 오른쪽에는 보상이 나와요.','E','M4 9Q15 6 24 13Q33 6 44 9V39Q33 36 24 42Q14 36 4 39ZM24 13V42M9 16L19 19M9 22L19 25M29 19L39 16M29 25L39 22','책 퀘스트 시작'],
['제작','EMI','이 재료, 어디에 쓰지?','인벤토리에서 아이템을 가리키고 R을 누르면 만드는 법이, U를 누르면 해당 재료를 쓰는 조합법이 열려요.','R U','M4 4H32V32H4ZM13 4V32M22 4V23M4 13H32M4 22H23M38 35L45 43M39 30A9 9 0 1 1 21 30A9 9 0 1 1 39 30','조합 레시피 사용처 이엠아이'],
['탐험','Xaero’s Maps','집에 돌아올 길을 남겨요','거점에서 U로 웨이포인트를 만들고 이름을 붙이세요. I로 저장 목록을, M으로 전체 지도를 열 수 있어요.','U I M','M24 2L29 19L46 24L29 29L24 46L19 29L2 24L19 19ZM24 2V46M2 24H46M16 7A19 19 0 0 0 7 16M32 41A19 19 0 0 0 41 32','미니맵 지도 위치 좌표 귀환'],
['성장','Prominence II','레벨이 두 종류예요','단축바의 초록색 경험치와 전투로 올리는 플레이어 레벨은 따로 계산돼요. 보스 도전 전에는 인벤토리 왼쪽 위 레벨을 확인하세요.','E','M24 3L40 23L24 45L8 23ZM24 3V45M8 23H40M3 18L12 6M45 30L36 42','경험치 보스 성장'],
['전투','Shield Overhaul','방패로 적을 밀어붙이세요','방패로 막는 중에 공격하면 방패 치기가 나가요. 퀘스트북에 따르면 일반 적은 1초간 기절하지만 보스에게는 기절이 적용되지 않아요.','','M24 3Q31 9 42 10Q42 35 24 45Q6 35 6 10Q17 9 24 3ZM24 10V37M14 19H34','방어 기절 스턴 실드'],
['제작','Create','기계가 움직이는 모습을 보세요','인벤토리에서 고찰 안내가 있는 Create 부품 위에 커서를 놓고 W를 길게 누르세요. 조립 순서와 작동 방식을 장면으로 볼 수 있어요.','W','M18 4H30L31 10L37 13L43 12L46 23L41 26L39 32L40 37L30 44L25 40H20L14 44L5 36L8 30L7 24L2 20L7 10L14 11L18 4ZM32 24A8 8 0 1 0 16 24A8 8 0 1 0 32 24','크리에이트 고찰 ponder 자동화'],
['탐험','Traveler’s Backpack','배낭부터 등에 메세요','배낭 화면 오른쪽 위의 장착 버튼으로 등에 멘 다음 B를 눌러 보세요. 장착한 배낭은 매번 손에 들지 않아도 열 수 있어요.','B','M18 9V4H30V9M8 19Q8 9 18 9H30Q40 9 40 19V41H8ZM8 21H40M15 18V25M33 18V25M15 41V30H33V41','가방 백팩 인벤토리'],
['성장','Puffish Skills','재능 포인트를 잘못 썼다면?','N으로 재능 트리를 열어 보세요. 퀘스트북 기준 2레벨마다 1포인트를 받아요. 지식의 두루마리를 사용하면 포인트를 돌려받고 두루마리는 사라져요.','N','M24 36V23L10 15M24 23L38 15M24 23V11M24 36L29 41L24 46L19 41ZM24 2L29 7L24 12L19 7ZM10 6L15 11L10 16L5 11ZM38 6L43 11L38 16L33 11Z','특성 스킬 초기화 환불'],
['전투','Spell Engine','주문 네 개를 다 열려면?','한글 퀘스트북은 주문 부여대 주변에 책장 18개를 설치하라고 안내해요. 티어 I 주문서는 티어 II 조합에도 쓰이니 남겨 두세요.','','M24 2Q26 20 44 24Q26 26 24 46Q22 26 4 24Q22 20 24 2ZM39 3V15M33 9H45M9 34V44M4 39H14','마법사 주문서 마법 책장 스펠'],
['첫걸음','EMI','자주 찾는 조합법을 고정하세요','인벤토리에서 Ctrl + F로 검색창을 선택하세요. 검색한 아이템 위에서 A를 누르면 왼쪽 즐겨찾기 목록에 추가할 수 있어요.','Ctrl + F A','M11 5H37V44L24 33L11 44ZM24 9L27 16L34 17L29 22L30 29L24 25L18 29L19 22L14 17L21 16Z','검색 즐겨찾기 조합법 북마크'],
['제작','Applied Energistics 2','케이블 부품만 떼어내려면?','AE2의 석영 렌치는 기계를 돌리거나 케이블에서 부품을 분리할 때 유용해요. EMI에서 렌치를 검색하고 서투스 석영과 네더 석영 조합법을 비교해 보세요.','R','M28 5Q19 8 22 21L5 38L10 44L28 26Q41 29 44 17L35 20L28 13L32 4ZM10 38L12 36','AE2 에이이 저장소'],
['탐험','Create','첫 기차를 만들기 전에','기차 케이스, 기차 정거장, 그리고 선로를 준비하세요. 정거장 아이템 위에서 W를 길게 누르면 기차 조립 과정을 미리 볼 수 있어요.','W','M10 32V12Q10 5 24 5Q38 5 38 12V32ZM10 22H38M24 10V22M10 12H38M16 27H18M30 27H32M16 32L6 44M32 32L42 44M11 39H37','철도 크리에이트 기차'],
['성장','Hasturian Era','레벨이 더 오르지 않나요?','캠페인 진행도에 따라 레벨 상한이 달라져요. 퀘스트북에서 다음 해금 조건을 확인하세요. 하스투리안 시대 캠페인은 공허의 침공 전 장을 마치면 열려요.','','M10 21H38V43H10ZM15 21V13A9 9 0 0 1 33 13M24 28V36M21 28H27','상한 스토리 확장팩 보스'],
['전투','Better Combat','무기마다 공격 박자가 달라요','공격 버튼을 길게 누르면 연속 공격이 이어져요. 새 무기를 얻었다면 주변이 안전할 때 콤보와 마지막 공격이 끝나는 시점을 확인하세요.','','M8 3L16 6L37 30L30 36L7 13ZM24 40L41 25M33 34L43 44M8 43L19 32M6 26L22 41M29 14L38 5L44 4L43 11L34 20','근접 공격 검 콤보'],
['첫걸음','H4N RPG','팩을 바꿔도 접속 주소는 같아요','LITE와 STANDARD는 같은 H4N 서버에 접속해요. 주소를 복사한 뒤 Java Edition의 멀티플레이에서 직접 연결을 선택하고 붙여넣으세요.','','M5 7H43V34H5ZM24 34V42M13 42H35M16 20H32M26 14L32 20L26 26','라이트 스탠다드 서버 접속 방법']
];
const box=$('#tips'),search=$('#lookup'),tabs=$('.tabs'),prev=$('#older'),next=$('#newer'),info=$('#pageInfo');
let page=0,cat='전체';
const per=()=>innerWidth<=740?1:innerWidth<1060?2:3;
let count=per();
function draw(){
 const q=search.value.trim().toLowerCase().split(/\s+/);
 const found=data.filter(row=>(cat==='전체'||row[0]===cat)&&q.every(s=>/^[a-z]$/.test(s)?row[4].toLowerCase().split(' ').includes(s):[...row.slice(0,5),row[6]].join(' ').toLowerCase().includes(s)));
 const total=Math.ceil(found.length/count);
 page=Math.min(page,Math.max(0,total-1));
 box.replaceChildren();
 for(const row of found.slice(page*count,(page+1)*count)){
  const [kind,mod,title,copy,keys,path]=row,card=document.createElement('section');
  card.className='leaf';
  card.innerHTML='<div class="tipmeta">'+kind+'<span>✦</span>'+mod+'</div><svg viewBox="0 0 48 48" aria-hidden="true"><path d="'+path+'"/></svg><h3>'+title+'</h3><p>'+copy+'</p><div class="keyline">'+(keys?keys.replace('Ctrl + F','Ctrl+F').split(' ').map(k=>'<kbd>'+k+'</kbd>').join(''):'')+'</div>';
  box.append(card);
 }
 if(!total){
  const clear=document.createElement('button');clear.textContent='검색 결과가 없어요. 전체 카드 보기';
  clear.onclick=()=>{search.value='';tabs.firstElementChild.click()};box.append(clear);
 }
 info.textContent=total?(page+1)+' / '+total+'　·　'+found.length+'개':'0개';
 prev.disabled=next.disabled=total<=1;
 prev.onclick=()=>{page=(page-1+total)%total;draw()};
 next.onclick=()=>{page=(page+1)%total;draw()};
}
for(const label of ['전체','첫걸음','성장','전투','탐험','제작']){
 const btn=document.createElement('button');btn.textContent=label;btn.setAttribute('aria-pressed',label===cat);
 btn.onclick=()=>{cat=label;page=0;for(const el of tabs.children)el.setAttribute('aria-pressed',el===btn);draw()};
 tabs.append(btn);
}
search.oninput=()=>{page=0;draw()};
window.addEventListener('resize',()=>{if(count!==per()){count=per();page=0;draw()}});
let start;
box.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
box.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.clientX;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY)*1.5)(dx<0?next:prev).click();start=null},{passive:true});
draw();
})();

;(()=>{
const rows=[[["밤의 리치", "Night Lich", "오버월드", "10", "눈 덮인 타이가·평원·비탈, 역고드름, 얼어붙은 봉우리·바다, 눈 덮인 해변", "리치의 탑", "영혼의 별로 탑을 추적하세요. 탑의 받침대에 놓을 별 4개를 남겨 두세요.", "BOMD · lich_tower"], ["부패한 왕", "The Decaying King", "네더", "10", "네더 계열", "부패한 왕국", "네더에서 월장석 나침반을 들고 부패한 왕국을 추적하세요. 용암 바다 근처에서는 화염 저항을 준비하세요.", "Soulslike Weaponry · decaying_kingdom"], ["네더 건틀릿", "Nether Gauntlet", "네더", "15", "네더 계열", "석조 감옥", "감옥 안의 눈을 깨면 전투가 시작돼요. 일행이 모두 도착할 때까지 기다리세요.", "BOMD · gauntlet_arena"], ["엔더 드래곤", "Jean · Ender Dragon", "엔드", "20", "엔드 중앙 섬", "흑요석 기둥이 있는 본섬", "요새의 차원문에 사용할 서로 다른 눈 12종을 모으세요. 엔드 진입 전 퀘스트북에서 눈의 종류를 확인하세요.", "End Remastered"], ["흑암 골렘", "Blackstone Golem", "네더", "25", "네더 내부 · 직접 소환", "흑암 의식장", "흑암 계열로 9×9 바닥을 만들고 네 변 중앙에 조각된 윤나는 흑암 받침대를 하나씩 놓으세요. 각 받침대에 금빛 흑암 파편을 올려요.", "AdventureZ"], ["컨젝티비우스", "Conjunctivius · 결막염", "특수 차원", "30", "Mine Cells · 고통스러운 지하실", "Insufferable Crypt", "오버월드 숲·타이가·평원 계열에서 진입 포털을 찾고 산책로에서 덩굴 룬을 얻으세요. 보스전에서는 촉수부터 처치하세요.", "Mine Cells"], ["고대 챔피언의 유해", "Old Champion’s Remains", "오버월드", "35", "타이가 계열 지하", "챔피언의 무덤", "오버월드에서 월장석 나침반으로 타이가 지표 아래의 무덤을 찾으세요.", "Soulslike Weaponry · champions_graves"], ["옵시딜리스", "Obsidilith", "엔드", "40", "엔드 고지·중지·작은 엔드 섬·엔드 불모지 등", "공중 경기장", "외곽 섬에 떠 있는 플랫폼 꼭대기에 엔더의 눈을 사용하세요.", "BOMD · obsidilith_arena"], ["엘드리치 눈", "The Eldritch Eye", "엔드", "50", "엔드 내부 · 직접 소환", "눈 신전", "흑요석 5×5 바닥 중앙에 우는 흑요석 3×3층을 쌓으세요. 윗층 네 귀퉁이에 엔드 막대기를 세우고 중앙에 드래곤 알을 바쳐요. 알이 소모돼요.", "AdventureZ · the_eye"], ["널", "Null · 공허의 본질", "엔드", "50", "엔드 내부 · 직접 소환", "소환 받침대", "엔드 정수 2개, 엔드 수정과 엔더 진주 각 1개를 받침대에 놓으세요. 엔드 정수는 엔드 돌 사이의 엔드 노드에서 얻어요.", "Archon"], ["마구스", "Magus · 대마법사", "특수 차원", "50", "유리 바다 · Glass Ocean", "무지개 진주 의식", "마법으로 Hex의 관심을 끌고 포털에 Hexblade를 사용해 유리 바다로 이동하세요. 무지개 진주로 소환해요.", "Spellblades"], ["얼굴 없는 자", "The Faceless One", "엔드", "50!", "태초의 심연 · Primordial Abyss", "심연의 의식장", "엘드리치 받침대를 중심으로 동서남북 두 칸 거리에 심연 받침대를 하나씩 설치해요. 각각 검은 양초 4개씩 올린 뒤 중앙에 변이체의 심장을 사용하세요.", "Eldritch End"], ["구마스", "Gu’mas · 타락한 대마법사", "특수 차원", "60!", "유리 바다 · 캠페인 이벤트", "바즈 이동 중 습격", "스켈락의 긴급 서신 퀘스트 진행 중 오버월드에서 화염 태생의 돌을 사용해요. 이동 후 대화가 끝나면 전투가 시작돼요.", "Hasturian Era"], ["코넬리아 선장의 유령", "Ghost of Captain Cornelia", "오버월드", "", "깊고 얼어붙은 바다", "얼음 미로", "얼어붙은 해적선에서 조가비 뿔피리를 구해 얼음 미로의 트인 물가에서 부세요.", "Aquamirae"], ["공허의 꽃", "Void Blossom", "오버월드", "", "숲·타이가·정글·산·사막·바다 등 지하", "심층부 희귀 동굴", "공허 백합(Void Lily)으로 동굴 방향을 추적하세요. 지표보다 깊은 지하를 살펴보세요.", "BOMD · void_blossom"], ["집사", "The Concierge", "특수 차원", "", "Mine Cells · 검은 다리", "Black Bridge", "오버월드 숲·타이가·평원 계열에서 진입 포털을 찾으세요. 감옥과 산책로를 거쳐 성벽에서 검은 다리로 가는 포털을 찾아요.", "Mine Cells"], ["혼돈의 군주", "Monarch of Chaos", "의식", "", "바이옴 제한 미확인", "흑암 받침대", "불확실성의 조각을 흑암 받침대에 사용하세요.", "Soulslike Weaponry"], ["추락한 상징", "Fallen Icon", "의식", "", "바이옴 제한 미확인", "오래된 달 제단", "황혼의 정수를 오래된 달 제단에 사용하세요. 소환 직후 주변 플레이어에게 약화 효과가 생겨요.", "Soulslike Weaponry"], ["아마굴", "Ama’gul · 아마'굴", "특수 차원", "", "바즈 · 캠페인 이벤트", "왕좌의 방", "바즈 습격 퀘스트에서 광신도 8명을 처치해 방어막을 해제하세요. 전투 중 공허 결정을 부수고 약해진 보스를 노리세요.", "Hasturian Era"], ["아라크네", "Arachne", "오버월드", "", "거미 동굴 · Spider Caves", "거미 어미의 소굴", "확장 캠페인 2장에서 숲이나 타이가 거미 전초기지의 상자에서 지도를 찾아요. 소굴에서 퀘스트 조건을 갖춘 뒤 알을 깨세요.", "Derelict"], ["타락한 챔피언", "Corrupted Champion", "오버월드", "", "깊고 얼어붙은 바다·얼어붙은 바다·깊은 바다", "바다 위 감옥", "영혼 입자가 나오는 블록 세 곳에 지팡이 조각을 배치하고 제단에 가득 찬 피의 병을 사용하세요. 소환법은 모드 공통 설명 기준이에요.", "The Graveyard · lich_prison"], ["가이아의 수호자", "Guardian of Gaia", "의식", "", "신호기 의식장", "가이아 의식", "작동 중인 신호기 주변에 가이아 파일런을 배치하고 테라스틸 주괴 하나를 바치세요. 렉시카 보타니아에서 배치를 확인하세요.", "Botania"]], [["모험가의 나침반", "Explorer’s Compass", "", "Cinderstone Trophy", "1", "우클릭 후 마을·요새 등 원하는 구조물을 선택해 가까운 위치를 추적해요. 검색 목록은 서버 설정에 따라 달라져요."], ["월장석 나침반", "Soulslike Weaponry", "111121111", "월장석,나침반", "1", "네더에서는 부패한 왕국, 오버월드에서는 챔피언의 무덤 방향을 가리켜요. 차원을 바꾸면 목표도 바뀌어요."], ["자연의 나침반", "Nature’s Compass", "121232121", "묘목,원목,나침반", "1", "우클릭해 바이옴을 고르세요. 타이가나 눈 덮인 평원처럼 보스 구조물이 생길 만한 지형을 먼저 찾을 때 써요."], ["Brimstone Nectar", "BOMD", "", "네더라이트 파편,다이아몬드 블록,꿀이 든 병,가스트 눈물", "1", "처치한 BOMD 보스의 구조물 안에서 사용해 소환 장치를 복구해요. 공허의 꽃은 바로 깨어날 수 있어요."], ["웨이스톤", "Fabric Waystones", "121131141", "돌 계열,심연의 감시자 (Abyss Watcher),에메랄드,흑요석", "1", "거점에 설치하고 활성화해 두면 등록한 다른 웨이스톤과 오갈 수 있어요."], ["심연 받침대", "Eldritch End", "111010111", "변이체의 팔다리", "1", "얼굴 없는 자 의식에서 중앙 받침대 사방에 놓고 검은 양초를 올려요. 중앙 받침대 제작에도 하나 필요해요."], ["엘드리치 받침대", "Eldritch End", "121232121", "사슬,불길한 눈,심연 받침대", "1", "얼굴 없는 자 의식의 중심이에요. 주변 제단을 채우고 중앙에 변이체의 심장을 사용해요."], ["네더 석영 렌치", "AE2", "101010101", "네더 석영", "1", "AE2 장치의 방향을 바꾸거나 웅크리고 우클릭해 회수해요."], ["서투스 석영 렌치", "AE2", "101010101", "서투스 석영", "1", "AE2 장치를 회전·회수해요. 네더에 가기 전에 서투스가 있다면 이쪽을 만들 수 있어요."], ["충전기", "AE2", "121100121", "철 주괴,구리 주괴", "1", "서투스 석영 수정을 넣고 전력을 공급해 플루익스 제작용 충전된 수정을 만들어요."], ["수동 크랭크", "AE2", "111010020", "막대기,구리 주괴", "1", "충전기에 부착하고 우클릭을 반복하면 전력망 없이도 수정을 충전할 수 있어요."], ["형성 코어", "AE2", "123000000", "서투스 석영,플루익스 가루,논리 프로세서", "2", "ME 네트워크에서 아이템을 꺼내 배치하거나 내보내는 장치의 부품이에요."], ["소멸 코어", "AE2", "123000000", "네더 석영,플루익스 가루,논리 프로세서", "2", "아이템을 수집하거나 ME 네트워크로 들여오는 장치의 부품이에요."], ["플루익스 진주", "AE2", "121232121", "플루익스 가루,플루익스 수정,엔더 진주", "1", "ME 무선 액세스 포인트의 핵심 부품인 무선 수신기 제작에 써요."], ["에너지 셀", "AE2", "121232121", "서투스 석영,플루익스 가루,석영 유리", "1", "AE 전력을 저장해 전력 공급이 잠깐 끊겨도 네트워크가 작동하도록 해요. 아이템 저장용 셀과 구분하세요."], ["에너지 수용기", "AE2", "121232121", "철 주괴,석영 유리,구리 주괴", "1", "외부 전력을 AE 전력으로 변환해 ME 네트워크에 공급해요."], ["ME 컨트롤러", "AE2", "121232121", "매끄러운 하늘돌 블록,플루익스 수정,공학 프로세서", "1", "ME 네트워크의 채널을 확장해 여러 저장·자동화 장치를 연결해요."], ["작은 TNT", "AE2", "120210000", "석영 가루,화약", "1", "좁은 범위를 폭파해요. AE2의 특이점과 엔더 진주 가루를 양자 얽힘 특이점으로 만들 때도 써요."], ["네더 석영 칼", "AE2", "001210330", "막대기,철 주괴,네더 석영", "1", "이름을 새긴 각인기용 이름판을 만들 때 써요. 각인기로 아이템에 이름을 붙일 수 있어요."], ["엔드 수정", "Minecraft", "111121131", "유리,엔더의 눈,가스트 눈물", "1", "엔드 출구 포털의 네 변 중앙에 하나씩 놓아 엔더 드래곤을 재소환해요. 공격하면 폭발해요."], ["나침반", "Minecraft", "010121010", "철 주괴,레드스톤 가루", "1", "오버월드의 월드 스폰을 가리켜요. 침대 위치와 다를 수 있어요. 월장석 나침반의 중심 재료예요."], ["엔드 막대기", "Minecraft", "010020000", "블레이즈 막대기,튀긴 후렴과", "4", "조명으로 쓰거나 엘드리치 눈 소환 제단의 위층 네 귀퉁이에 세워요."], ["책장", "Minecraft", "111222111", "판자,책", "1", "마법 부여대와 한 칸을 비워 놓으면 부여 레벨이 올라가요. 기본 규칙에서는 15개로 30레벨을 열어요."]], {"월장석": "오버월드 심층암 지대에서 다이아몬드를 찾는 깊이까지 내려가 월장석 광석을 캐세요. 영문 검색어는 Moonstone이에요.", "Cinderstone Trophy": "캠페인 보스를 처치한 뒤 퀘스트 보상을 확인하세요. 예를 들어 부패한 왕 보상이 있어요. Encased Remnant를 Greater Unholy Essence 8개로 둘러싸는 방법도 있어요.", "네더라이트 파편": "네더에서 고대 잔해를 다이아몬드 이상 곡괭이로 캐고 화로나 용광로에 제련하세요.", "다이아몬드 블록": "오버월드 깊은 곳에서 철 이상 곡괭이로 다이아몬드를 모아 9개로 제작하세요.", "꿀이 든 병": "꿀이 흘러나오는 벌집 아래에 모닥불을 피우고 빈 유리병을 사용하세요.", "돌 계열": "조약돌을 화로에 구워 돌을 얻어요. 조합창에서 허용되는 돌 종류를 확인하세요.", "심연의 감시자 (Abyss Watcher)": "자갈을 캐 얻은 부싯돌 2개와 엔더 진주 1개로 만드는 모드 기본 조합이에요. Wraith Waystones 항목을 확인하세요.", "에메랄드": "주민과 거래하거나 산악 지대의 에메랄드 광석을 철 이상 곡괭이로 캐세요.", "흑요석": "용암 원천에 물을 흘린 후 다이아몬드 이상 곡괭이로 캐세요.", "나침반": "제작대 중앙에 레드스톤 가루 1개, 위아래와 양옆에 철 주괴 총 4개를 놓아요.", "변이체의 팔다리": "엔드의 Eldritch End 바이옴에서 변이체(Aberration)를 사냥해요.", "사슬": "철 주괴 위아래에 철 조각을 하나씩 놓으세요. 철 주괴 1개를 분해하면 조각 9개를 얻어요.", "불길한 눈": "타락도(Corruption)가 50 이상일 때 전투 중 나타나는 Ominous Eye를 처치하면 확률적으로 얻어요.", "심연 받침대": "엔드에서 변이체의 팔다리 7개를 모아 제작대 위아래 줄과 가운데 칸을 채워요.", "네더 석영": "네더에서 흰 줄이 섞인 붉은 광석을 곡괭이로 캐세요.", "서투스 석영": "오버월드의 AE2 운석 안에서 자라는 수정 군집을 찾아 다 자란 군집만 캐세요. 싹이 자라는 블록은 남겨 두세요.", "철 주괴": "철 광석을 돌 이상 곡괭이로 캐고 철 원석을 제련하세요.", "구리 주괴": "동굴의 구리 광석을 돌 이상 곡괭이로 캐고 구리 원석을 제련하세요.", "막대기": "판자 두 개를 세로로 놓으면 막대기 4개가 나와요.", "플루익스 가루": "충전된 서투스 석영·레드스톤 가루·네더 석영을 물에 던져 플루익스 수정을 만든 뒤 각인기에서 분쇄해요.", "논리 프로세서": "운석에서 논리 회로판 프레스를 구해 각인기로 금 주괴를 가공해요. 인쇄된 논리 회로와 레드스톤 가루, 인쇄된 실리콘을 각인기에 합쳐요.", "플루익스 수정": "충전기에 서투스 석영 수정을 넣어 충전하세요. 충전된 수정과 레드스톤 가루, 네더 석영을 물에 하나씩 던져요.", "엔더 진주": "엔더맨을 처치하거나 네더에서 피글린과 금 주괴로 물물교환하세요.", "석영 유리": "서투스 석영을 각인기에서 분쇄하세요. 석영 가루 5개와 유리 4개를 가루가 네 모서리와 중앙에 오게 번갈아 놓아요.", "매끄러운 하늘돌 블록": "오버월드의 AE2 운석을 이루는 하늘돌(Sky Stone)을 다이아몬드 곡괭이로 채굴하고 화로에 구워요.", "공학 프로세서": "운석에서 얻은 공학 회로판 프레스로 다이아몬드를 각인하세요. 인쇄된 공학 회로와 레드스톤 가루, 인쇄된 실리콘을 각인기에서 합쳐요.", "석영 가루": "AE2 각인기에 서투스 석영 수정을 넣어 분쇄하세요.", "화약": "크리퍼가 폭발하기 전에 처치하세요. 가스트나 마녀도 떨어뜨릴 수 있어요.", "유리": "모래나 붉은 모래를 화로에 구워요.", "엔더의 눈": "엔더 진주와 블레이즈 가루를 하나씩 조합해요. 요새 포털용 특수 눈은 퀘스트북에서 별도로 확인하세요.", "가스트 눈물": "네더의 가스트를 처치하면 확률적으로 얻어요. 용암 위에서는 전리품이 타기 쉬워요.", "레드스톤 가루": "오버월드 지하에서 붉게 빛나는 레드스톤 광석을 철 이상 곡괭이로 캐세요.", "블레이즈 막대기": "네더 요새에서 블레이즈를 직접 처치해요. 생성기 주변을 찾아보세요.", "튀긴 후렴과": "엔드 외곽 섬의 후렴초에서 후렴과를 얻고 화로에 구워요.", "판자": "나무 원목을 제작 칸에 넣어 판자로 가공해요.", "책": "사탕수수 3개를 가로로 놓아 종이를 만들어요. 종이 3장과 소 등에서 얻은 가죽 1개를 합쳐요.", "묘목": "오버월드에서 나무의 원목을 모두 캐고 잎이 사라질 때 떨어지는 묘목을 주우세요. 가위나 섬세한 손길 없이 잎을 직접 부숴도 돼요.", "원목": "나무 줄기를 손이나 도끼로 캐세요. 판자로 가공하기 전에 원목 4개를 남겨 두세요."}],root=document.querySelector('#atlas'),q=s=>root.querySelector(s),tabs=root.querySelectorAll('.modes button'),sel=q('select'),search=q('input'),out=q('.results'),prev=q('.bookNav button'),next=q('.bookNav button:last-child');
let mode=0,page=0;
const norm=s=>s.toLowerCase().replace(/[’' _-]/g,'');
const dialog=q('#resource'),materials=rows[2];
function material(name,amount=''){
 return '<button type="button" class="material" aria-haspopup="dialog" data-resource="'+name+'"><span>'+name+amount+'</span><i aria-hidden="true">?</i></button>'
}
out.onclick=e=>{
 const b=e.target.closest('[data-resource]');if(!b)return;
 const key=b.dataset.resource;
 q('#resourceName').textContent=key;
 q('#resource p').textContent=materials[key];
 const targets=rows[1].filter(r=>r[3].split(',').includes(key)).map(r=>r[0]);
 q('#origin').textContent='사용처 · '+(targets.length?targets.join(' · '):rows[1].find(r=>r[0]===key)[5]);
 dialog.showModal();
};
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
dialog.onkeydown=e=>{if(e.key==='Escape')e.stopPropagation()};
const bomd={'밤의 리치':'복구된 제단 네 곳에 영혼의 별을 하나씩 놓으세요.','네더 건틀릿':'곡괭이로 복구된 중앙 기둥의 눈을 다시 깨세요.','옵시딜리스':'복구된 제단에 엔더의 눈을 사용하세요.','공허의 꽃':'생성기가 복구되면 근처 플레이어를 감지해 전투가 바로 시작될 수 있어요.'};
const repeat={'엔더 드래곤':'엔드 출구 포털 네 변 중앙에 엔드 수정을 하나씩 놓으세요. 총 4개가 필요해요.','컨젝티비우스':'Mine Cells 기본 방식은 전용 재소환 룬과 소환 오벨리스크예요. 팩에서 룬 제작이 열려 있는지 확인하세요.','가이아의 수호자':'기존 전투가 끝나면 신호기와 파일런을 확인하고 새 테라스틸 주괴로 의식을 반복하세요.'};
function boss([name,en,dim,lv,where,site,step,mod]){
 const known=bomd[name]||repeat[name];
 return '<div class="entry"><div class="tag"><span>✦ '+dim+'</span><span>'+(lv?(lv.includes('!')?'필수 ':'권장 ')+'Lv. '+parseInt(lv):'')+'</span></div><h3>'+name+'</h3><small>'+en+'</small><p>'+where+'<br>◇ '+site+'</p><details><summary>찾는 법과 소환 조건</summary><p>'+step+'</p><small>'+mod+'</small></details><details><summary>재도전 · '+(known?'재소환 가능':'조건 미확인')+'</summary><p>'+(bomd[name]?'처치한 구조물 내부에서 Brimstone Nectar를 사용하세요. '+known:known||'이 서버팩에서 같은 장소에 다시 등장하는 조건은 확인되지 않았어요. 퀘스트의 반복 가능 여부와 소환 아이템 설명을 먼저 확인하세요.')+'</p>'+(bomd[name]?material('Brimstone Nectar'):name==='엔더 드래곤'?material('엔드 수정'):'')+'</details></div>'
}
function craft([title,mod,grid,list,count,use]){
 const items=list.split(','),trophy=list==='Cinderstone Trophy';
 const note=title==='자연의 나침반'?'모드 기본 조합이에요. 팩 3.0.1에서는 Cinderstone Trophy 1개가 필요했어요. 4.1.12의 실제 조합은 게임에서 R로 확인하세요.':trophy?'팩 3.0.1 변경 기록에 나온 핵심 재료예요. 4.1.12의 전체 재료와 배치는 게임에서 R로 확인하세요.':!grid?'팩 공략 기준 재료예요. 수량과 배치는 게임에서 R로 확인하세요.':mod==='Fabric Waystones'?'서버팩 조합 파일':mod==='Minecraft'?'기본 조합':'모드 기본 예시 · 게임에서 R로 확인';
 return '<div class="entry"><div class="tag">'+mod+'</div><h3>'+title+(grid?' × '+count:'')+'</h3><p>'+use+'</p>'+(grid?'<div class="matrix" aria-label="제작대 재료 번호">'+[...grid].map(n=>'<b>'+(n==='0'?'':n)+'</b>').join('')+'</div>':'')+items.map((v,i)=>material(v,grid?' × '+(grid.split(String(i+1)).length-1):trophy?' × '+(title==='모험가의 나침반'?3:1):'').replace('<span>','<span>'+(grid?(i+1)+'　':''))).join('')+'<small class="note">'+note+'</small></div>'
}
materials['Brimstone Nectar']='네더라이트 파편, 다이아몬드 블록, 꿀이 든 병, 가스트 눈물을 준비하세요. 조합법 탭에서 Brimstone을 검색하면 재료별 획득법도 볼 수 있어요.';
materials['엔드 수정']='유리 7개로 중앙의 엔더의 눈과 아래 가운데의 가스트 눈물을 둘러싸세요. 재소환에는 수정 4개가 필요해요.';
const index=rows.slice(0,2).map((group,m)=>group.map(r=>norm(r.join(' ')+(m?'':bomd[r[0]]?' 재소환 리스폰 Brimstone Nectar':repeat[r[0]]?' 재소환 리스폰':'')+(r[0]==='Brimstone Nectar'?' 유황 꿀 재소환 리스폰':''))));
function render(){
 const term=norm(search.value),found=rows[mode].filter((r,i)=>(!sel.value||sel.value===r[mode?1:2])&&index[mode][i].includes(term));
 const size=innerWidth<740?4:6,total=Math.ceil(found.length/size);
 page=Math.min(page,Math.max(0,total-1));
 q('.status').textContent=found.length+'개　'+(mode?'재료를 누르면 획득법이 열려요. 제작대 숫자는 재료 번호예요.':'바이옴은 생성 후보예요. 재도전 조건은 보스별로 확인하세요.');
 out.innerHTML=found.slice(page*size,(page+1)*size).map(mode?craft:boss).join('')||'<p>분류를 전체로 바꾸거나 검색어를 줄여 보세요.</p>';
 q('.bookNav span').textContent=(total?page+1:0)+' / '+total;
 prev.disabled=!page;next.disabled=page+1>=total;
}
function pick(m){
 mode=m;page=0;search.value='';search.placeholder=m?'재료 · 아이템 검색':'보스 · 바이옴 검색';
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===m));
 sel.replaceChildren(new Option(m?'모든 모드':'모든 차원',''));
 for(const v of new Set(rows[m].map(r=>r[m?1:2])))sel.add(new Option(v,v));
 render()
}
tabs.forEach((b,i)=>b.onclick=()=>pick(i));sel.onchange=search.oninput=()=>{page=0;render()};
for(const [b,n] of [[prev,-1],[next,1]])b.onclick=()=>{page+=n;render();root.scrollIntoView({block:'start'})};
matchMedia('(max-width:739px)').addEventListener('change',render);pick(0)
})();

;(()=>{
 const endpoint='https://formspree.io/f/mrpkypkl';
 const key='h4n:whitelist:mrpkypkl:sent';
 const css=document.createElement('style');
 css.textContent=`
 #enroll{width:min(448px,94vw);max-width:94vw;max-height:92vh;max-height:92dvh;overflow-y:auto;padding:clamp(20px,5vw,36px);border:1px solid #a88550;background:radial-gradient(ellipse at top,#21190d,transparent 42%),#080808;text-align:left;overscroll-behavior:contain;color:white}
 #enroll::backdrop{background:#000f}
 #enroll .eyebrow{text-align:center;letter-spacing:.22em;color:var(--gold);font:12px Georgia;letter-spacing:.22em}
 #enroll h2{text-align:center;margin:12px 0 18px;font-size:clamp(23px,6vw,29px)}
 #enroll label{display:block;font-size:14px;margin-top:15px}
 #enroll input:not([type=checkbox]){display:block;margin:7px 0 0;width:100%;padding:13px 12px;border:1px solid #ffffff40;background:#050505;color:white;font:16px system-ui;border-radius:0}
 #enroll input:focus{outline:1px solid var(--gold)}
 #enroll p,#enroll small{display:block;font:14px/1.65 system-ui;color:#ddd;margin:8px 0}
 #enroll .agree{display:flex;align-items:flex-start;gap:9px;line-height:1.6}
 #enroll input[type=checkbox]{accent-color:var(--gold);flex:none;width:18px;height:18px;margin:2px 0}
 #enroll .get{margin:18px auto 0;background:#ecd09b;color:#130e06;border:0;min-height:48px;padding:12px}
 #enroll button:disabled{opacity:.6;cursor:wait}
 #enroll [hidden]{display:none!important}
 #enroll .later,#enrollAgain{display:block;padding:12px;margin:6px auto 0;font:14px system-ui;color:#dfc495;text-decoration:underline;text-underline-offset:4px}
 #enroll .feedback{color:#ffdb99}
 #enroll .feedback:empty{margin:0}
 body:has(#enroll[open]){overflow:hidden}
 `;
 document.head.append(css);
 const modal=document.createElement('dialog');modal.id='enroll';modal.setAttribute('aria-labelledby','enrollTitle');
 modal.innerHTML=`<div class="eyebrow">✦　 H4N RPG SERVER　 ✦</div>
 <h2 id="enrollTitle" tabindex="-1">서버 참여자 등록</h2>
 <form autocomplete="off">
 <p>화이트리스트 등록을 위해 참여자 본명과 게임에서 사용하는 닉네임을 알려 주세요.</p>
 <label>본명<input name="real_name" placeholder="본명 입력" required maxlength="50" autocomplete="off"></label>
 <label>Minecraft Java Edition 닉네임<input name="minecraft_username" placeholder="영문, 숫자, 밑줄 3~16자" required minlength="3" maxlength="16" spellcheck="false" autocapitalize="none" autocomplete="off"></label>
 <small>입력한 두 항목은 Formspree를 통해 H4N 서버 운영자에게 전달돼요. 수집에 동의하지 않으면 전송 없이 사이트를 둘러볼 수 있어요.</small>
 <label class="agree"><input type="checkbox" name="consent" required>개인정보 수집·이용 및 Formspree를 통한 전송에 동의합니다.</label>
 <p class="feedback" role="alert"></p>
 <button type="submit" class="get">등록 신청하기</button>
 <button type="button" class="later">이미 등록했거나 나중에 할게요</button>
 </form>
 <div class="success" hidden><p>신청서를 보냈어요. 운영자가 확인한 뒤 화이트리스트에 등록해요.</p><button class="get" type="button">계속하기</button></div>`;
 document.body.append(modal);
 const again=document.createElement('button');again.id='enrollAgain';again.type='button';again.textContent='참여자 등록 · 다시 신청';
 document.querySelector('#access .address').after(again);
 const form=modal.querySelector('form'),name=form.elements.real_name,nick=form.elements.minecraft_username,send=form.querySelector('[type=submit]'),skip=form.querySelector('.later'),title=modal.querySelector('h2'),ok=modal.querySelector('.success'),msg=form.querySelector('.feedback');
 function openForm(){
  form.reset();form.hidden=false;ok.hidden=true;title.textContent='서버 참여자 등록';msg.textContent='';
  modal.showModal();title.focus({preventScroll:true});
 }
 function dismiss(){if(!send.disabled)modal.close()}
 again.onclick=openForm;skip.onclick=ok.querySelector('button').onclick=dismiss;
 modal.oncancel=e=>{if(send.disabled)e.preventDefault()};
 modal.onkeydown=e=>e.stopPropagation();
 modal.onclose=()=>{form.reset();if(document.documentElement.classList.contains('locked'))document.querySelector('#enter').focus({preventScroll:true})};
 form.onsubmit=async e=>{
  e.preventDefault();if(send.disabled)return;
  const real=name.value.trim(),user=nick.value.trim();
  if(!real){msg.textContent='본명을 입력해 주세요.';name.focus();return}
  if(!/^[A-Za-z0-9_]{3,16}$/.test(user)){msg.textContent='닉네임은 영문, 숫자, 밑줄을 사용해 3~16자로 입력해 주세요.';nick.focus();return}
  if(!form.reportValidity())return;
  const data=new FormData();data.set('real_name',real);data.set('minecraft_username',user);data.set('consent','yes');
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),18000);
  for(const field of form.elements)field.disabled=true;
  msg.textContent='';send.textContent='신청서 보내는 중…';
  try{
   const r=await fetch(endpoint,{method:'POST',body:data,headers:{Accept:'application/json'},credentials:'omit',signal:abort.signal});
   const result=await r.json();
   if(!r.ok||result.error||result.errors?.length||result.ok===false)throw Error('submit');
   try{localStorage.setItem(key,'1')}catch{}
   form.reset();form.hidden=true;ok.hidden=false;title.textContent='신청서 전송 완료';ok.querySelector('button').focus();
  }catch{
   msg.textContent='전송 완료를 확인하지 못했어요. 연결을 확인하고 다시 시도하거나 운영자에게 문의해 주세요.';
  }finally{
   clearTimeout(timeout);for(const field of form.elements)field.disabled=false;send.textContent='등록 신청하기';
  }
 };
 let saved=false;try{saved=localStorage.getItem(key)==='1'}catch{}
 if(!saved)openForm();
})();
