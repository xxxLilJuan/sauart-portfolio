// Scrolling cues a sequence once. The clock, not wheel distance, drives it.
let playing=null;
export function stageClock(track,stage,duration,queue,skip){
  let start=null,finished=false,previousTop;
  const short=matchMedia('(max-height:520px), (prefers-reduced-motion:reduce)');
  function hold(event){
    if(event.cancelable && !event.ctrlKey && (event.touches?.length??1)===1)event.preventDefault();
  }
  function finish(){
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
      if(!fromAbove || offset < -rect.height){
        finished=true;
        return 1;
      }
      playing=finish;
      window.addEventListener('wheel',hold,{passive:false});
      window.addEventListener('touchmove',hold,{passive:false});
      // Release input even if a renderer fails or the tab is suspended.
      setTimeout(()=>{if(playing===finish)finish();},duration+500);
      start=performance.now();
    }
    if(Math.abs(offset)>1)scrollBy({top:offset,behavior:'instant'});
    const progress=(performance.now()-start)/duration;
    if(progress>=1){finish();return 1;}
    queue();
    return progress;
  };
}
