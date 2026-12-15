// Rectangular face extrusions, in units of one hundredth of the final model.
// Each new segment starts on the end face of its parent.
export function blockout(ctx,path,dot,x,y,size,knight,time){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size/100,size/100);
  const stroke=115/size;
  function extrude(cx,cy,width,height,depth,start,duration,along='y'){
    if(time<start)return;
    const t=Math.min(1,(time-start)/duration);
    const f=t*t*(3-2*t);
    const w=width*(along==='x'?f:1),h=height*(along==='y'?f:1);
    const l=cx-(along==='y'?w/2:0),top=cy-(along==='x'?h/2:0);
    const r=l+w,b=top+h;
    const dx=-depth*.26,dy=-depth*.16;
    const edge=t<1?'#ffa142':'#26292c';
    const side=Math.min(l,r),upper=Math.min(top,b);
    const lower=Math.max(top,b),right=Math.max(l,r);
    path([[side,upper],[side+dx,upper+dy],[right+dx,upper+dy],[right,upper]],edge,'#d0d1d2',stroke);
    path([[side,upper],[side+dx,upper+dy],[side+dx,lower+dy],[side,lower]],edge,'#66696e',stroke);
    path([[l,top],[r,top],[r,b],[l,b]],edge,t<1?'#b49d86':'#96999c',stroke);
    if(t<1){
      const ends=along==='x'?[[r,top],[r,b]]:[[l,b],[r,b]];
      for(const point of ends)dot(...point,stroke*2,'#ffac53');
    }
  }
  if(knight){
    extrude(0,-6,14,13,11,-1,.1);
    extrude(0,-6,19,-13,13,0,.14);
    extrude(0,-19,23,-9,12,.13,.11);
    extrude(0,-28,8,-5,7,.25,.07);
    extrude(0,-33,12,-13,11,.32,.11);
    extrude(0,-46,8,-3,7,.43,.06);
    extrude(0,7,19,6,12,.17,.1);
    for(const s of [-1,1]){
      extrude(s*11.5,-24,s*8,12,10,.26,.12,'x');
      extrude(s*19.5,-23,s*11,7,7,.38,.12,'x');
      extrude(s*30.5,-22,s*11,6,6,.5,.1,'x');
      extrude(s*41.5,-21,s*7,4,5,.6,.1,'x');
      extrude(s*5,13,9,13,9,.33,.15);
      extrude(s*5,26,7,14,7,.48,.12);
      extrude(s*5,40,8,7,10,.6,.1);
      extrude(s*9,8,5,14,4,.72,.1);
    }
    extrude(0,-41,13,3,3,.83,.09);
  }else{
    extrude(0,-5,6,10,5,-1,.1);
    extrude(0,-5,5,-16,4,0,.14);
    extrude(0,-21,6,-5,5,.14,.08);
    for(const s of [-1,1]){
      extrude(3*s,-24,9*s,3,3,.22,.12,'x');
      extrude(12*s,-24,3*s,5,4,.34,.06,'x');
    }
    extrude(0,-26,2.6,-17,3,.36,.15);
    extrude(0,-43,5,-6,4,.51,.08);
    extrude(0,5,5,20,3,.44,.17);
    extrude(0,25,4,17,3,.61,.16);
    extrude(0,42,2,7,2,.77,.1);
    extrude(0,-20,.9,59,1,.87,.13);
  }
  ctx.restore();
}
