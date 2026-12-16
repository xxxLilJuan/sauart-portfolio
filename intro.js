(() => {
  const root = document.documentElement;
  const brand = document.querySelector('.site-header .wordmark');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const choice = Number(new URLSearchParams(location.search).get('intro'));
  const compare = Number.isInteger(choice) && choice>=1 && choice<=13;
  const names = ['Orbit', 'Aperture', 'Film', 'Light', 'Nova', 'Prism', 'Torus', 'Signal', 'Gravity'];
  const ease = 'cubic-bezier(.16,1,.3,1)';
  const glide = 'cubic-bezier(.76,0,.2,1)';
  let layer, timer, bar;
  function add(parent, cls, tag='div'){
    const node = document.createElement(tag);
    node.className = cls;
    parent.append(node);
    return node;
  }
  function animate(node, frames, duration, delay=0, easing=ease){
    return node.animate(frames,{duration,delay,easing,fill:'both'});
  }
  function stop(){
    clearTimeout(timer);
    layer?.remove();
    layer = null;
    root.classList.remove('intro-pending','intro-running');
  }
  function cube(parent){
    const flight = add(parent,'intro-flight');
    const box = add(flight,'intro-cube');
    const colors = ['#e2c99e','#927049','#f9e9cc','#b78d59','#fff3dc','#735237'];
    ['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(270deg)','rotateX(90deg)','rotateX(-90deg)'].forEach((rotation,i)=>{
      const face=add(box,'intro-face');
      face.style.transform=rotation+' translateZ(.5em)';
      face.style.backgroundColor=colors[i];
    });
    const up='cubic-bezier(.2,.7,.5,1)', down='cubic-bezier(.5,0,.8,.3)';
    const hop=(x,y,offset,easing)=>({transform:'translate('+x+','+y+')',offset,easing});
    animate(flight,[
      hop('-64vw','-24vh',0,down),hop('-24vw','1.2em',.32,up),
      hop('-12vw','-1.6em',.52,down),hop('-4vw','1.2em',.7,up),
      hop('0px','-.24em',.89,down),hop('0px','0px',1,ease)
    ],1130,0,'linear');
    animate(box,[
      {transform:'rotateZ(-290deg) rotateY(-235deg) rotateX(38deg)'},
      {transform:'rotateZ(-42deg) rotateY(-50deg) rotateX(26deg)',offset:.72},
      {transform:'rotateZ(45deg) rotateY(0deg) rotateX(0deg)'}
    ],1130,0,'cubic-bezier(.25,.55,.55,1)');
    animate(flight,[{opacity:1},{opacity:0}],180,1070);
    for(const [x,t] of [[-24,355],[-4,790]]){
      const ripple=add(parent,'intro-ripple');
      ripple.style.left=x+'vw';
      animate(ripple,[{transform:'scale(.1,.025)',opacity:.9},{transform:'scale(2.5,.4)',opacity:0}],490,t);
    }
  }
  function aperture(parent){
    const lens=add(parent,'intro-aperture');
    for(let i=0;i<9;i++){
      const blade=add(lens,'intro-blade');
      const pose=(r,d)=>'rotate('+r+'deg) translateX('+d+'%) skewY(-20deg)';
      animate(blade,[{transform:pose(i*40,0)},{transform:pose(i*40+48,101)}],1100,185+i*12,glide);
    }
    animate(lens,[{transform:'scale(.12)',opacity:0},{transform:'scale(.53)',opacity:1,offset:.46},{transform:'scale(1.16)',opacity:0}],1390,0,glide);
  }
  function film(parent){
    const reel=add(parent,'intro-film');
    for(const slug of ['nature-edit-01','medieval-knight','emotions-lighting','nature-edit-02','savorsphere-arena/savorsphere-balance']){
      const img=add(reel,'','img');
      img.alt='';
      img.src='./assets/projects/'+slug+'/cover.webp';
    }
    animate(reel,[
      {transform:'translate(-120%,-27%) rotate(-12deg)'},
      {transform:'translate(-50%,-50%) rotate(-5deg)',offset:.46},
      {transform:'translate(-50%,-50%) rotate(-5deg)',offset:.59},
      {transform:'translate(25%,-92%) rotate(-12deg)'}
    ],1440,0,'cubic-bezier(.34,.79,.64,.26)');
  }
  function light(parent){
    const flare=add(parent,'intro-flare');
    animate(flare,[{transform:'translateX(-38vw) scaleY(.02)',opacity:0},
      {transform:'translateX(-24vw) scaleY(1)',opacity:1,offset:.28},
      {transform:'translateX(21vw) scaleY(1)',opacity:1,offset:.8},
      {transform:'translateX(38vw) scaleY(.05)',opacity:0}],1460,0,'ease-in-out');
  }
  // Rasterize the same wordmark once, so the particles and glass can resolve
  // into its actual letter shapes before the HTML logo flies to the header.
  function effects(n,mark,scale){
    const w=innerWidth,h=innerHeight,unit=Math.min(w,h);
    const canvas=add(layer,'intro-fx','canvas');
    const dpr=Math.min(devicePixelRatio,1.5);
    canvas.width=w*dpr; canvas.height=h*dpr;
    const c=canvas.getContext('2d');
    const ink=document.createElement('canvas');
    ink.width=Math.ceil(mark.offsetWidth*scale+24);
    ink.height=Math.ceil(mark.offsetHeight*scale+24);
    const g=ink.getContext('2d',{willReadFrequently:true});
    const W=ink.width,H=ink.height,style=getComputedStyle(mark);
    const gold='#e2c99e',tau=Math.PI*2;
    const side=mark.firstChild.offsetWidth*scale;
    const dx=12+side/2-W/2;
    g.translate(W/2,H/2);
    g.strokeStyle=gold;g.lineWidth=scale;
    g.save();g.translate(dx,0);g.rotate(Math.PI/4);
    g.strokeRect(-side/2,-side/2,side,side);g.restore();
    g.font=style.fontWeight+' '+parseFloat(style.fontSize)*scale+'px '+style.fontFamily;
    g.letterSpacing=parseFloat(style.letterSpacing)*scale+'px';
    const tx=dx+side/2+parseFloat(getComputedStyle(mark.firstChild).marginRight)*scale;
    const baseline=g.measureText('SauArt').actualBoundingBoxAscent*.5;
    g.fillStyle='#f3eee6';g.fillText('SauArt',tx,baseline);
    g.fillStyle=gold;g.fillText('.',tx+g.measureText('SauArt').width,baseline);
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
    let seed=59;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    let draw;
    if(n===5){
      const pixels=g.getImageData(0,0,W,H).data,stars=[];
      const stride=Math.max(2,Math.round(W/174));
      for(let y=0;y<H;y+=stride)for(let x=0;x<W;x+=stride){
        if(pixels[(y*W+x)*4+3]<100)continue;
        stars.push({x:x-W/2,y:y-H/2,a:random()*tau,r:unit*(.26+random()*.65),z:random()});
      }
      draw=t=>{
        c.globalCompositeOperation='lighter';
        for(const s of stars){
          const k=1-smooth((t-s.z*.27)/.69);
          const angle=s.a+4.4*k;
          const radius=s.r*k;
          const x=s.x*(1-k)+Math.cos(angle)*radius;
          const y=s.y*(1-k)+radius*(Math.sin(angle)*.49-Math.cos(angle)*.22);
          c.globalAlpha=(.46+.47*s.z)*smooth(t*8);
          c.strokeStyle=s.z>.79?'#fff5dc':s.z<.12?'#c98646':gold;
          c.lineWidth=1+s.z+stride*.53*(1-k);
          c.beginPath();c.moveTo(x,y);
          c.lineTo(x-Math.sin(angle)*radius*.07+.6,y+radius*.035*Math.cos(angle)+.6);
          c.stroke();
        }
      };
    }else if(n===6){
      const shards=[];
      const grid=Array.from({length:4},(_,j)=>Array.from({length:10},(_,i)=>[
        W*((i+(i&&i<9?random()*.6-.3:0))/9-.5),
        H*((j+(j&&j<3?random()*.6-.3:0))/3-.5)]));
      for(let j=0;j<3;j++)for(let i=0;i<9;i++){
        const a=grid[j][i],b=grid[j][i+1],d=grid[j+1][i],e=grid[j+1][i+1];
        for(const points of [[a,b,d],[b,e,d]]){
          const x=(points[0][0]+points[1][0]+points[2][0])/3;
          const y=(points[0][1]+points[1][1]+points[2][1])/3;
          shards.push({points,x,y,spin:(random()-.5)*8,angle:random()*tau,z:random()});
        }
      }
      draw=t=>{
        for(const s of shards){
          const k=1-smooth((t-.23*s.z)/.7);
          const radius=unit*k*(.19+s.z*.44);
          c.save();
          c.translate(s.x+Math.cos(s.angle)*radius,s.y+Math.sin(s.angle)*radius);
          c.rotate(k*s.spin);c.scale(Math.cos(k*s.spin*1.6)*(1+k*1.6),1+k*1.6);
          c.translate(-s.x,-s.y);
          c.beginPath();s.points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();
          c.strokeStyle='rgba(202,239,255,'+k*.85+')';c.stroke();c.clip();
          c.drawImage(ink,-W/2+k*s.spin*8,-H/2);
          const tint=c.createLinearGradient(s.x-25,s.y-25,s.x+30,s.y+20);
          tint.addColorStop(0,'#5274a6');tint.addColorStop(.48,'#d9feff');tint.addColorStop(1,'#9377ad');
          c.globalAlpha=k*(.28+.5*Math.sin(t*7+s.angle)**4);
          c.fillStyle=tint;c.fillRect(-W,-H,2*W,2*H);c.restore();
        }
      };
    }else if(n===7){
      draw=t=>{
        const k=smooth((t-.43)/.48),theta=t*3.6;
        c.translate(dx*k,0);
        const point=(a,b)=>{
          const r=unit*(.248+.062*Math.cos(b+3*a))*(1-k);
          const x=r*Math.cos(a),y=r*Math.sin(a),z=unit*.082*Math.sin(b+3*a)*(1-k);
          const v=y*Math.cos(theta)-z*Math.sin(theta);
          const depth=y*Math.sin(theta)+z*Math.cos(theta);
          const perspective=unit/(unit-depth);
          const diamond=side/Math.SQRT2*k/(Math.abs(Math.cos(a))+Math.abs(Math.sin(a)));
          return [(x*.92-v*.39)*perspective+Math.cos(a)*diamond,
            (x*.39+v*.92)*perspective+Math.sin(a)*diamond,depth];
        };
        for(let i=0;i<64;i++){
          for(let j=0;j<12;j++){
            const a=i*tau/64,b=j*tau/12;
            const [x,y,z]=point(a,b);
            c.strokeStyle=j%3===0?'#fff2c6':'#ea9e4b';
            c.globalAlpha=(.46+z/unit)*smooth(t*7);
            c.beginPath();c.moveTo(...point(a+tau/64,b));c.lineTo(x,y);
            c.lineTo(...point(a,b+tau/12));c.stroke();
          }
        }
      };
    }else{
      const cover=document.querySelector('#hero-media img');
      draw=t=>{
        const power=smooth(t/.23),noise=1-smooth((t-.48)/.4);
        const size=Math.min(unit*.72,W);
        c.scale(1,Math.max(.006,power));
        if(t<.51 && cover?.naturalWidth){
          const crop=Math.min(cover.naturalWidth,cover.naturalHeight);
          c.drawImage(cover,(cover.naturalWidth-crop)/2,(cover.naturalHeight-crop)/2,crop,crop,-size/2,-size/2,size,size);
        }
        if(t>=.43){
          for(let y=0;y<H;y+=5){
            const cut=noise*(random()>.84?(random()-.5)*W*.51:Math.sin(y*.08+t*38)*13);
            c.drawImage(ink,0,y,W,5,-W/2+cut,y-H/2,W,5);
          }
        }
        c.globalCompositeOperation='screen';
        for(let j=0;j<14;j++){
          c.fillStyle=j%2?'#72faff':'#ff396e';
          c.globalAlpha=random()*.48*noise;
          c.fillRect((random()-.56)*W,(random()-.5)*size,W*random()*.6,random()*7);
        }
        c.globalCompositeOperation='source-over';c.globalAlpha=.6*noise;
        c.fillStyle='#07070b';
        for(let y=-h/2;y<h/2;y+=4)c.fillRect(-w/2,y,w,1.6);
      };
    }
    const start=performance.now();
    function frame(now){
      if(!canvas.isConnected)return;
      const t=Math.min(1,Math.max(0,(now-start)/1830));
      c.setTransform(dpr,0,0,dpr,0,0);
      c.clearRect(0,0,w,h);
      c.save();c.translate(w/2,h/2);draw(t);c.restore();
      if(t<1)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    animate(canvas,[{opacity:1},{opacity:0}],245,1585);
  }


  // Timings in seconds. Each impact starts a new ballistic arc.
  const landings={
    10:{name:'Spring',first:2.99,arcs:[[.57,.156],[.36,.063],[.22,.021]]},
    11:{name:'Flip',first:3.18,arcs:[[.68,.112],[.26,.026]]},
    12:{name:'Impact',first:3.07,arcs:[[.33,.038],[.19,.011]]},
    13:{name:'Echo',first:3.36,arcs:[[.58,.087],[.24,.018]]}
  };
  function letterReveal(text,n,hit){
    const chars=window.Splitting?.({target:text,by:'chars'})[0]?.chars || [text];
    const start=hit*1000;
    chars.forEach((char,i)=>{
      char.style.display='inline-block';
      if(n===10){
        animate(char,[
          {opacity:0,transform:'translateY(.77em) scaleY(.35)'},
          {opacity:1,transform:'translateY(-.34em) rotate(-8deg)',offset:.42},
          {transform:'translateY(.04em) scaleY(.83)',offset:.72},
          {transform:'translateY(-.05em)',offset:.86},
          {transform:'none'}
        ],650,start+65*i,'ease-in-out');
      }else if(n===11){
        char.style.transformOrigin='center 78%';
        animate(char,[
          {opacity:0,transform:'perspective(3em) rotateX(-100deg) translateY(.5em)'},
          {opacity:1,transform:'perspective(3em) rotateX(27deg)',offset:.64},
          {transform:'perspective(3em) rotateX(-8deg)',offset:.82},
          {transform:'none'}
        ],720,start+71*i,'ease-out');
      }else if(n===12){
        const lower=char.cloneNode(true);
        char.style.position='relative';
        const upper=add(char,'','span');
        upper.textContent=char.firstChild.textContent;
        char.firstChild.remove();
        char.append(lower);
        lower.style.cssText='position:absolute;inset:0;display:block';
        upper.style.display='block';
        for(const [part,sign] of [[upper,-1],[lower,1]]){
          part.style.clipPath=sign<0?'polygon(-10% 0,110% 0,110% 40%,-10% 61%)':'polygon(-10% 60%,110% 39%,110% 110%,-10% 110%)';
          animate(part,[{opacity:0,transform:'translate('+sign*.65+'em,'+sign*.44+'em)'},{opacity:1,transform:'none'}],495,start+i*45,ease);
        }
      }else{
        const delay=start+88*i;
        char.style.position='relative';
        for(let j=1;j<=3;j++){
          const echo=add(char,'','span');
          echo.textContent=char.firstChild.textContent;
          echo.style.cssText='position:absolute;inset:0;color:transparent;-webkit-text-stroke:.009em #ffcd80';
          animate(echo,[{opacity:.7,transform:'none'},{opacity:0,transform:'translateY('+(-j*.25)+'em)'}],660,delay+180,'ease-out');
        }
        animate(char,[{opacity:0,transform:'translateX(-.38em)',filter:'blur(.12em)'},{opacity:1,transform:'none',filter:'blur(0)'}],540,delay);
      }
    });
  }


  function gravity(markX,side,n){
    const landing=landings[n];
    const hits=landing?[landing.first]:[3.02,3.36];
    if(landing)for(const [duration] of landing.arcs)hits.push(hits.at(-1)+duration);
    const finish=landing?hits.at(-1):3.49;

    const canvas=add(layer,'intro-fx','canvas');
    const w=canvas.clientWidth,h=canvas.clientHeight,unit=Math.min(w,h);
    const dpr=Math.min(1.6,devicePixelRatio);
    canvas.width=w*dpr;canvas.height=h*dpr;
    const c=canvas.getContext('2d');
    const tau=Math.PI*2;
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
    const mix=(a,b,t)=>a+(b-a)*t;
    let seed=851;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const corners=Array.from({length:8},(_,i)=>[i&1?1:-1,i&2?1:-1,i&4?1:-1]);
    // Only seed the three exterior planes facing the camera. The orientation
    // stays in this octant until the front face becomes the logo diamond.
    const faces=[[1,3,7,5],[0,1,5,4],[4,5,7,6]];
    const compact=w<720 || navigator.hardwareConcurrency<=4;
    const segments=compact?5:7;
    const stars=Array.from({length:Math.min(compact?300:480,Math.round(unit*.84))},(_,i)=>{
      const xyz=[rand()*2-1,rand()*2-1,rand()*2-1];
      const axis=i%3;
      xyz[axis]=axis===1?-1:1;
      if(i%4===0)xyz[(axis+1)%3]=rand()<.5?1:-1;
      return {xyz,delay:rand()*.84,a:rand()*tau,r:rand(),power:rand(),tail:.064+rand()*.098};
    });
    const spark=document.createElement('canvas');
    spark.width=spark.height=48;
    const brush=spark.getContext('2d');
    const glow=brush.createRadialGradient(24,24,0,24,24,24);
    for(const [at,color] of [[0,'#fff'],[.11,'#fff5ce'],[.23,'#ffd99188'],[.5,'#ffb45727'],[1,'#ff932000']])glow.addColorStop(at,color);
    brush.fillStyle=glow;brush.fillRect(0,0,48,48);
    const start=performance.now();
    const peak=h*.265, floor=h/2+side/Math.SQRT2;
    const ring=Math.min(unit*.227,markX*.74);
    function draw(now){
      if(!canvas.isConnected)return;
      const t=Math.max(0,(now-start)/1000);
      c.setTransform(dpr,0,0,dpr,0,0);
      c.clearRect(0,0,w,h);
      const solid=smooth((t-2.04)/.41),fade=1-smooth((t-finish)/.19);
      const fall=Math.min(1,Math.max(0,(t-2.48)/(hits[0]-2.48)));
      const settle=smooth(fall);
      let y=mix(peak,h/2,fall*fall);
      let size=mix(unit*.19,side,settle)/2;
      let roll=Math.PI/4*settle,stretch=1,shift=0;
      if(!landing){
        for(const [hit,duration,height] of [[3.02,.34,.063],[3.36,.16,.013]]){
          const u=(t-hit)/duration;
          if(u>=0 && u<1)y-=4*unit*height*u*(1-u);
        }
      }else{
        const arc=Math.sin(Math.PI*fall);
        if(n===11){
          y-=unit*.074*arc;
          roll+=Math.PI*settle;
          shift=side*.75*arc;
        }else if(n===12){
          y=mix(peak,h/2,fall**3)-unit*.048*arc;
          size*=1+.34*arc;
        }else if(n===13){
          shift=side*Math.sin(tau*fall)*arc;
          // Finish the turn in flight. All rebounds retain the logo angle.
          roll=(tau+Math.PI/4)*smooth(fall/.87);
        }else roll-=Math.PI*.5*settle;
        landing.arcs.forEach(([duration,height],i)=>{
          const u=(t-hits[i])/duration;
          if(u<0 || u>1)return;
          const bounce=4*u*(1-u);
          y-=unit*height*bounce;
          const direction=i%2?-1:1;
          if(n===11)roll+=direction*Math.PI*.5*smooth(u);
          if(n===10)roll+=direction*.46*bounce;
          if(n===13)shift-=side*.25*bounce*bounce/(i+1);
        });
        hits.forEach((hit,i)=>{
          const dt=t-hit;
          if(n!==13)stretch-=(n===12?.35:.23)*Math.exp(-((dt/.049)**2))/(i+1);
        });
        y+=(1-stretch)*side/Math.SQRT2;
      }
      const depth=n===13?1-smooth((fall-.26)/.61):
        landing?1-smooth((t-finish+.36)/.36):1-settle;
      const yaw=(.65+.21*(Math.min(t,3)-2.15))*depth,pitch=-.49*depth;

      const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
      function project([u,v,q]){
        const a=u*ca-q*sa,b=v*cb-(q*ca+u*sa)*sb,z=v*sb+(q*ca+u*sa)*cb;
        const s=size/(1-z*.065*depth);
        return [markX+shift+s*(a*cr-b*sr)/Math.sqrt(stretch),y+s*(a*sr+b*cr)*stretch,z];
      }
      if(solid>0){
        const points=corners.map(project);
        const colors=[['#bd8444','#69421c'],['#fff7dd','#eac080'],['#ffe3ac','#cd9251']];
        faces.forEach((face,i)=>{
          const [a,,b]=face.map(j=>points[j]);
          const normal=face.reduce((sum,j)=>sum+points[j][2],0)/4;
          if(normal<=.065*depth)return;
          const fill=c.createLinearGradient(a[0],a[1],b[0],b[1]);
          fill.addColorStop(0,colors[i][0]);fill.addColorStop(1,colors[i][1]);
          c.globalAlpha=solid*fade;
          c.fillStyle=fill;c.strokeStyle='#fff0c7';c.lineWidth=1.2;
          c.beginPath();face.forEach(j=>c.lineTo(points[j][0],points[j][1]));c.closePath();
          if(n===13 && depth===0){
            // Hollow the front face during the bounce, keeping its outer
            // corners fixed until the header's diamond takes over.
            const opening=smooth((t-hits[0])/(finish-hits[0]));
            const inner=size*.84*opening;
            c.moveTo(markX+shift,y-inner*Math.SQRT2);
            c.lineTo(markX+shift+inner*Math.SQRT2,y);
            c.lineTo(markX+shift,y+inner*Math.SQRT2);
            c.lineTo(markX+shift-inner*Math.SQRT2,y);
            c.closePath();
            if(opening===1)c.fillStyle='#e2c99e';
            c.fill('evenodd');
          }else{
            c.fill();c.stroke();
          }
        });
      }
      if(t<2.48){
        // Sample earlier instants along each helix for curved, tapered trails.
        c.globalCompositeOperation='lighter';c.lineCap='round';
        // Batch strokes by brightness and distance from the head.
        const trails=Array.from({length:segments*3},()=>new Path2D());
        const trailScale=1-smooth((t-1.85)/.55);
        for(const s of stars){
          if(t<s.delay)continue;
          const [tx,ty]=project(s.xyz);
          const power=(.28+.72*s.power)*(1-solid);
          const radius=(3+6*s.power)*Math.min(1,unit/500);
          const length=s.tail*trailScale;
          const band=s.power>.72?2:s.power>.38?1:0;
          let px,py;
          for(let j=segments;j>=0;j--){
            const time=t-length*j/segments;
            const lift=smooth((time-s.delay)/.99);
            const k=smooth((time-1.62-s.r*.18)/.55);
            const a=s.a+time*(7.1+s.r*1.6)+lift*3.1;
            const r=ring*(.12+.94*lift**1.8)*(.82+.32*s.r);
            const center=mix(w*.55,markX,lift)+Math.sin(lift*tau)*unit*.045;
            const tilt=mix(.24,.74,smooth((time-.9)/.67));
            const x=mix(center+r*Math.cos(a),tx,k);
            const sy=mix(h*1.085,peak,lift)+r*(Math.sin(a)*tilt-.16*Math.cos(a));
            const by=mix(sy,ty,k);
            if(j<segments && by<h+12){
              const path=trails[band*segments+j];
              path.moveTo(px,py);path.lineTo(x,by);
            }
            px=x;py=by;
          }
          c.globalAlpha=power;
          c.drawImage(spark,px-radius,py-radius,radius*2,radius*2);
        }
        trails.forEach((path,index)=>{
          const band=Math.floor(index/segments),f=1-(index%segments)/segments;
          c.globalAlpha=(.4+band*.25)*(1-solid)*f*f*.71;
          c.strokeStyle=band===2?'#ffe9b8':'#e69b45';
          c.lineWidth=.4+f*(.2+.34*band);
          c.stroke(path);
        });
        c.globalCompositeOperation='source-over';
      }
      for(const hit of hits){
        const u=(t-hit)/.38;
        if(u<0 || u>1)continue;
        c.globalAlpha=(1-u)*.7;
        c.strokeStyle='#ffda91';
        c.beginPath();c.ellipse(markX,floor,side*(.18+1.65*u),side*.16*u,0,0,tau);c.stroke();
      }
      if(n===12){
        const u=(t-hits[0])/.76;
        if(u>0 && u<1){
          c.globalAlpha=(1-u)**2;
          for(let i=0;i<54;i++){
            const vx=Math.sin(i*31.7),vy=.12+.14*Math.cos(i*8.3);
            const px=markX+vx*unit*.44*u,py=floor-unit*(vy*u-.29*u*u);
            c.drawImage(spark,px-6,py-6,12,12);
          }
        }
      }
      if(t<finish+.24)requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  function play(n){
    stop();
    if(motion.matches || !brand || !Element.prototype.animate)return;
    const target=brand.getBoundingClientRect();
    const scale=Math.min(innerWidth*.67/target.width,innerHeight*.19/target.height,5.3);
    root.classList.add('intro-running');
    layer=add(document.body,'intro-screen');
    layer.addEventListener('click',stop);
    layer.setAttribute('aria-hidden','true');
    const black=add(layer,'intro-black');
    const mark=add(layer,'wordmark intro-word');
    const diamond=add(mark,'brand-mark','span');
    const text=add(mark,'intro-type','span');
    text.textContent='SauArt';
    add(text,'brand-dot','span').textContent='.';
    const x=((n===13?layer.clientWidth:innerWidth)-mark.offsetWidth*scale)/2;
    const y=(innerHeight-mark.offsetHeight*scale)/2;
    const start='translate('+x+'px,'+y+'px) scale('+scale+')';
    const end='translate('+target.left+'px,'+target.top+'px) scale(1)';
    const hold=n>=10?3180:n===9?2610:n>4?510:0;
    animate(mark,[{transform:start},{transform:end}],715,1710+hold,glide);
    const origin=add(layer,'intro-origin');
    if(n===1){
      origin.style.fontSize=diamond.offsetWidth*scale+'px';
      origin.style.left=(x+diamond.offsetWidth*scale/2)+'px';
    }
    if(n>=9){
      const side=parseFloat(getComputedStyle(diamond).width)*scale;
      gravity(x+side/2,side,n);
      if(landings[n]){
        const {first,arcs}=landings[n];
        const last=arcs.reduce((time,[duration])=>time+duration,first);
        animate(diamond,[{opacity:0},{opacity:1}],160,last*1000);
        letterReveal(text,n,first);
      }else{
      animate(diamond,[{opacity:0},{opacity:1}],160,3510);
      animate(text,[
        {opacity:0,transform:'translateX(-.32em)',clipPath:'inset(0 100% 0 0)'},
        {opacity:1,transform:'translateX(0)',clipPath:'inset(0 0 0 0)'}
      ],610,3430);
      }
    }else if(n>4){
      effects(n,mark,scale);
      animate(diamond,[{opacity:0},{opacity:1}],220,1575);
      if(n===7){
        animate(text,[{opacity:0,transform:'translateX(-.6em)',clipPath:'inset(0 100% 0 0)'},{opacity:1,transform:'none',clipPath:'inset(0)'}],590,1340);
      }else animate(text,[{opacity:0},{opacity:1}],220,1575);
    }else{
    [cube,aperture,film,light][n-1](origin);
    const delay=[1020,720,930,350][n-1];
    animate(diamond,[{opacity:0,transform:'rotate(-45deg) scale(.5)'},{opacity:1,transform:'rotate(45deg) scale(1)'}],430,delay);
    animate(text,[{clipPath:'inset(0 100% 0 0)',opacity:0},{clipPath:'inset(0 0% 0 0)',opacity:1}],n===4?810:555,delay+70,n===4?'linear':ease);
    }
    animate(black,[{opacity:1},{opacity:0}],580,1860+hold,'ease-in-out');
    timer=setTimeout(stop,2460+hold);
  }
  if(compare){
    bar=add(document.body,'intro-compare');
    const group=choice>=10?Object.values(landings).map(l=>l.name):names;
    if(choice>=10)bar.classList.add('landing-options');
    group.forEach((name,index)=>{
      const i=choice>=10?index+9:index;
      const button=add(bar,'','button');
      button.textContent=name;
      button.setAttribute('aria-pressed',String(i+1===choice));
      button.onclick=()=>{
        for(const b of bar.children)b.setAttribute('aria-pressed',String(b===button));
        history.replaceState(null,'','?intro='+(i+1));
        window.scrollTo({top:0,behavior:'instant'});
        play(i+1);
      };
    });
  }
  function skip(event){
    if(!layer || bar?.contains(event.target))return;
    if(event.type==='keydown' && !['Escape','Tab',' ','PageDown','ArrowDown'].includes(event.key))return;
    stop();
  }
  for(const name of ['wheel','touchstart','keydown','hashchange','pagehide']){
    window.addEventListener(name,skip,{passive:true});
  }
  motion.addEventListener('change',stop);
  if(root.classList.contains('intro-pending') && scrollY<2)play(compare?choice:13);
  else stop();
})();




