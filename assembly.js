import {extruder} from './blockout.js';
// The bundled model-viewer keeps the Three scene on a private symbol.
// Only animate disposable copies. A different viewer build can fall back to
// its ordinary controls without changing the project's GLB or cached geometry.
export const clamp=x=>Math.min(1,Math.max(0,x));
export function ease(x){
  const u=clamp(x);
  return u*u*(3-2*u);
}

// Join faces along coincident positions too, so UV seams don't tear apart.
function islandDelays(geometry,mesh){
  const a=geometry.attributes.position, parent=new Int32Array(a.count);
  const seen=new Map();
  function root(i){
    while(parent[i]!==i) i=parent[i]=parent[parent[i]];
    return i;
  }
  for(let i=0;i<a.count;i++){
    const key=[a.getX(i),a.getY(i),a.getZ(i)].map(x=>Math.round(x*10000)).join('/');
    parent[i]=seen.get(key)??i;
    seen.set(key,i);
  }
  const idx=geometry.index?.array;
  for(let i=0;i<(idx?.length??a.count);i+=3){
    const first=root(idx?.[i]??i);
    for(let j=1;j<=2;j++) parent[root(idx?.[i+j]??(i+j))]=first;
  }
  const heights=new Map(), widths=new Map();
  const matrix=mesh.matrixWorld.elements;
  for(let i=0;i<a.count;i++){
    const id=root(i);
    const y=a.getY(i)*matrix[5]+matrix[13];
    heights.set(id,Math.max(heights.get(id)??-Infinity,y));
    widths.set(id,Math.max(widths.get(id)??0,Math.abs(a.getX(i)),Math.abs(a.getZ(i))));
  }
  const name=mesh.name;
  const delays=new Float32Array(a.count);
  for(let i=0;i<a.count;i++){
    const id=root(i), jitter=(id*.618034%1)*.14;
    const high=heights.get(id);
    // Negative times flag a rising part, positive times a descending part.
    // Both boxing meshes contain fixtures along the same outer supports.
    // Give the lamps, fasteners and steel one rigid trajectory.
    const radius=widths.get(id);
    delays[i]=/MetalBeams/i.test(name) ? .56:
      /Bokso/i.test(name) ? (radius>9.5 && radius<11.5 ? .56 : radius>6 ? -.01 : -.18):
      /Grass/i.test(name)?-.001:
      /Water/i.test(name)?-.14:
      // Crowns and trunks are separate islands. Lift each grove together.
      /Tree|Sakura/i.test(name)?-(.36+(/Sakura/i.test(name)?.1:0)+(/distant/i.test(name)?.12:0)):
      /Stog|Metal/i.test(name)?.58+jitter:
      /flat/i.test(name)?-(.02+jitter):
      high<2.8?-(.04+jitter):.39+jitter;
  }
  return delays;
}

// Read the explicit Blender edges from our packed mesh previews. Rendering
// a degenerate triangle per edge uses Three's wire shader without diagonals.
async function loadEdges(url){
  const data=await (await fetch(url)).arrayBuffer();
  const size=new DataView(data).getUint32(12,true);
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)));
  const lines=gltf.meshes[0].primitives.find(p=>p.mode===1);
  function read(index,Type,n){
    const a=gltf.accessors[index],view=gltf.bufferViews[a.bufferView];
    return new Type(data,28+size+(view.byteOffset||0)+(a.byteOffset||0),a.count*n);
  }
  const vertices=read(lines.attributes.POSITION,Float32Array,3);
  const indices=read(lines.indices,Uint32Array,1);
  const triangles=[];
  for(let i=0;i<indices.length;i+=2) triangles.push(indices[i],indices[i+1],indices[i]);
  return {vertices,triangles};
}

function animatePart(mesh,hero,edges){
  const original=mesh.geometry, material=mesh.material;
  const geo=mesh.geometry=original.clone();
  const pos=geo.attributes.position, src=original.attributes.position;
  const delays=hero?null:islandDelays(geo,mesh);
  const scale=mesh.getWorldScale(mesh.position.clone());
  const fall=(/flat/i.test(mesh.name)?100:45)/Math.max(.001,Math.abs(scale.y));
  const sign=mesh.matrixWorld.elements[5]<0?-1:1;
  let clay,wire,shape,outline;
  if(hero){
    const knight=/knight/i.test(mesh.name);
    shape=extruder(src.array,pos,knight);
    clay=material.clone();
    clay.map=clay.normalMap=clay.metalnessMap=clay.roughnessMap=null;
    clay.color.set(0xbabdc2);
    clay.metalness=.08;
    clay.roughness=.72;
    mesh.material=clay;
    if(edges){
      wire=mesh.clone(false);
      wire.geometry=new geo.constructor();
      wire.geometry.setAttribute('position',new pos.constructor(edges.vertices.slice(),3));
      outline=extruder(edges.vertices,wire.geometry.attributes.position,knight);
      wire.geometry.setIndex(edges.triangles);
      wire.frustumCulled=false;
      wire.material=clay.clone();
      wire.material.wireframe=true;
      wire.material.color.set(0x302a23);
      wire.material.transparent=true;
      wire.material.depthWrite=false;
      wire.position.set(0,0,0);
      wire.rotation.set(0,0,0);
      wire.scale.setScalar(1);
      wire.matrixAutoUpdate=true;
      mesh.add(wire);
    }
  }
  return {
    update(p){
      if(hero){
        shape(p);
        if(wire){
          wire.material.opacity=.57*ease((p-.44)/.21)*(1-ease((p-.71)/.09));
          wire.visible=wire.material.opacity>.01;
          if(wire.visible)outline(p);
        }
        mesh.material=p<.92?clay:material;
      }else{
        for(let i=0;i<src.count;i++){
          const t=clamp((p-Math.abs(delays[i]))/.28);
          const offset=delays[i]<0 ? ease(t)-1 : (1-t*t)*(1-ease((t-.8)/.2));
          pos.setY(i,src.getY(i)+sign*fall*offset);
        }
      }
      if(!hero)pos.needsUpdate=true;
    },
    restore(){
      if(wire){mesh.remove(wire);wire.material.dispose();wire.geometry.dispose();}
      clay?.dispose();
      mesh.material=material;
      mesh.geometry=original;
      geo.dispose();
    }
  };
}

export function assembly(item,hero=false){
  const frame=item.card.querySelector('.project-frame');
  let parts=[],scene,progress=0,previous=-1,started=false;
  let edges,loading,backgroundIntensity;
  function reset(){
    parts.forEach(part=>part.restore());
    parts=[];
    if(scene && backgroundIntensity!==undefined)scene.backgroundIntensity=backgroundIntensity;
    scene?.queueRender();
    scene=null;
  }
  function paint(){
    const viewer=frame.querySelector('.is-ready model-viewer');
    if(!viewer || progress>=1 || !viewer.src.endsWith(item.project.model.slice(1))){
      reset();
      return;
    }
    if(!scene){
      scene=viewer[Object.getOwnPropertySymbols(viewer).find(key=>key.description==='scene')];
      if(!scene?.model?.traverse || !scene.queueRender){scene=null;return;}
      backgroundIntensity=scene.backgroundIntensity;
      scene.updateMatrixWorld(true);
      const meshes=[];
      scene.model.traverse(obj=>{if(obj.isMesh && obj.geometry?.attributes.position) meshes.push(obj);});
      parts=meshes.map(mesh=>animatePart(mesh,hero,edges));
    }
    parts.forEach(part=>part.update(progress));
    if(!hero && backgroundIntensity!==undefined){
      scene.backgroundIntensity=backgroundIntensity*ease((progress-.32)/.48);
    }
    scene.queueRender();
  }
  frame.addEventListener('modelready',()=>{reset();paint();});
  frame.addEventListener('modelreset',()=>{
    reset();
    started=frame.isConnected && !frame.closest("[hidden]");
    previous=-1;
  });
  return (value,warm=true)=>{
    progress=clamp(value);
    if(warm && (!started || (progress<1 && previous===1 && !frame.querySelector("model-viewer")))){
      started=true;
      item.model.activate(true);
    }
    if(hero && warm && !loading && progress<1){
      loading=loadEdges(item.project.meshView).then(result=>{
        edges=result;
        reset();
        paint();
      }).catch(()=>{ /* The solid pass also works without edge data. */ });
    }
    if(progress===previous) return;
    previous=progress;
    paint();
  };
}

