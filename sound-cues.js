// Render once when sound is enabled, outside the animation frame.
function glassImpact(hz) {

  const buffer=[new Float32Array(Math.ceil(hz*2.35)),new Float32Array(Math.ceil(hz*2.35))];
  const tau=Math.PI*2;
  for(let channel=0;channel<2;channel++){
    const samples=buffer[channel];
    let low=0, mid=0, air=0;
    const pole=f=>1-Math.exp(-tau*f/hz);
    const a=pole(108), b=pole(390), c=pole(1150);
    for(let i=0;i<samples.length;i++){
      const t=i/hz;
      const n=Math.random()*2-1;
      low+=a*(n-low);
      mid+=b*(n-mid);
      air+=c*(mid-air);
      // A shared bass transient falls from 112 to 43 Hz. The diffuse
      // stereo tail has no sustained glass oscillators or discrete echoes.
      const phase=tau*(43*t+4.6*(1-Math.exp(-15*t)));
      const thud=(.205*Math.sin(phase)+.055*Math.sin(phase*2))*Math.exp(-5.4*t);
      const fracture=(air-low)*(.47*Math.exp(-21*t)+.18*Math.exp(-9*t));
      const bloom=low*1.12*(1-Math.exp(-9*t))*Math.exp(-2.6*t);
      samples[i]=(thud+fracture+bloom)*(1-Math.exp(-230*t))*Math.min(1,(2.35-t)*6);
    }
  }
  return buffer;
}

// Both cues share the impact's low register. Keep the bass centred and
// move only the damped texture through the stereo field.
function transitionResonance(hz,fall){
  const tau=2*Math.PI;
  const duration=fall?1.86:1.96;
  const buffer=[new Float32Array(Math.ceil(hz*duration)),new Float32Array(Math.ceil(hz*duration))];
  const pole=f=>1-Math.exp(-tau*f/hz);
  const a=pole(108), b=pole(fall?480:315), c=pole(530);
  const pulses=fall
    ? [[.08,.54,.044],[.29,-.58,.058],[.47,-.28,.032],[.68,.37,.075]]
    : [[.07,-.74,.043],[1.22,.44,.085]];
  for(let channel=0;channel<2;channel++){
    const data=buffer[channel];
    const side=channel?1:-1;
    let low=0, mid=0, velvet=0;
    for(let i=0;i<data.length;i++){
      const t=i/hz;
      const n=Math.random()*2-1;
      low+=a*(n-low);
      mid+=b*(n-mid);
      velvet+=c*(mid-velvet);
      let value=0;
      if(!fall){
        // Soft reel flutter accelerates, coasts and settles into a low stop.
        const u=Math.min(1,t/1.43);
        const travel=Math.sin(Math.PI*u)**1.4;
        const roll=.5+.5*Math.cos(tau*(7*t+4*t*t));
        const texture=.55*low+.42*(velvet-low);
        value=travel*texture*(.52+.48*roll**3)*(1+side*(u-.5));
      }
      for(const [at,pan,level] of pulses){
        const x=t-at;
        if(x<0) continue;
        const phase=tau*(43*x+3.6*(1-Math.exp(-12*x)));
        const weight=level*(1-Math.exp(-65*x))*Math.exp(-5*x);
        value+=weight*(Math.sin(phase)+.29*Math.sin(2*phase));
        const diffuse=low*3.6+(velvet-low)*(fall?2.45:1.5);
        value+=level*diffuse*(1-Math.exp(-32*x))*Math.exp(-3.9*x)*(1+side*pan);
      }
      data[i]=value*Math.min(1,(duration-t)*6);
    }
  }
  return buffer;
}

export function synthesize(name,rate){
  return name==="impact"?glassImpact(rate):transitionResonance(rate,name==="fall");
}

if(typeof document==="undefined"){
  self.onmessage=({data:rate})=>{
    for(const name of ["film","impact","fall"]){
      const samples=synthesize(name,rate);
      self.postMessage({name,samples},samples.map(channel=>channel.buffer));
    }
    self.close();
  };
}
