import {stageClock} from './stage-clock.js';
import {element,reducedMotion} from './media.js';
import {assembly,clamp,ease} from './assembly.js';

export function arenaIntro(items,skip){
  const track=element('section','arena-track');
  const stage=element('div','arena-stage');
  const header=element('header');
  const label=element('span');
  header.append(element('h4','','SavorSphere'),label);
  const orbit=element('div','arena-orbit');
  const nav=element('div','arena-nav');
  const prev=element('button','','←'), next=element('button','','→');
  prev.ariaLabel='Previous arena';
  next.ariaLabel='Next arena';
  const counter=element('span');
  const pause=element('button','arena-pause','Pause');
  nav.append(prev,counter,pause,next);
  stage.append(header,orbit,nav);
  track.append(stage);
  const short=matchMedia('(max-height:520px)');
  const panels=items.map((item,i)=>{
    const panel=element('div','arena-panel');
    const select=element('button','arena-select');
    select.ariaLabel='View '+item.project.title;
    select.onclick=()=>move(i-current);
    panel.append(item.card,select);
    orbit.append(panel);
    return {panel,card:item.card,select,assemble:assembly(item)};
  });
  let active=false,queued=false,current=2,complete=false,position=2,target=2;
  let previousTime=0;
  let timer,paused=false,inView=false;
  // A slow, bounded camera sweep stays inside each authored orbit.
  let sweepFrame=0,sweepTime=0,lastSweep=0;
  function sweep(now){
    sweepFrame=0;
    if(!complete || !inView || paused || reducedMotion.matches || short.matches || document.hidden)return;
    if(now-lastSweep<50){sweepFrame=requestAnimationFrame(sweep);return;}
    lastSweep=now;
    const viewer=items[current].card.querySelector('.is-ready model-viewer');
    if(viewer && Math.abs(position-target)<.015){
      const theta=items[current].project.modelView.theta;
      const yaw=theta+5*Math.sin((now-sweepTime)*Math.PI*2/8200);
      viewer.cameraOrbit=yaw+'deg '+items[current].project.modelView.phi+'deg '+items[current].project.modelView.radius+'m';
    }
    sweepFrame=requestAnimationFrame(sweep);
  }
  function schedule(){
    clearTimeout(timer);
    if(complete && inView && !paused && !short.matches && !reducedMotion.matches && !document.hidden){
      sweepTime=performance.now();
      if(!sweepFrame)sweepFrame=requestAnimationFrame(sweep);
      timer=setTimeout(()=>move(1,true),8200);
    }
  }
  function setPaused(value){
    paused=value;
    pause.textContent=paused?'Play':'Pause';
    schedule();
  }
  pause.onclick=()=>setPaused(!paused);
  orbit.addEventListener('pointerdown',()=>{if(complete)setPaused(true);});
  orbit.addEventListener('wheel',event=>{if(complete && (event.ctrlKey||event.shiftKey))setPaused(true);},{capture:true,passive:true});
  orbit.addEventListener('focusin',()=>setPaused(true));
  document.addEventListener('visibilitychange',schedule);
  new IntersectionObserver(([entry])=>{
    inView=entry.intersectionRatio>.55;
    schedule();
  },{threshold:[0,.55]}).observe(stage);
  function move(delta,automatic=false){
    if(!complete)return;
    if(!automatic)setPaused(true);
    target+=delta===2?-1:delta===-2?1:delta;
    schedule();
    queue();
  }
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  const clock=stageClock(track,stage,8400,queue,skip);
  function draw(now){
    queued=false;
    const rect=track.getBoundingClientRect();
    const playback=clock();
    const simple=reducedMotion.matches||short.matches;
    pause.hidden=simple;
    if(!rect.height)return;
    const p=simple?3:3*playback;
    const done=p>=2.78;
    if(!done){
      position=ease((p-.79)/.26)+ease((p-1.79)/.26);
      target=2;
    }else if(!complete) position=target=2;
    else if(Math.abs(target-position)>.001 && !simple){
      position+=(target-position)*(1-Math.exp(-Math.min(now-previousTime,48)/245));
      queue();
    }else position=target;
    previousTime=now;
    const changed=complete!==done;
    complete=done;
    if(changed)schedule();
    current=(Math.round(position)%3+3)%3;
    nav.inert=!done;
    nav.style.opacity=done?1:0;
    label.textContent=done?'Explore arenas':p%1>.74?'Scene complete':'Building scene';
    counter.textContent='0'+(current+1)+' / 03';
    const radius=orbit.clientWidth*.53;
    panels.forEach(({panel,card,select,assemble},i)=>{
      const step=p-i;
      const progress=simple?1:clamp((step-.05)/.64);
      const angle=(i-position)*Math.PI*2/3;
      const depth=(1-Math.cos(angle))/2;
      const lit=Math.sin(Math.PI*clamp((step-.69)/.17));
      const visible=i===0||done?1:ease((step+.17)/.2);
      const focus=i===current;
      const usable=focus && done;
      panel.style.transform='translate3d('+Math.sin(angle)*radius+'px,0,'+(-depth*radius*.68)+'px) rotateY('+(-Math.sin(angle)*36)+'deg)';
      panel.style.zIndex=String(Math.round(100-depth*90));
      panel.style.opacity=visible*(1-depth*.48);
      panel.style.setProperty('--flash',lit);
      panel.style.setProperty('--built',ease((progress-.88)/.12));
      panel.style.setProperty('--reveal',ease((progress-.7)/.28));
      panel.style.setProperty('--sky',ease((progress-.22)/.46));
      panel.style.setProperty('--clouds',ease((progress-.42)/.43));
      panel.style.setProperty('--objects',ease((progress-.02)/.14));
      card.inert=!usable;
      select.hidden=!done||focus;
      panel.classList.toggle('building',!usable);
      assemble(progress,!simple && active && step> -.72);
    });
  }
  function queue(){
    if(!queued){queued=true;requestAnimationFrame(draw);}
  }
  new IntersectionObserver(([entry])=>{active=entry.isIntersecting;if(active)queue();},{rootMargin:'450px'}).observe(track);
  new ResizeObserver(queue).observe(stage);
  window.addEventListener('scroll',()=>{if(active)queue();},{passive:true});
  reducedMotion.addEventListener('change',queue);
  short.addEventListener('change',queue);
  return track;
}
