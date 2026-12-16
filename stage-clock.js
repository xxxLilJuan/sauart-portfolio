// Scrolling cues a sequence once. The clock, not wheel distance, drives it.
let playing=null;
export function stageClock(track,stage,duration,queue,skip){
  let start=null,finished=false,previousTop;
  const short=matchMedia('(max-height:520px), (prefers-reduced-motion:reduce)');
  track.classList.add('sequence-pending');
  function hold(event){
    if(event.deltaY<0){finish();return;}
    if(event.cancelable && !event.ctrlKey && (event.touches?.length??1)===1)event.preventDefault();
  }
  function finish(){
    // Keep only the distance already travelled inside the sticky section.
    // The following content comes up to meet it without moving the viewport.
    const top=parseFloat(getComputedStyle(stage).top)||0;
    const distance=Math.max(0,top-track.getBoundingClientRect().top);
    track.style.setProperty('--coast',Math.min(distance,innerHeight)+'px');
    track.classList.remove('sequence-pending');
    if(playing===finish) playing=null;
    window.removeEventListener('wheel',hold);
    window.removeEventListener('touchmove',hold);
    finished=true;
    queue();
  }
  document.addEventListener('click',event=>{
    if(playing===finish && event.target.closest('a[href^="#"],.filters button')) finish();
  });
  window.addEventListener('keydown',event=>{
    if(playing===finish && event.key==='Escape') finish();
  });
  short.addEventListener('change',queue);
  return ()=>{
    const rect=track.getBoundingClientRect();
    const offset=rect.top-(parseFloat(getComputedStyle(stage).top)||0);
    const fromAbove=previousTop===undefined?offset>-rect.height*.25:previousTop>0;
    previousTop=offset;
    if(!rect.height || short.matches || skip()){
      if(playing===finish)finish();
      return 1;
    }
    if(finished)return 1;
    if(playing && playing!==finish)return 0;
    if(start===null){
      if(offset>1)return 0;
      if(!fromAbove || offset < -innerHeight){
        finish();
        return 1;
      }
      playing=finish;
      window.addEventListener('wheel',hold,{passive:false});
      window.addEventListener('touchmove',hold,{passive:false});
      // Release input even if a renderer fails or the tab is suspended.
      setTimeout(()=>{if(playing===finish)finish();},duration+500);
      start=performance.now();
    }
    if(offset>2){finish();return 1;}
    const progress=(performance.now()-start)/duration;
    if(progress>=1){finish();return 1;}
    queue();
    return progress;
  };
}
