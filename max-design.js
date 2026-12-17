/* MAX DESIGN | Progressive enhancement. Never intercept page scrolling. */
(()=>{
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const compact=matchMedia('(max-width:1030px), (max-height:540px) and (orientation:landscape)');
 const q=(s,el=document)=>el.querySelector(s),all=(s,el=document)=>[...el.querySelectorAll(s)];
 if(!reduced.matches&&'IntersectionObserver' in window){
   const io=new IntersectionObserver(entries=>{
     for(const e of entries) if(e.isIntersecting){
       io.unobserve(e.target);
       if(e.boundingClientRect.top>0)e.target.classList.add('md-enter');
     }
   },{rootMargin:'0px 0px -4% 0px'});
   all('.md-case,.md-cap,.project-list article,main .section-head,main .chunk h2,main .engage-section h2,main .case-card').forEach(el=>io.observe(el));
 }
 const tour=q('.md-tour');
 if(!tour)return;
 const header=q('#navbar'),menu=q('#mobileMenu'),toggle=q('#menuToggle'),close=q('#menuClose');
 const sticky=()=>header.classList.toggle('md-fixed',scrollY>50);
 sticky();addEventListener('scroll',sticky,{passive:true});
 const sync=()=>{toggle.setAttribute('aria-expanded',String(menu.classList.contains('open')))};
 toggle.addEventListener('click',()=>{sync();close.focus({preventScroll:true})});
 close.addEventListener('click',()=>{sync();toggle.focus({preventScroll:true})});
 menu.addEventListener('click',sync);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open'))close.click()});
 document.addEventListener('click',e=>{if(menu.classList.contains('open')&&!menu.contains(e.target)&&!toggle.contains(e.target))close.click()});
 const rooms=[[35,"Гостиная","Светлая гостиная с деревянной перегородкой и рабочим местом у окна",73,38],[43,"Кухня","Кухня с витриной и круглым обеденным столом",68,81],[52,"Спальня","Спальня с мягким изголовьем и письменным столом",24,38],[57,"Ванная","Ванная с подвесной тумбой и вертикальными рейками",17,81]], canvas=q('.md-backdrop'),name=q('#md-room'),meter=q('.md-meter i'),map=q('.md-map'),mapOpen=q('.md-map-open'),play=q('.md-play');
 let current=0,request=0,timer,progress,seen=true,paused=reduced.matches||!!navigator.connection?.saveData;
 const focus=q('.md-focus'),zoom=q('.md-zoom'),stage=q('.md-stage'),duration=7600;
 const details=[
   'Деревянная перегородка отделяет рабочее место у окна.',
   'Витрина и круглый стол в обеденной зоне.',
   'Мягкое изголовье кровати и компактный письменный стол.',
   'Подвесная тумба оставляет пол свободным для уборки.'
 ];
 const canRun=()=>!paused&&!document.hidden&&seen&&!map.open&&!focus.open;
 function schedule(){
   clearTimeout(timer);
   progress?.cancel();
   if(canRun()){
     const track=q('.md-thumbs [aria-pressed="true"] i');
     if(!reduced.matches)progress=track.animate?.([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration,fill:'forwards'});
     timer=setTimeout(()=>go(current+1,false),duration);
   }
   play.title=paused?'Включить смену комнат':'Приостановить смену комнат';
   play.setAttribute('aria-label',play.title);
   name.setAttribute('aria-live',paused?'polite':'off');
 }
 function detail(){
   stage.replaceChildren(q('.md-plane:last-child img',canvas).cloneNode());
   q('#md-view-name').textContent=rooms[current][1];
   q('#md-detail').textContent=details[current];
   if(!reduced.matches)stage.firstChild.animate?.([{opacity:.65},{opacity:1}],{duration:220});
 }
 function select(){
   all('button[data-room]',tour).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.room===current)));
   q('.md-now').textContent='0'+(current+1);
   meter.style.transform='scaleX('+((current+1)/rooms.length)+')';
   zoom.setAttribute('aria-label','Рассмотреть комнату — '+rooms[current][1]);
   if(focus.open)detail();
 }
 function loadImage(img,src){
   if(img.decode){img.src=src;return img.decode()}
   return new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=src});
 }
 async function go(index,manual=true){
   const id=++request,next=(index+rooms.length)%rooms.length;
   if(manual)paused=true;
   clearTimeout(timer);
   progress?.cancel();
   const fromMap=map.open;
   if(next===current){if(fromMap)map.close();schedule();return}
   const [page,label,alt]=rooms[next],img=new Image(),plane=document.createElement('div');
   img.alt=alt;
   try{await loadImage(img,'/projects/alexey-apartment-52m/media/page-'+page+'.webp')}catch{
     if(id!==request)return;
     try{await loadImage(img,q('.md-thumbs [data-room="'+next+'"] img').src)}
     catch{if(id===request){paused=true;schedule()}return}
   }
   if(id!==request||(!manual&&!canRun())||fromMap&&!map.open)return;
   if(fromMap)map.close();
   const old=canvas.lastElementChild;
   for(const n of [...canvas.children])if(n!==old)n.remove();
   old.getAnimations?.().forEach(a=>a.finish());
   plane.className='md-plane';plane.append(img);canvas.append(plane);
   const direction=index<current?-1:1;
   current=next;name.textContent=label;select();
   if(!reduced.matches&&plane.animate&&!focus.open){
     const start={opacity:0};
     if(!compact.matches)start.transform='translateX('+(direction*.85)+'%)';
     const fade=plane.animate([start,{opacity:1,transform:'none'}],{duration:compact.matches?310:590,easing:'cubic-bezier(.24,.65,.28,1)'});
     fade.onfinish=fade.oncancel=()=>old.remove();
     name.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:330});
   }else old.remove();
   schedule();
 }
 all('.md-thumbs button').forEach(b=>b.append(document.createElement('i')));
 all('button[data-room]',tour).forEach(b=>b.addEventListener('click',()=>go(+b.dataset.room)));
 all('[data-step]',tour).forEach(b=>b.addEventListener('click',()=>go(current+ +b.dataset.step)));
 play.addEventListener('click',()=>{request++;paused=!paused;schedule()});
 if(focus.showModal){
   const inspect=()=>{request++;paused=true;detail();focus.showModal();schedule()};
   zoom.addEventListener('click',inspect);
   canvas.addEventListener('click',inspect);
   q('.md-exit').addEventListener('click',()=>focus.close());
   focus.addEventListener('close',()=>{request++;stage.replaceChildren();schedule()});
   focus.addEventListener('click',e=>{if(e.target===focus||e.target===stage)focus.close()});
 }else zoom.remove();

 if(map.showModal){
   mapOpen.addEventListener('click',()=>{request++;map.showModal();schedule()});
   q('.md-map-head button').addEventListener('click',()=>map.close());
   map.addEventListener('close',()=>{request++;schedule()});
   map.addEventListener('click',e=>{if(e.target===map){const b=map.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)map.close()}});
 }else mapOpen.remove();
 tour.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||map.open)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(current+(e.key==='ArrowRight'?1:-1))}
 });
 let touch;
 tour.addEventListener('touchstart',e=>{touch=e.touches.length===1&&!map.open?e.touches[0]:null},{passive:true});
 tour.addEventListener('touchend',e=>{
   if(!touch)return;
   let dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
   touch=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.65)go(current+(dx<0?1:-1));
 },{passive:true});
 document.addEventListener('visibilitychange',schedule);
 if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{seen=e.isIntersecting;schedule()},{threshold:.15}).observe(tour);

 reduced.addEventListener?.('change',()=>{if(reduced.matches)paused=true;schedule()});
 tour.addEventListener('focusin',e=>{if(e.target!==play&&e.target.matches(':focus-visible')){paused=true;schedule()}});
 tour.classList.add('md-ready');select();schedule();
})();
