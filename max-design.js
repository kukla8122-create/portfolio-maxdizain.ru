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
 let current=0,request=0,timer,seen=true,pan,paused=reduced.matches||!!navigator.connection?.saveData;
 const ease='cubic-bezier(.23,.77,.22,1)';
 function drift(){
   pan?.cancel();
   const layer=q('.md-plane:last-child img',canvas);
   if(!compact.matches&&!reduced.matches&&layer.animate&&!paused)pan=layer.animate([{transform:'scale(1.086)'},{transform:'scale(1)'}],{duration:9500,easing:'cubic-bezier(.1,.45,.4,1)',fill:'both'});
 }
 function schedule(){
   clearTimeout(timer);
   const run=!paused&&!document.hidden&&seen&&!map.open;
   if(run){if(pan?.playState==="paused")pan.play();timer=setTimeout(()=>go(current+1,false),8400)}else pan?.pause();
   play.setAttribute('aria-label',paused?'Включить смену комнат':'Приостановить смену комнат');
   play.title=play.getAttribute('aria-label');
   name.setAttribute('aria-live',paused?'polite':'off');
 }
 function select(){
   all('[data-room]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.room===current)));
   q('.md-now').textContent='0'+(current+1);
   meter.style.transform='scaleX('+((current+1)/rooms.length)+')';
 }
 async function go(index,manual=true){
   const id=++request;
   if(manual)paused=true;
   clearTimeout(timer);
   const next=(index+rooms.length)%rooms.length;
   const fromMap=map.open;
   if(next===current){if(fromMap)map.close();schedule();return}
   const [page,label,alt]=rooms[next],img=new Image(),plane=document.createElement('div');
   img.alt=alt; img.src='/projects/alexey-apartment-52m/media/page-'+page+'.webp';
   try{await img.decode()}catch{
     if(id!==request)return;
     img.src=q('.md-thumbs [data-room="'+next+'"] img').src;
     try{await img.decode()}catch{paused=true;schedule();return}
   }
   if(id!==request)return;
   if(fromMap)map.close();
   const old=canvas.lastElementChild;
   for(const n of [...canvas.children])if(n!==old)n.remove();
   old.getAnimations?.().forEach(a=>a.finish());
   pan?.pause();
   plane.className='md-plane';plane.append(img);canvas.append(plane);
   current=next;name.textContent=label;select();
   if(!reduced.matches&&plane.animate&&compact.matches){
     const fade=plane.animate([{opacity:0},{opacity:1}],{duration:370,easing:'ease-in-out'});
     fade.onfinish=()=>old.remove();
   }else if(!reduced.matches&&plane.animate){
     const edge=fromMap?'inset(40% 36% 40% 36%)':index<Number(old.dataset.room)?'inset(0 100% 0 0)':'inset(0 0 0 100%)';
     const anim=plane.animate([{clipPath:edge},{clipPath:'inset(0 0 0 0)'}],{duration:1050,easing:ease});
     anim.onfinish=()=>old.remove();
     img.animate([{transform:'scale(1.1)'},{transform:'scale(1)'}],{duration:1550,easing:ease});
     name.animate([{opacity:0,transform:'translateY(35%)'},{opacity:1,transform:'none'}],{duration:800,easing:ease});
   }else old.remove();
   plane.dataset.room=String(current);
   if(!compact.matches&&!paused&&!reduced.matches&&plane.animate)pan=plane.animate([{transform:'scale(1.055)'},{transform:'scale(1)'}],{duration:8500,easing:'ease-out',fill:'both'});
   else pan=null;
   schedule();
 }
 all('[data-room]').forEach(b=>b.addEventListener('click',()=>go(+b.dataset.room)));
 all('[data-step]').forEach(b=>b.addEventListener('click',()=>go(current+ +b.dataset.step)));
 play.addEventListener('click',()=>{request++;paused=!paused;if(!paused&&!pan)drift();schedule()});
 if(map.showModal){
   mapOpen.addEventListener('click',()=>{map.showModal();schedule()});
   q('.md-map-head button').addEventListener('click',()=>map.close());
   map.addEventListener('close',schedule);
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
 compact.addEventListener?.('change',()=>{pan?.cancel();pan=null;if(!compact.matches&&!paused)drift()});
 reduced.addEventListener?.('change',()=>{if(reduced.matches){paused=true;pan?.cancel();pan=null;schedule()}});
 tour.addEventListener('focusin',e=>{if(e.target!==play&&e.target.matches(':focus-visible')){paused=true;schedule()}});
 tour.classList.add('md-ready');q('.md-plane').dataset.room='0';select();drift();schedule();
})();