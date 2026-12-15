import {stageClock} from './stage-clock.js';
import {blockout} from './blockout.js';
import {element,reducedMotion} from "./media.js";

import {assembly} from "./assembly.js";

const mix=(a,b,t)=>a+(b-a)*t;
function smooth(x){
  const u=Math.min(1,Math.max(0,x));
  return u*u*(3-2*u);
}

export function modelingIntro(heading,items,skip){
  const cards=items.map(item=>item.card);
  const build=items.map(item=>assembly(item,true));
  const track=element("div","model-track");
  const stage=element("div","model-stage");
  const toolbar=element("div","model-toolbar");
  const mode=element("span");
  const action=element("span");
  const canvas=element("canvas");
  const windows=element("div","model-windows");
  const footer=element("div","model-footer");
  const legend=element("div","model-legend");
  canvas.ariaHidden="true";
  const logo=element("img");
  logo.src="./assets/software/blender.svg";
  logo.alt="Blender";
  toolbar.append(logo,heading,mode);
  legend.ariaHidden="true";
  footer.append(action,element("span","","Knight  /  Sword"));
  windows.append(...cards);
  stage.append(toolbar,canvas,legend,windows,footer);
  track.append(stage);
  const ctx=canvas.getContext("2d");
  const clock=stageClock(track,stage,5250,queue,skip);
  let queued=false,active=false,last=-1;
  function draw(){
    queued=false;
    const p=ctx?clock():1;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h){
      last=-1;
      windows.inert=false;
      cards.forEach(card=>card.style.clipPath="none");
      build.forEach(run=>run(1,false));
      windows.style.opacity=1;
      windows.style.clipPath="none";
      mode.textContent="Material Preview";
      action.textContent="Explore 3D";
      return;
    }
    if(p===last) return;
    last=p;
    const split=smooth((p-.24)/.19), open=smooth((p-.70)/.105);
    build.forEach(run=>run((p-.70)/.21,active));
    windows.classList.toggle("sculpting",p<.87);
    windows.style.setProperty("--finish",smooth((p-.85)/.09));
    const edit=p>.1 && p<.86;
    mode.textContent=edit?"Edit Mode":p<.1?"Object Mode":"Material Preview";
    action.textContent=p<.1?"Scroll to model ↓":p<.18?"Ctrl R  /  Loop Cut":p<.27?"E  /  Extrude":p<.39?"P  /  Separate":p<.70?"E  /  Extrude Faces":p<.84?"Mesh Preview":p<.87?"Solid View":"Drag to orbit · Explore 3D";
    legend.textContent=p<.1?"User Perspective\n(1) Collection  |  Cube":edit?"Edit Mode  |  Cube":"";
    legend.style.opacity=1-split;
    windows.inert=p<.9;
    windows.style.opacity=open>0?1:0;
    cards.forEach(card=>card.style.clipPath=open===1?"none":"inset(0 0 "+(100-open*100)+"% 0)");
    
    if(!ctx) return;
    const ratio=Math.min(2,devicePixelRatio);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);
      canvas.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,h);
    const r=Math.min(w*.17,h*.185,155);
    const turn=smooth((p-.08)/.33);
    const yaw=.71*(1-turn), pitch=.43*(1-turn);
    const orange="#ff983b";
    function path(points,color,fill,width=1,closed=true){
      ctx.beginPath();
      for(const [x,y] of points) ctx.lineTo(x,y);
      if(closed) ctx.closePath();
      if(fill){ctx.fillStyle=fill;ctx.fill();}
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    function dot(x,y,size,color){
      ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    // Orthographic orbit around the selected mesh. The work plane retains
    // a little pitch until the two front faces are ready to become windows.
    function project(x,y,z,tilt=pitch){
      const depth=z*Math.cos(yaw)-x*Math.sin(yaw);
      return [w/2+x*Math.cos(yaw)+z*Math.sin(yaw),h/2-y*Math.cos(tilt)+depth*Math.sin(tilt)];
    }
    const grid=(x,z)=>project(x,0,z,Math.max(.24,pitch));
    ctx.globalAlpha=1-.86*split;
    for(let i=-50;i<=50;i++){
      const v=i*r*.55, end=r*34;
      const color=i%5?"#ffffff12":"#ffffff23";
      path([grid(v,-end),grid(v,end)],i?color:"#638e58",null,1,false);
      path([grid(-end,v),grid(end,v)],i?color:"#ac5255",null,1,false);
    }
    ctx.globalAlpha=1-split;
    const ax=w-46,ay=46;
    for(const [letter,dx,dy,color] of [["X",25,-9,"#f46b79"],["Y",-20,-15,"#a8d968"],["Z",0,25,"#70a4fa"]]){
      path([[ax,ay],[ax+dx,ay-dy]],color,null,2,false);
      dot(ax+dx,ay-dy,8,color);
      ctx.fillStyle="#1d2024";ctx.font="bold 10px sans-serif";ctx.textAlign="center";
      ctx.fillText(letter,ax+dx,ay-dy+3);
    }
    ctx.globalAlpha=1;
    const bounds=canvas.getBoundingClientRect();
    if(p>=.805) return;
    const extend=smooth((p-.16)/.12);
    const cut=smooth((p-.1)/.07);
    const stacked=windows.clientWidth<cards[0].offsetWidth*1.5;
    const length=mix(r,Math.min(stacked?h*.36:w*.38,r*2.7),extend);
    const depth=r*(1-turn*.92);
    for(let i=0;i<2;i++){
      const box=cards[i].querySelector(".project-frame").getBoundingClientRect();
      const cx=box.left-bounds.left+box.width/2-w/2;
      const cy=h/2-box.top+bounds.top-box.height/2;
      const size=Math.min(box.width,box.height)*.91;
      if(split===1){
        ctx.save();
        ctx.beginPath();
        const cutY=cards[i].getBoundingClientRect().top-bounds.top+cards[i].offsetHeight*open;
        ctx.rect(0,cutY,w,h);
        ctx.clip();
        blockout(ctx,path,dot,cx+w/2,h/2-cy,size,!i,(p-.43)/.27);
        ctx.restore();
        if(open>0)path([[box.left-bounds.left,cutY],[box.right-bounds.left,cutY]],orange,null,1.3,false);
        continue;
      }
      const half=size*mix(.065,i?.03:.07,split);
      const vertical=size*(i?.05:.065);
      const left=mix(stacked?-r:i?0:-length,cx-half,split);
      const right=mix(stacked?r:i?length:0,cx+half,split);
      const high=mix(stacked?(i?0:length):r,cy+vertical,split);
      const low=mix(stacked?(i?-length:0):-r,cy-vertical,split);
      const face=(z,inset=0)=>[[left+inset,high-inset],[right-inset,high-inset],[right-inset,low+inset],[left+inset,low+inset]].map(([x,y])=>project(x,y,z));
      const a=face(depth),b=face(-depth);
      const edge=edit?"#18191b":orange;
      const side=(j,k,color)=>path([a[j],a[k],b[k],b[j]],edge,color,1.3);
      if(!stacked||!i||split) side(0,1,"#bdbec1");
      if(stacked||!i||split) side(3,0,"#626569");
      path(a,orange,edit?"#98918b":"#919397",1.5);
      if(!split){
        const j=stacked?(i?0:2):(i?3:1);
        path([a[j],a[(j+1)%4]],cut?orange:"#919397",null,2,false);
      }
      if(edit){
        const connect=stacked?[[0,3],[1,2]]:[[0,1],[3,2]];
        const ring=connect.map(([j,k])=>a[j].map((v,d)=>mix(v,a[k][d],i?1-r/length:r/length)));
        if(extend>0 && split<1) path(ring,"#323338",null,1.4,false);
        a.forEach(v=>dot(...v,3,orange));
      }
    }
    if(!edit && p<.1){
      // Hide the internal split until the loop-cut step.
      const corners=[[-r,r],[r,r],[r,-r],[-r,-r]].map(([x,y])=>project(x,y,r));
      const back=project(-r,r,-r), far=project(r,r,-r);
      path([back,far,corners[1],corners[0]],orange,"#bdbec1",1.5);
      path([back,corners[0],corners[3],project(-r,-r,-r)],orange,"#626569",1.5);
      path(corners,orange,"#919397",1.5);
      dot(w/2,h/2,5,"#232427");dot(w/2,h/2,3,orange);
    }
    ctx.globalAlpha=1;
  }
  function queue(){
    if(!queued){queued=true;requestAnimationFrame(draw);}
  }
  new IntersectionObserver(([entry])=>{active=entry.isIntersecting;if(active){last=-1;queue();}},{rootMargin:'500px'}).observe(track);
  const resize=new ResizeObserver(()=>{last=-1;queue();});
  resize.observe(stage);
  resize.observe(windows);
  window.addEventListener("scroll",()=>{if(active)queue();},{passive:true});
  reducedMotion.addEventListener("change",()=>{last=-1;queue();});
  return track;
}
