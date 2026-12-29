(() => {
'use strict';
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)],body=document.body;
const studio=$('studio'), stage=$('stage'),poster=$('poster'), actions=$('explode'), sel=$('language');
const strings={
 uz:['Bosh sahifa','Imkoniyatlar','3D modellar','Yuklab olish','Shaxsiy ovozli yordamchi','Jarvis’ga ovoz yoki matn orqali buyruq bering. Magnus bilan shaxmat yurishlarini tahlil qiling.','Brauzerda sinash','Pastga suring','Qismlarga ajratish','Yig‘ish','Jarvis yadrosi','Magnus','Ovoz to‘lqini','Ovoz','Yopish','Pauza','Davom ettirish','Tiklash','Oldingi model','Keyingi model','Aylantirish uchun torting. Qismlarga ajratish uchun bosing.','Menyu'],
 en:['Home','Features','3D models','Download','Personal voice assistant','Give Jarvis voice or text commands. Analyze your chess moves with Magnus.','Try in browser','Scroll down','Explode view','Reassemble','Jarvis core','Magnus','Sound wave','Sound','Close','Pause','Resume','Reset','Previous model','Next model','Drag to rotate. Click to see the parts.','Menu','Voice commands','Activate the microphone and say “Magnus”, or type the command.','Chess analysis','Make a move on the practice board. Stockfish calculates variations and marks them with arrows.','Images and FEN','Open a board image or enter a FEN string to analyze a position.','For desktop','Requires an existing Jarvis installation and Python 3.12.','For Intel and Apple silicon. Includes Jarvis.app and Jarvis.html for the browser.','File information','For an existing Jarvis installation at D:\\jarvis-app. This file is unsigned.','The app is not notarized by Apple. If macOS blocks it, open Jarvis.html from the archive in your browser.','Use Magnus for practice, game review and games where assistance is allowed.','Credits'],
 ru:['Главная','Возможности','3D-модели','Скачать','Голосовой помощник','Управляйте Jarvis голосом или текстом. Анализируйте шахматные ходы с Magnus.','Открыть в браузере','Листайте вниз','Разобрать','Собрать','Ядро Jarvis','Magnus','Звуковая волна','Звук','Закрыть','Пауза','Продолжить','Сбросить','Предыдущая модель','Следующая модель','Перетащите для вращения. Нажмите, чтобы разобрать.','Меню','Голосовые команды','Включите микрофон и произнесите «Магнус» или введите команду Magnus.','Анализ шахмат','Сделайте ход на тренировочной доске. Stockfish рассчитает варианты и покажет их стрелками.','Изображения и FEN','Откройте снимок доски или введите позицию в формате FEN для анализа.','Для компьютера','Нужны установленные Jarvis и Python 3.12.','Для Intel и Apple Silicon. В архиве есть Jarvis.app и Jarvis.html для браузера.','О файле','Файл для существующей установки Jarvis в D:\\jarvis-app. Цифровой подписи нет.','Приложение не заверено Apple. Если macOS блокирует запуск, откройте Jarvis.html из архива в браузере.','Используйте Magnus для тренировки, разбора партий и игр, где разрешены подсказки.','Источники']
};
const keys='home features models download intro hero try scroll split join core magnus signal audio exit pause resume reset prev next stage menu f0 p0 f1 p1 f2 p2 desktop os0 os1 details note0 note1 fair credits'.split(' ');
all('[data-t]').forEach(el=>{const i=keys.indexOf(el.dataset.t);if(i>=22)strings.uz[i]=el.textContent});
const names=['core','magnus','signal'], tr=k=>strings[sel.value][keys.indexOf(k)];
let idx=0,split=false,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,big=false,focusBack;
let renderer,scene,cam,obj,cache={},animation=0,frameTime=0,since=0,t=2,pitch=0,yaw=0,drag=null,open=0,px=0,py=0,mx=0,my=0;
let audio,master,muted=true,visible=true,pending=0,swapped=0;
const icon=(id,n)=>$(id).querySelector('use').setAttribute('href','#i-'+n);
function ui(){
 const name=names[idx];
 $('model').textContent=tr(name);poster.alt=tr(name);$('num').textContent='0'+(idx+1);
 actions.querySelector('span').textContent=tr(split?'join':'split');
 actions.setAttribute('aria-pressed',split);$('pause').setAttribute('aria-pressed',paused);
 icon('pause',paused?'play':'pause');body.classList.toggle('paused',paused);
 for(const k of ['audio','exit','pause','reset','prev','next','expand','stage','explode','menu']){
  const key=k==='expand'?'models':k==='pause'&&paused?'resume':k==='explode'?(split?'join':'split'):k;
  $(k).title=tr(key);$(k).setAttribute('aria-label',tr(key));
 }
}
function language(){
 document.documentElement.lang=sel.value;all('[data-t]').forEach(el=>el.textContent=tr(el.dataset.t));
 ui();try{localStorage.setItem('jarvis-lang',sel.value)}catch{}
}
try{const l=localStorage.getItem('jarvis-lang');if(['uz','en','ru'].includes(l))sel.value=l}catch{}
sel.onchange=language;
body.classList.add('ready');language();
function menu(show){body.classList.toggle('menuOpen',show);$('menu').setAttribute('aria-expanded',show);icon('menu',show?'close':'menu')}
$('menu').onclick=()=>menu(!body.classList.contains('menuOpen'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
let soundOn=false;
function chime(freq=420){
 if(!soundOn||!audio)return;
 const osc=audio.createOscillator(),a=audio.createGain(),now=audio.currentTime;
 osc.frequency.setValueAtTime(freq,now);osc.frequency.exponentialRampToValueAtTime(freq*1.36,now+.12);
 a.gain.setValueAtTime(.0001,now);a.gain.exponentialRampToValueAtTime(.045,now+.015);a.gain.exponentialRampToValueAtTime(.0001,now+.3);
 osc.connect(a);a.connect(audio.destination);osc.start();osc.stop(now+.31);
}
$('audio').onclick=async()=>{
 try{
 if(!audio){
  audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
  [110,164.81,220.32,329.63].forEach((hz,i)=>{const o=audio.createOscillator(),a=audio.createGain();o.frequency.value=hz;a.gain.value=.014/(1+i);o.connect(a);a.connect(master);o.start()})
 }
 await audio.resume();soundOn=!soundOn;
 master.gain.setTargetAtTime(soundOn?1:0,audio.currentTime,.28);chime(600);$('audio').setAttribute('aria-pressed',soundOn)
 }catch{$('audio').hidden=true}
};
function spy(){
 body.classList.toggle('sunk',scrollY>40);
 const page=$('download').getBoundingClientRect().top<innerHeight*.56||scrollY+innerHeight>=document.body.scrollHeight-10?'download':$('features').getBoundingClientRect().top<innerHeight*.48?'features':'home';
 all('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+page));
}
addEventListener('scroll',spy,{passive:true});spy();
const dust=$('dust'),ctx=dust.getContext('2d');let w,h;
function size(){
 w=dust.clientWidth;h=dust.clientHeight;
 const ratio=Math.min(devicePixelRatio||1,1.6);dust.width=w*ratio;dust.height=h*ratio;
 ctx.setTransform(ratio,0,0,ratio,0,0);
 if(renderer){let side=Math.min(1220,Math.round(stage.clientWidth*Math.min(devicePixelRatio||1,1.75)));renderer.setSize(side,side,false)}
 sky();request();
}
function sky(){
 if(!ctx||!w)return;ctx.clearRect(0,0,w,h);
 for(let i=0;i<w*.25;i++){
  const x=(i*129.2731+Math.sin(i*7)*313+w*2)%w, y=(i*87.72+h*2+Math.sin(i*3)*174+12*Math.sin(t*.45+i))%h;
  const pulse=.57+.43*Math.sin(t*.69+i);
  ctx.fillStyle='rgba(80,207,255,'+(.1+pulse*(x/w*.75))+')';const s=i%12?1:2;ctx.fillRect(x,y,s,s)
 }
 const mobile=w<761;
 for(let j=0;j<25;j++){
  ctx.beginPath();ctx.strokeStyle='rgba(24,172,255,'+(.013+.057*(1-j/25))+')';ctx.lineWidth=.85;
  for(let x=0;x<=w+8;x+=8){
   const v=x/w,y=h*((mobile?.87:.74)+.087*Math.sin(v*6.3+.036*j+t*.16)+.10*Math.sin(4.1*v+.075*j+.3)-.165*v)+j*.85;
   if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)
  }ctx.stroke()
 }
}
function fallback(){
 stage.classList.remove('rendered');if(renderer){renderer.domElement.remove();renderer.dispose();renderer=null}
 obj=null;cache={};poster.src='assets/'+names[idx]+(split?'-open':'')+'.webp';request()
}
function changeObject(){
 if(!renderer)return;
 try{
 const key=names[idx],G=window.JarvisGeometry;
 obj=cache[key]||(cache[key]=G[key]());scene.clear();scene.add(obj.root);request()
 }catch{fallback()}
}
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function request(){if(!animation&&visible&&!document.hidden)animation=requestAnimationFrame(draw)}
function draw(ms){
 animation=0;if(document.hidden||!visible)return;
 const dt=Math.min(.07,(ms-frameTime)/1000||.016);
 if(!paused&&ms-frameTime<24&&!drag){request();return}
 frameTime=ms;if(!paused)t+=dt;
 open=paused?+split:open+(+split-open)*(1-Math.exp(-dt*6));
 if(Math.abs(open-(+split))<.001)open=+split;
 px+=(mx-px)*.085;py+=(my-py)*.085;
 if(!big&&(ms-since>60||paused)){sky();since=ms}
 if(renderer&&obj){
  const p=obj.pose;
  const movement=paused?0:1;
  obj.root.rotation.set(p[0]+pitch+.085*open+movement*(py*.07+Math.sin(t*.51)*.038),p[1]+yaw-.68*open+movement*(px*.106+Math.sin(t*.412)*.084),p[2],'YXZ');
  obj.root.scale.setScalar(obj.scale*(1-.225*open));obj.root.position.y=.037*Math.sin(t*1.07);
  JarvisGeometry.sharedTime.value=t;obj.update(t,open);
  try{renderer.render(scene,cam);stage.classList.add('rendered')}catch{fallback()}
 }
 if(!paused||drag)request()
}
function splitModel(){
 split=!split;chime(split?280:560);ui();if(!renderer)fallback();request();
}
function reset(){pitch=yaw=0;split=false;ui();if(!renderer)fallback();request()}
function next(n){
 chime(440);clearTimeout(swapped);stage.classList.add('swap');pending+=n;
 swapped=setTimeout(()=>{
 idx=(idx+pending%3+3)%3;pending=0;
 open=pitch=yaw=0;split=false;ui();poster.src='assets/'+names[idx]+'.webp';changeObject();stage.classList.remove('swap');request()
 },motion.matches?1:195)
}
$('prev').onclick=()=>next(-1);$('next').onclick=()=>next(1);actions.onclick=splitModel;$('reset').onclick=reset;
$('pause').onclick=()=>{paused=!paused;ui();request()};
stage.onpointerdown=e=>{
 if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,yy:yaw,pp:pitch,moved:false};stage.setPointerCapture(e.pointerId);request()
};
stage.onpointermove=e=>{
 if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;
 if(drag.moved){yaw=drag.yy+dx*6.28/stage.clientWidth;pitch=Math.max(-1.5,Math.min(1.5,drag.pp+dy*4/stage.clientHeight));request()}
};
stage.onpointerup=e=>{const d=drag;drag=null;if(!d)return;if(!d.moved)splitModel();else if(!renderer)next(e.clientX>d.x?1:-1)};
stage.onpointercancel=()=>{drag=null};
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=2*e.clientX/innerWidth-1;my=2*e.clientY/innerHeight-1}},{passive:true});
function view(full){
 if(full===big)return;
 if(full)focusBack=document.activeElement;
 big=full;body.classList.toggle('bigMode',full);studio.classList.toggle('big',full);
 studio.setAttribute('role',full?'dialog':'group');studio.setAttribute('aria-modal',String(full));
 for(const el of all('header,.copy,.scroll,#features,#download,footer'))el.inert=full;
 if(full){visible=true;$('exit').focus({preventScroll:true})}else (focusBack?.offsetWidth?focusBack:$('expand')).focus({preventScroll:true});
 size();chime()
}
all('.view').forEach(b=>b.onclick=()=>view(true));$('exit').onclick=()=>view(false);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){menu(false);view(false);return}
 if(big&&e.key==='Tab'){
 const btn=[stage,...studio.querySelectorAll('button')].filter(b=>b.offsetWidth);
 if(e.shiftKey&&document.activeElement===btn[0]){e.preventDefault();btn.at(-1).focus()}
 else if(!e.shiftKey&&document.activeElement===btn.at(-1)){e.preventDefault();btn[0].focus()}
 }
 if(e.target===stage){
  if(e.key==='Enter'||e.key===' '){e.preventDefault();splitModel()}
  if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=e.key==='ArrowLeft'?-.34:e.key==='ArrowRight'?.34:0;pitch+=e.key==='ArrowUp'?-.24:e.key==='ArrowDown'?.24:0;request()}
 }else if(big){if(e.key==='ArrowLeft')next(-1);if(e.key==='ArrowRight')next(1)}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)request();if(master)master.gain.setTargetAtTime(!document.hidden&&soundOn?1:0,audio.currentTime,.15)});
if('IntersectionObserver'in window)new IntersectionObserver(([r])=>{visible=r.isIntersecting||big;request()}).observe($('home'));
addEventListener('resize',size);size();
function script(src){return new Promise((ok,bad)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=bad;document.head.appendChild(s)})}
(async()=>{
 try{
 const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!context)return;
 await script('assets/three.min.js');await script('geometry.js');await script('modules.js');
 const T=window.JarvisThree;
 renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 scene=new T.Scene();cam=new T.PerspectiveCamera(29,1,.1,50);cam.position.z=10;
 canvas.addEventListener('webglcontextlost',fallback,{once:true});stage.appendChild(canvas);
 size();changeObject()
 }catch{fallback()}
})();
})();
