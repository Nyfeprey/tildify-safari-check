'use strict';
const $=id=>document.getElementById(id);
const spring='linear(0,0.0108,0.0399,0.0829,0.1362,0.1966,0.2612,0.328,0.3951,0.461,0.5246,0.5851,0.6418,0.6943,0.7425,0.7861,0.8253,0.8601,0.8906,0.9172,0.9401,0.9595,0.9758,0.9893,1.0002,1.0089,1.0157,1.0207,1.0243,1.0266,1.0279,1.0284,1.0281,1.0274,1.0262,1.0247,1.023,1.0212,1.0193,1.0174,1.0156,1.0137,1.012,1.0104,1.0089,1.0075,1.0062,1.0051,1.0041,1.0032,1.0024,1.0018,1.0012,1.0007,1.0004,1,0.9998,0.9996,0.9994,0.9993,0.9993,0.9992,0.9992,0.9992,1)';
const samples=spring.slice(7,-1).split(',').map(Number);
const ease={spring,linear:'linear',in:'cubic-bezier(.42,0,1,1)',out:'cubic-bezier(0,0,.58,1)'};
const methods=[
 ['vars','01','CSS-переменные','#224fba','#e4ecff'],
 ['direct','03','transform','#6d38d2','#f1e7ff'],
 ['individual','07','Отдельные','#007976','#d8f6f0'],
 ['add','08','Сложение','#ce4b1f','#ffebe1']
];
const t=(a,b,ms=780,curve='spring',delay=0)=>({a,b,ms,curve,delay});
const shift=t(-58,58,1000), spin=t(-35,110,1100,'out'), zoom=t(.67,1.19,650);
const cases=[
 ['mix','Движение, поворот и масштаб','X · пружина 1000 мс, поворот · Ease Out 1100 мс, масштаб · пружина 650 мс',{x:shift,r:spin,s:zoom}],
 ['cart','Кнопка «В корзину»','Выезд снизу на 100 px · пружина 593 мс · обрезка по краю',{y:t(103,3,593)},{kind:'cta'}],
 ['prev','Стрелка влево','X от −90 до 0 px · отражение и центрирование · 404 мс движения, затем удержание',{x:t(-90,0,404)},{kind:'arrow',mirror:true,center:true,duration:2000}],
 ['next','Стрелка вправо','X от 101 до 0 px · центрирование · 404 мс движения, затем удержание',{x:t(101,0,404)},{kind:'arrow',center:true,duration:2000}],
 ['rotate','Поворот','От −45° до 225° · пружина 900 мс',{r:t(-45,225,900)}],
 ['scale','Масштаб','От 55% до 150% · пружина 800 мс',{s:t(.55,1.5,800)}],
 ['diagonal','X и Y синхронно','Обе оси движутся по одной пружине',{x:shift,y:t(50,-50,1000)}],
 ['axes','X и Y с разными кривыми','X · пружина 670 мс, Y · Ease In 1150 мс',{x:t(-55,55,670),y:t(48,-45,1150,'in')}],
 ['springs','Две пружины с задержкой','X · 940 мс, Y · 510 мс с задержкой 220 мс',{x:t(-52,52,940),y:t(45,-42,510,'spring',220)}],
 ['fade','Выезд и прозрачность','Y · пружина 900 мс, непрозрачность от 15% до 100% за 420 мс',{y:t(54,-32,900),o:t(.15,1,420,'out')}],
 ['turn','Перемещение и поворот','X · пружина 1000 мс, вращение на 270° за 1250 мс',{x:shift,r:t(0,270,1250,'linear')}],
 ['pulse','Поворот и масштаб','Задержка поворота 200 мс · масштаб начинается сразу',{r:t(0,135,800,'out',200),s:zoom}],
 ['stretch','Разный масштаб по осям','По ширине · пружина 900 мс, по высоте · Ease In 1100 мс',{sx:t(.65,1.6,900),sy:t(1.35,.67,1100,'in')}],
 ['pivot','Поворот вокруг угла','Левый верхний угол · вращение и увеличение с разными кривыми',{r:t(0,80,900,'out'),s:t(.7,1.1,700)},{pivot:[-30,-30]}],
 ['mirror','Поворот после отражения','Базовая геометрия зеркальная · проверяем направление поворота на 65°',{r:t(0,65,880)},{mirror:true}],
 ['offset','Перемещение занятого слоя','Слайд уже смещён на 24 px через translate · движение по X добавляется к нему',{x:t(-54,24,950)},{reserved:24}],
 ['base','Масштаб после поворота','Слой повёрнут на 32° · меняется только ширина по локальной оси',{sx:t(.55,1.65,920)},{angle:32}],
 ['nested','Вложенное движение','Родитель едет и поворачивается · дочерний слой движется и вращается с задержкой',{x:t(-28,26,1100),r:t(-24,40,1200,'out')},{child:{x:t(-28,34,760,'spring',150),y:t(26,-29,900,'out'),r:t(0,180,750,'linear',180)}}],
 ['gap','Отрицательный интервал','Три элемента Flex · от −32 до 8 px через margin-left · последний поворачивается',{gap:t(-32,8,900),r:t(0,90,800,'out')},{kind:'gap'}]
].map(([id,name,desc,tracks,opt={}])=>{
 const duration=opt.duration||Math.max(...[...Object.values(tracks),...Object.values(opt.child||{})].map(v=>v.ms+v.delay));
 return {id,name,desc,tracks,opt,duration};
});
const defaults={x:0,y:0,r:0,s:1,sx:1,sy:1,o:1,gap:0};
const axes=['x','y','r','s','sx','sy'];
const clamp=x=>Math.min(1,Math.max(0,x));
function progress(curve,u){
 if(u===0||u===1||curve==='linear')return u;
 if(curve==='spring'){
  const i=u*(samples.length-1),k=Math.floor(i);
  return samples[k]+(samples[k+1]-samples[k])*(i-k);
 }
 const a=curve==='in'?.42:0,b=curve==='in'?1:.58;
 let lo=0,hi=1;
 for(let j=0;j<20;j++){
  const m=(lo+hi)/2;
  if(3*m*(1-m)*((1-m)*a+m*b)+m*m*m<u)lo=m;else hi=m;
 }
 const m=(lo+hi)/2;
 return m*m*(3-2*m);
}
function values(tracks,ms){
 const v={...defaults};
 for(const [k,c] of Object.entries(tracks))v[k]=c.a+(c.b-c.a)*progress(c.curve,clamp((ms-c.delay)/c.ms));
 return v;
}
function rotate(x,y,deg){
 const a=deg*Math.PI/180;
 return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
}
// Independently map a local control point to its expected position in the stage.
function mapPoint([x,y],v,opt){
 const [px,py]=opt.pivot||[0,0];
 let [u,w]=rotate((x-px)*v.s*v.sx,(y-py)*v.s*v.sy,v.r);
 u+=px;w+=py;
 if(opt.mirror)u=-u;
 if(opt.angle)[u,w]=rotate(u,w,opt.angle);
 return [u+v.x+(opt.reserved||0)+(opt.kind==='gap'?2*v.gap:0),w+v.y-(opt.center?30:0)];
}
const sprite='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="white" d="M5 22 42 5 30 43l-8-15z"/><path fill="#101342" fill-opacity=".29" d="M22 28 42 5 17 26l-1 12z"/><path fill="#fff" d="M16 38l6-10 2 4z"/></svg>';
const arrow='<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M5 18h25M19 7l11 11-11 11" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const cart='<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M1 3h4l3 13h11l3-10H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></svg>В корзину';
function el(tag,cls,parent){
 const node=document.createElement(tag);node.className=cls;parent.append(node);return node;
}
const cssKeys=Object.keys(defaults);
const numbers=document.createElement('style');
numbers.textContent=cssKeys.map(k=>'@property --lab-'+k+'{syntax:"<number>";inherits:false;initial-value:'+defaults[k]+'}').join('');
document.head.append(numbers);
const prefix='--lab-';
const num=x=>String(+x.toFixed(7));
function transform(v,opt){
 const p=opt.pivot;
 const origin=p?' translate('+p[0]+'px,'+p[1]+'px)':'';
 const undo=p?' translate('+(-p[0])+'px,'+(-p[1])+'px)':'';
 return 'translate('+v.x+'px,'+v.y+'px) '+base(opt)+origin+' rotate('+v.r+'deg) scale('+v.s*v.sx+','+v.s*v.sy+')'+undo;
}
function base(opt){
 return (opt.center?'translateY(-50%) ':'')+(opt.mirror?'scaleX(-1) ':'')+(opt.angle?'rotate('+opt.angle+'deg) ':'');
}
function variableStyle(opt){
 const p=opt.pivot;
 return 'translate(calc(1px * var(--lab-x)),calc(1px * var(--lab-y))) '+base(opt)+
  (p?'translate('+p[0]+'px,'+p[1]+'px) ':'')+
  'rotate(calc(1deg * var(--lab-r))) scale(calc(var(--lab-s) * var(--lab-sx)),calc(var(--lab-s) * var(--lab-sy)))'+
  (p?' translate('+(-p[0])+'px,'+(-p[1])+'px)':'');
}
function animateLayer(lab,node,tracks,opt){
 const method=lab.method, duration=lab.scene.duration;
 const style=node.style;
 if(opt.reserved)style.translate=opt.reserved+'px 0px';
 function add(property,keys,format,composite='replace',element=node){
  const list=keys.filter(k=>tracks[k]).map(k=>tracks[k]);
  if(!list.length)return;
  const c=list[0], frames=[];
  const frame=(ms,easing='linear')=>frames.push({offset:ms/duration,easing,[property]:format(values(tracks,ms))});
  if(list.every(q=>q.ms===c.ms&&q.delay===c.delay&&q.curve===c.curve)){
   if(c.delay)frame(0);
   frame(c.delay,ease[c.curve]);
   frame(c.ms+c.delay);
   if(c.ms+c.delay<duration)frame(duration);
  }else{
   lab.sampled=true;
   const steps=Math.ceil(duration*.12), times=new Set();
   for(let i=0;i<=steps;i++)times.add(duration*i/steps);
   list.forEach(q=>{times.add(q.delay);times.add(q.delay+q.ms)});
   [...times].sort((a,b)=>a-b).forEach(ms=>frame(ms));
  }
  const anim=element.animate(frames,{duration,fill:'both',composite});
  anim.pause();anim.currentTime=0;
  lab.anims.push(anim);
  if(composite==='add'&&$('persist').checked){
   if(typeof anim.persist!=='function')throw Error('Animation.persist()');
   anim.persist();
  }
  if(composite==='add'&&anim.effect.composite!=='add')throw Error('composite: add');
 }
 if(method==='vars'){
  style.transform=variableStyle(opt);
  if(tracks.o)style.opacity='var(--lab-o)';
  for(const k of Object.keys(tracks))add(prefix+k,[k],v=>num(v[k]));
 }else{
  if(method==='direct')add('transform',axes,v=>transform(v,opt));
  else{
   if(!CSS.supports('translate','1px 2px')||!CSS.supports('rotate','1deg')||!CSS.supports('scale','1'))throw Error('Individual transforms');
   style.transform=base(opt)||'none';
   if(opt.pivot)style.transformOrigin='0 0';
   if(method==='add'){
    add('translate',['x'],v=>num(v.x)+'px 0px','add');
    add('translate',['y'],v=>'0px '+num(v.y)+'px','add');
   }else add('translate',['x','y'],v=>num(v.x)+'px '+num(v.y)+'px');
   add('rotate',['r'],v=>num(v.r)+'deg');
   if(method==='add'&&tracks.sx&&tracks.sy){
    add('scale',['sx'],v=>num(v.sx)+' 1','add');
    add('scale',['sy'],v=>'1 '+num(v.sy),'add');
   }else add('scale',['s','sx','sy'],v=>num(v.s*v.sx)+' '+num(v.s*v.sy));
  }
  add('opacity',['o'],v=>num(v.o));
 }
 if(tracks.gap){
  for(const part of [node.previousElementSibling,node]){
   if(method==='vars'){
    if(part!==node)add('--lab-gap',['gap'],v=>num(v.gap),'replace',part);
    part.style.marginLeft='calc(1px * var(--lab-gap))';
   }else add('marginLeft',['gap'],v=>num(v.gap)+'px','replace',part);
  }
 }
}

function createPose(parent,kind,child=false){
 const node=el('div','pose '+(kind||''),parent);
 el('div','shape',node).innerHTML=kind==='cta'?cart:kind==='arrow'?arrow:sprite;
 const w=child?14:kind==='cta'?72:29,h=child?14:kind==='cta'?22:29;
 const pins=[[0,0],[w,0],[0,h]].map(pt=>{
  const mark=el('i','pin',node);
  mark.style.left='calc(50% + '+pt[0]+'px)';mark.style.top='calc(50% + '+pt[1]+'px)';
  return {pt,mark};
 });
 return {node,pins};
}
function build(card,scene,method){
 const stage=card.querySelector('.stage');
 stage.replaceChildren();
 const {opt,tracks}=scene;
 const lab={method,scene,stage,card,anims:[],sampled:false};
 const path=document.createElementNS('http://www.w3.org/2000/svg','svg');
 path.setAttribute('class','path');stage.append(path);
 const origin=el('div','pin',stage);
 let left='50%',top='50%',parent=stage;
 if(opt.kind==='cta')top='calc(100% - 45px)';
 if(opt.kind==='arrow'){
  left=opt.mirror?'51px':'calc(100% - 51px)';
  top='calc(50% + 30px)';
 }
 if(opt.kind==='gap'){
  parent=el('div','rail',stage);
  for(let i=0;i<2;i++)el('div','block',parent);
  left='calc(50% + 60px)';
 }
 Object.assign(origin.style,{left,top});
 lab.origin=origin;
 lab.pose=createPose(parent,opt.kind);
 if(parent===stage)Object.assign(lab.pose.node.style,{left,top});
 if(opt.child)lab.child=createPose(lab.pose.node,null,true);
 if(opt.pivot){
  const pivot=el('i','pivot',stage);
  pivot.style.cssText='left:calc(50% - 30px);top:calc(50% - 30px)';
 }
 try{
  animateLayer(lab,lab.pose.node,tracks,opt);
  if(lab.child)animateLayer(lab,lab.child.node,opt.child,{});
 }catch(e){lab.error=e.message}
 card.querySelector('.approx').textContent=lab.sampled?'≈':'';
 card.querySelector('.approx').title=lab.sampled?'Составные кадры рассчитаны с частотой 120 Гц':'';
 lab.path=path;
 return lab;
}
function drawPath(lab){
 const {scene,stage,origin,path}=lab;
 const w=stage.clientWidth,h=stage.clientHeight;
 const ox=origin.offsetLeft,oy=origin.offsetTop;
 const points=Array.from({length:101},(_,i)=>{
  const v=values(scene.tracks,i*scene.duration/100);
  const local=scene.opt.child?mapPoint([0,0],values(scene.opt.child,i*scene.duration/100),{}):[0,0];
  const [x,y]=mapPoint(local,v,scene.opt);
  return [x+ox,y+oy];
 });
 path.setAttribute('viewBox','0 0 '+w+' '+h);
 if(points.every(([x,y])=>x===points[0][0]&&y===points[0][1])){
  const r=42;
  path.innerHTML=`<circle cx="${ox}" cy="${oy}" r="${r}" fill="none" stroke="var(--c)" stroke-dasharray="4 4" opacity=".48"/>`;
 }else{
  const [a,b]=points[0],[c,d]=points.at(-1);
  path.innerHTML=`<polyline points="${points.join(' ')}" fill="none" stroke="var(--c)" stroke-width="1.6" stroke-dasharray="4 4" opacity=".6"/><g stroke="var(--c)" fill="white" stroke-width="2"><circle cx="${a}" cy="${b}" r="4"/><circle cx="${c}" cy="${d}" r="5"/></g>`;
 }
}
function measure(lab,ms){
 if(lab.error)return {error:lab.error};
 const {tracks,opt}=lab.scene,v=values(tracks,ms);
 const origin=lab.origin.getBoundingClientRect();
 const points=[];
 let max=0;
 for(const layer of lab.child?[lab.pose,lab.child]:[lab.pose]){
  for(const {pt,mark} of layer.pins){
   const local=layer===lab.child?mapPoint(pt,values(opt.child,ms),{}):pt;
   const expected=mapPoint(local,v,opt);
   const rect=mark.getBoundingClientRect();
   const actual=[rect.left-origin.left,rect.top-origin.top];
   max=Math.max(max,Math.hypot(expected[0]-actual[0],expected[1]-actual[1]));
   points.push({expected:expected.map(round),actual:actual.map(round)});
  }
 }
 const opacity=+getComputedStyle(lab.pose.node).opacity;
 return {px:round(max),opacity:round(Math.abs(opacity-v.o)),points};
}
const round=x=>Math.round(x*1000)/1000;
const ok=r=>!r.error&&r.px<=1&&r.opacity<=.02;
const fmt=x=>x.toFixed(2).replace('.',',');
function resultLabel(r){
 if(r.error)return 'Нет поддержки';
 return (r.sampled?'≈ ':'')+(ok(r)?'✓ ':'! ')+(r.opacity>.02?'α '+fmt(r.opacity):fmt(r.px)+' px');
}
let labs=[],index=0,running=false,checking=false,sequence=false,sign=1,now=0,raf=0,stop=false;
const cards=methods.map(([key,id,name,color,tint])=>{
 const card=el('article','',$('stages'));
 card.style.setProperty('--c',color);card.style.setProperty('--tint',tint);
 card.innerHTML=`<div class="caption"><span>${id}</span>${name}<small class="approx"></small></div><div class="stage"></div><div class="metrics"><span></span><b></b></div>`;
 return card;
});
const rows=cases.map((scene,i)=>{
 const row=el('tr','',$('matrix'));
 const cell=el('td','',row),btn=el('button','',cell);
 btn.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small>'+scene.name;
 btn.onclick=()=>{if(!checking){choose(i);$('title').scrollIntoView({block:'start'});play(1,true)}};
 for(const m of methods)el('td','',row).textContent='—';
 return row;
});
const ua=navigator.userAgent;
const browser=ua.match(/(?:Chrome|Firefox|Edg|Version)\/[\d.]+/g)?.pop()?.replace('Version/','Safari ').replace('/',' ')||'Браузер';
$('browser').textContent=browser+' · '+navigator.platform;
const meta={version:'Motion Lab 2',ua,browser,platform:navigator.platform,dpr:devicePixelRatio};
const state=()=>cases[index];
const animations=()=>labs.flatMap(l=>l.anims);
const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function render(ms){
 $('seek').value=ms;
 $('clock').textContent=Math.round(ms)+' / '+state().duration+' мс';
 const data=labs.map(l=>measure(l,ms));
 data.forEach((v,i)=>{
  const labels=cards[i].querySelector('.metrics');
  const xy=v.points?.[0].actual;
  labels.firstChild.textContent=xy?'X '+Math.round(xy[0])+'  Y '+Math.round(xy[1]):'—';
  labels.lastChild.textContent=resultLabel(v);
  labels.lastChild.className=ok(v)?'':'bad';
 });
 return data;
}
function pause(){
 cancelAnimationFrame(raf);
 if(running)now=animations()[0]?.currentTime??now;
 for(const a of animations())a.pause();
 running=false;sequence=false;
 $('play').textContent='▶ Пуск';
}
function seek(ms,paint=true){
 now=Math.max(0,Math.min(state().duration,ms));
 for(const a of animations())a.currentTime=now;
 if(paint)render(now);
}
function choose(i,quiet=false){
 pause();
 for(const a of animations())a.cancel();
 rows[index].classList.remove('current');
 index=(i+cases.length)%cases.length;
 const scene=state();
 rows[index].classList.add('current');
 $('title').textContent=scene.name;
 $('subtitle').textContent=scene.desc;
 $('counter').textContent=(index+1)+' / '+cases.length;
 $('seek').max=scene.duration;
 labs=methods.map(([key],j)=>build(cards[j],scene,key));
 labs.forEach(drawPath);
 seek(0);
 if(!quiet){
  $('hint').textContent='Перемещайте ползунок для покадровой проверки';
  history.replaceState(null,'','#'+scene.id);
 }
}
function play(direction,restart=false,interrupt=false){
 if(checking)return;
 if(labs.some(l=>l.anims.some(a=>a.replaceState==='removed'))){const pos=now;choose(index,true);seek(pos)}
 pause();
 sign=direction;
 if(restart||(sign>0&&now>=state().duration-1)||(sign<0&&now<=0))seek(sign>0?0:state().duration);
 if(sign<0&&state().opt.kind==='arrow'&&now>404)seek(404);
 const all=animations();
 if(!all.length)return;
 const rate=sign*Number($('speed').value);
 const base=document.timeline.currentTime;
 for(const a of all){
  a.playbackRate=rate;
  a.currentTime=now;
  a.play();
  if(base!=null)a.startTime=base-now/rate;
 }
 running=true;
 sequence=interrupt;
 $('play').textContent='Ⅱ Пауза';
 $('hint').textContent=interrupt?'Вход → уход → повторный вход':sign>0?'Воспроизведение':'Обратный ход';
 raf=requestAnimationFrame(frame);
}
function frame(){
 if(!running)return;
 const duration=state().duration;
 now=Math.max(0,Math.min(duration,animations()[0].currentTime));
 render(now);
 if(sequence&&sign>0&&now>=Math.min(duration,1100)*.36){play(-1,false,true);return}
 if(sequence&&sign<0&&now<=Math.min(duration,1100)*.14){play(1);return}
 if(sign>0?now>=duration-.01:now<=.01){
  pause();seek(sign>0?duration:0);
  $('hint').textContent='Готово';
  if($('repeat').checked)play(-sign);
 }else raf=requestAnimationFrame(frame);
}

let report=null;
const controls='button:not(#run):not(#close), input, select';
function paintRow(i,records){
 records.forEach((r,j)=>{
  const cell=rows[i].cells[j+1];
  cell.textContent=resultLabel(r);cell.className=ok(r)?'ok':'bad';
  cell.title=r.error||'Наибольшая ошибка '+r.px+' px на '+r.at+' мс. Разница непрозрачности '+r.opacity;
 });
}
async function scan(){
 if(checking){stop=true;return}
 const original=index,position=now;
 pause();checking=true;stop=false;
 $('run').textContent='Остановить';
 document.querySelectorAll(controls).forEach(n=>n.disabled=true);
 $('repeat').checked=false;
 const totals=methods.map(()=>0);
 report={...meta,persist:$('persist').checked,at:new Date().toISOString(),viewport:[innerWidth,innerHeight],tolerance:{px:1,opacity:.02},complete:false,results:[]};
 for(const row of rows)for(const cell of [...row.cells].slice(1)){cell.textContent='—';cell.className='';cell.title=''}
 try{
  for(let i=0;i<cases.length&&!stop;i++){
   choose(i,true);
   const scene=state(),d=scene.duration;
   const times=new Set(Array.from({length:17},(_,j)=>d*j/16));
   for(const c of [...Object.values(scene.tracks),...Object.values(scene.opt.child||{})]){
    times.add(c.delay);times.add(c.delay+c.ms);
    for(const f of [.1,.25,.5,.75])times.add(c.delay+c.ms*f);
   }
   const frames=[...times].sort((a,b)=>a-b);
   frames.push(...[.91,.54,.23,0,.33,.15,.65,1].map(f=>d*f));
   const records=labs.map(l=>({method:l.method,px:0,opacity:0,at:0,sampled:l.sampled,frames:[]}));
   $('hint').textContent='Проверяем '+(i+1)+' из '+cases.length;
   $('summary').textContent='Идёт проверка · '+scene.name;
   function record(ms,phase){
    const data=render(ms);
    data.forEach((v,j)=>{
     const r=records[j];
     if(v.error){r.error=v.error;return}
     if(v.px>r.px){r.px=v.px;r.at=round(ms)}
     r.opacity=Math.max(r.opacity,v.opacity);
     r.frames.push({phase,ms:round(ms),...v});
    });
   }
   // Run natively before any seeking. Read again after the browser presents the final frame.
   await tick();
   const all=animations();
   for(const card of cards){card.querySelector('.metrics span').textContent='Воспроизведение';card.querySelector('.metrics b').textContent=''}
   const start=document.timeline.currentTime;
   for(const a of all){a.play();if(start!=null)a.startTime=start}
   while(!stop&&all.some(a=>a.playState!=='finished')){
    await tick();
    if(document.timeline.currentTime-start>d+3000)throw Error('Тайм-аут воспроизведения');
    const ms=Math.min(d,all[0].currentTime);
    $('seek').value=ms;
    $('clock').textContent=Math.round(ms)+' / '+d+' мс';
   }
   if(stop)break;
   record(d,'finish');
   await tick();await tick();
   record(d,'two-frames-later');
   labs.forEach((l,j)=>records[j].states=l.anims.map(a=>a.replaceState));
   for(const a of all)a.pause();
   for(const ms of frames){
    if(stop)break;
    seek(ms,false);
    await tick();
    record(ms,'seek');
   }
   if(stop)break;
   records.forEach((r,j)=>{if(ok(r))totals[j]++});
   report.results.push({id:scene.id,methods:records});
   paintRow(i,records);
  }
  report.complete=report.results.length===cases.length;
  const count=report.results.length;
  $('summary').textContent=(report.complete?'В допуске':'Остановлено. В допуске')+' · '+methods.map((m,i)=>m[2]+' '+totals[i]+'/'+count).join('   ·   ');
 }catch(e){report.error=e.message;$('summary').textContent='Ошибка проверки. '+e.message;console.error(e)}
 finally{
  checking=false;
  document.querySelectorAll(controls).forEach(n=>n.disabled=false);
  $('run').textContent='Проверить все';
  choose(original,true);seek(position);
  $('hint').textContent=report.complete?'Готово · ≈ означает расчёт составных кадров':'Проверка прервана';
 }
 return report;
}
function currentReport(){
 return report||{...meta,persist:$('persist').checked,scene:state().id,time:now,complete:false,frame:labs.map(l=>({method:l.method,...measure(l,now)}))};
}
function summary(){
 if(!report)return JSON.stringify(currentReport());
 return ['Tildify Motion Lab 2 | persist='+report.persist,ua,report.at+' '+report.viewport.join('x')+' '+(report.complete?'complete':'partial'),
 'Max error (px) | vars / transform / individual / add | ~ sampled | ! outside tolerance',
 ...report.results.map(row=>row.id+' '+row.methods.map(v=>(ok(v)?'':'!')+(v.sampled?'~':'')+(v.error||v.px+(v.opacity>.02?' alpha='+v.opacity:''))).join(' / '))].join('\n');
}
$('run').onclick=scan;
$('back').onclick=()=>choose(index-1);
$('next').onclick=()=>choose(index+1);
$('play').onclick=()=>{if(running)pause();else play(1)};
$('reverse').onclick=()=>play(-1);
$('interrupt').onclick=()=>play(1,true,true);
$('seek').oninput=e=>{pause();seek(+e.target.value);$('hint').textContent='Ручная проверка'};
$('speed').onchange=()=>{if(running)play(sign,false,sequence)};
$('persist').onchange=()=>{
 report=null;
 for(const row of rows)for(const cell of [...row.cells].slice(1)){cell.textContent='—';cell.className='';cell.title=''}
 $('summary').textContent='Настройки №8 изменились. Запустите проверку, чтобы обновить таблицу.';
 choose(index);
};
$('trace').onchange=()=>$('stages').classList.toggle('no-trace',!$('trace').checked);
$('repeat').onchange=()=>{if($('repeat').checked){$('hover').checked=false;play(1,true)}};
$('hover').onchange=()=>{pause();seek(0);$('repeat').checked=false;$('hint').textContent=$('hover').checked?'Наведите на любую из четырёх областей':''};
$('stages').onpointerenter=()=>{if($('hover').checked&&!checking)play(1)};
$('stages').onpointerleave=()=>{if($('hover').checked&&!checking&& (running||now>0))play(-1)};
$('copy').onclick=async()=>{
 const txt=summary();
 try{await navigator.clipboard.writeText(txt);$('hint').textContent=report?'Отчёт скопирован':'Скопированы данные текущего кадра'}
 catch{$('raw').value=txt;$('manual').showModal();$('raw').select()}
};
$('close').onclick=()=>$('manual').close();
$('download').onclick=()=>{
 const link=document.createElement('a');
 link.download='tildify-motion-'+Date.now()+'.json';
 link.href=URL.createObjectURL(new Blob([JSON.stringify(currentReport())],{type:'application/json'}));
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
const fromURL=()=>Math.max(0,cases.findIndex(c=>c.id===location.hash.slice(1)));
window.addEventListener('hashchange',()=>{if(!checking)choose(fromURL())});
window.addEventListener('resize',()=>labs.forEach(drawPath));
choose(fromURL());
window.motionLab={scan,get report(){return report},get busy(){return checking}};
