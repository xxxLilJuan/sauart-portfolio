// Extrude the actual GLB from a central block. Clamped planes move out
// independently, keeping the vertices behind each newly formed face fixed.
export function extruder(source,output,knight){
  const step=(p,a,b)=>{
    const u=Math.max(0,Math.min(1,(p-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
  const spacing=knight?.087:.018;
  const offsets=new Float32Array(source.length);
  for(let i=0;i<source.length;i++)offsets[i]=Math.round(source[i]/spacing)*spacing-source[i];
  const positions=output.array;
  let complete=false;
  return p=>{
    if(complete)return;
    if(p>=.72){
      output.array.set(source);
      output.needsUpdate=true;
      complete=true;
      return;
    }
    const body=step(p,0,.2), shoulders=step(p,.1,.29);
    const limbs=step(p,.24,.52), ends=step(p,.48,.62);
    const detail=step(p,.36,.71);
    const top=knight?.18+.94*body+.38*step(p,.23,.39):.18+1.24*limbs+.38*ends;
    const bottom=knight?-.21-.36*shoulders-.76*limbs-.24*ends:-.2-.84*body-.26*shoulders-.66*step(p,.38,.54);
    const side=knight?.21+.31*shoulders+.70*limbs+.26*ends:.09+.21*step(p,.27,.39);
    const depth=knight?.14+.32*body:.056;
    const amount=.86*(1-detail);
    const cape=Math.min(side,.32+.44*step(p,.45,.65));
    for(let i=0;i<source.length;i+=3){
      const x=source[i],y=source[i+1],z=source[i+2];
      // The cape opens after the legs. The blade and guard keep separate widths.
      const extent=knight && y<-.35 ? cape : side;
      const arm=knight && y>.23 && Math.abs(x)>.53;
      const lift=arm ? Math.max(0,Math.abs(x)-extent)*.52 : 0;
      const vertical=y+lift;
      const dy=lift ? Math.round(vertical/spacing)*spacing-vertical : offsets[i+1];
      positions[i]=limit(x+offsets[i]*amount,-extent,extent);
      positions[i+1]=limit(vertical+dy*amount,bottom,top);
      positions[i+2]=limit(z+offsets[i+2]*amount,-depth,depth);
    }
    output.needsUpdate=true;
  };
}
