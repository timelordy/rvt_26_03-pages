import * as T from './vendor/three-orbit-0.180.js?v=roads1';
import {modelVersion} from './revit-models.js?v=revitRGB1';
import {closeModels} from './close-models.js?v=plots04-30';

function release(root){
  const resources=new Set();
  root.traverse(p=>{
    if(p.geometry)resources.add(p.geometry);
    if(p.material)for(const m of [].concat(p.material))resources.add(m);
  });
  resources.forEach(r=>r.dispose());
}

export function createCloseViews(houses,gardens,finishMaterials,changed){
  const candidates=[],active=new Map(),fineMeshes=new Set(),hiddenMeshes=new Set();
  for(const [number,kinds] of Object.entries(closeModels)){
    const id=Number(number),layers=[],bounds=new T.Box3();
    for(const kind of kinds){
      const owner=(kind==='plot'?houses:gardens).get(id);
      const key=kind+'-'+number.padStart(2,'0'),base=owner?.getObjectByName(key);
      if(!base)continue;
      owner.updateWorldMatrix(true,true);
      layers.push({key,kind,base,owner});
      bounds.union(new T.Box3().setFromObject(base));
    }
    if(layers.length)candidates.push({id,layers,bounds});
  }
  let pendingTimer,sequence='',detailed=false;
  const point=new T.Vector3(),screen=new T.Box3();
  function remove(job){
    job.controller.abort();job.retries.forEach(clearTimeout);
    for(const {layer,group} of job.shown){
      layer.base.visible=true;
      layer.base.traverse(p=>hiddenMeshes.delete(p));
      group.traverse(p=>fineMeshes.delete(p));
      layer.owner.remove(group);release(group);
    }
    active.delete(job.id);
    if(job.shown.length)changed();
  }
  async function load(job,layer,attempt=0){
    const {signal}=job.controller;
    if(signal.aborted)return;
    try{
      const url=new URL('./revit/close/'+layer.key+'.glb',import.meta.url);
      const version=modelVersion(job.id,'close-'+layer.kind);
      if(version)url.searchParams.set('v',version);
      const [{MeshoptDecoder},response]=await Promise.all([
        import('./vendor/meshopt-decoder.js'),
        fetch(url,{signal})
      ]);
      if(!response.ok)throw Error(String(response.status));
      const bytes=await response.arrayBuffer();
      if(signal.aborted)return;
      const gltf=await new T.GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes,'');
      const group=gltf.scene;
      if(signal.aborted){release(group);return;}
      group.name='close-'+layer.key;
      finishMaterials(group,layer.kind);
      group.traverse(p=>{
        if(!p.isMesh)return;
        p.castShadow=true;p.receiveShadow=true;p.userData.plotAt=()=>job.id;fineMeshes.add(p);
      });
      layer.owner.add(group);
      layer.base.visible=false;
      layer.base.traverse(p=>{if(p.isMesh)hiddenMeshes.add(p);});
      job.shown.push({layer,group});
      changed();
    }catch(error){
      if(!signal.aborted&&!attempt)job.retries.push(setTimeout(()=>load(job,layer,1),1200));
    }
  }
  function apply(visible){
    for(const job of active.values())if(!visible.some(v=>v.id===job.id))remove(job);
    for(const candidate of visible){
      if(active.has(candidate.id))continue;
      const job={id:candidate.id,controller:new AbortController(),shown:[],retries:[]};
      active.set(job.id,job);
      for(const layer of candidate.layers)load(job,layer);
    }
  }
  return {
    update(camera,width,height){
      const scale=width*camera.zoom/(camera.right-camera.left);
      detailed=scale>=(detailed?6:8);
      const visible=[];
      if(detailed)for(const candidate of candidates){
        const {min,max}=candidate.bounds;screen.makeEmpty();
        for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])
          screen.expandByPoint(point.set(x,y,z).project(camera));
        if(screen.min.x>.97||screen.max.x<-.97||screen.min.y>.97||screen.max.y<-.97)continue;
        screen.getCenter(point);
        visible.push({...candidate,distance:Math.hypot(point.x*width,point.y*height)});
      }
      visible.sort((a,b)=>a.distance-b.distance);
      const nearest=visible.slice(0,matchMedia('(pointer:coarse)').matches?1:2);
      const next=nearest.map(c=>c.id).sort((a,b)=>a-b).join(',');
      if(next===sequence)return;
      sequence=next;clearTimeout(pendingTimer);
      if(nearest.length)pendingTimer=setTimeout(()=>apply(nearest),140);
      else apply([]);
    },
    pickable(meshes){return meshes.filter(p=>!hiddenMeshes.has(p)).concat([...fineMeshes]);},
    dispose(){clearTimeout(pendingTimer);for(const job of active.values())remove(job);}
  };
}
