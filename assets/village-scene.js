import * as T from './vendor/three-orbit-0.180.js?v=roads1';
import {createLife} from './village-life.js?v=lights1';
import {buildVillage} from './village-model.js?v=lights1';
import {createField} from './village-field.js?v=lights1';
import {createVillageFocus} from './village-focus.js?v=lights1';
import {finishHouseSurface} from './village-surfaces.js?v=lights1';
import {createCloseViews} from './village-close.js?v=lights1';
import {yards} from './yard-layouts.js?v=ars22';
import {modelStatus} from './model-status.js?v=ars22';
import {modelAnchors,residentialBounds,modelVersion} from './revit-models.js?v=lights1';

function finishMaterials(root,kind){
  const seen=new Set();
  root.traverse(part=>{
    if(!part.isMesh)return;
    for(const mat of [].concat(part.material)){
      if(seen.has(mat)||!mat.color)continue;
      seen.add(mat);
      // Базовый цвет пришел из Revit. Голубое стекло фасада обрабатывается отдельно.
      mat.roughness=.84;
      if(kind==='plot')finishHouseSurface(mat);
      if(mat.transparent&&mat.opacity<.85)mat.roughness=.32;
    }
  });
}

async function loadGeometry(ids,kind,signal) {
  const loader = new T.GLTFLoader();
  const entries = await Promise.all(ids.map(async id => {
    const url = new URL('./revit/'+kind+'-' + String(id).padStart(2,'0') + '.glb', import.meta.url);
    url.searchParams.set('v',modelVersion(id,kind));
    const response = await fetch(url, {signal});
    if (!response.ok) throw new Error('Не удалось загрузить модель участка ' + id);
    const gltf = await loader.parseAsync(await response.arrayBuffer(), '');
    finishMaterials(gltf.scene,kind);
    return [id, gltf.scene];
  }));
  return new Map(entries);
}

export function loadHouses(assignments,signal) {
  return loadGeometry([...modelAnchors.keys()].filter(id=>assignments.has(id)&&modelStatus.has(id)),'plot',signal);
}
export function loadYards(assignments,signal) {
  return loadGeometry([...modelAnchors.keys()].filter(id=>assignments.has(id)&&modelStatus.has(id)&&yards[id]?.geometry),'yard',signal);
}

export function mountVillage(host, numbers, data, houses, assignments, gardens, onSelect, onFailure) {
  const renderer = new T.WebGLRenderer({antialias:true, alpha:true, powerPreference:'low-power'});
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  host.prepend(canvas);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const scene=new T.Scene();
  const sky=new T.HemisphereLight();scene.add(sky);
  const {width:W,height:D}=data.world;
  const center=new T.Vector3(W/2,1.5,D/2);
  const sun=new T.DirectionalLight('#fff1ce',2.35);
  sun.position.copy(center).add(new T.Vector3(-116,155,90));
  sun.target.position.copy(center);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-210,right:210,top:193,bottom:-193,far:520});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00035;
  sun.shadow.normalBias=.10;
  scene.add(sun,sun.target);
  // Подъезд и номер участка привязываем к воротам в загруженной модели.
  const plots=data.plots.map(p=>{
    const gate=houses.has(p.id) && yards[p.id]?.gate;
    return gate ? {...p,gate} : p;
  });
  const life=createLife(scene,houses,sun,sky,redraw);
  const meshes=buildVillage(scene,{...data,plots},houses,assignments,gardens,life);
  life.populate();
  const fitField=createField(scene);
  const focus=createVillageFocus(renderer,data.world,houses,life.lamps);
  const outline=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:'#25756c',side:T.DoubleSide}));
  scene.add(outline);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,1700);
  const controls=new T.OrbitControls(camera,canvas);
  controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI*.405;
  controls.minZoom=.48;controls.maxZoom=100;
  controls.enableDamping=false;controls.zoomToCursor=true;controls.screenSpacePanning=false;
  controls.rotateSpeed=.65;controls.panSpeed=.8;
  const homeDirection=new T.Vector3(.215,1.08,1.2).normalize();
  controls.target.copy(center);
  camera.position.copy(center).addScaledVector(homeDirection,480);
  controls.update();
  const labels=plots.map(p=>{
    const [[x1,y1],[x2,y2]]=p.gate;
    const gate=new T.Vector3((x1+x2)/2,.85,D-(y1+y2)/2);
    if(x1===x2)gate.x+=Math.sign(x1-p.origin[0]-p.width/2)*1.1;
    else gate.z-=p.inwardSign*1.1;
    return {
      element:numbers.querySelector('[data-plot-number="'+p.id+'"]'),
      overview:new T.Vector3(p.origin[0]+p.width*.68,.55,D-p.origin[1]-p.inwardSign*5.2),
      gate
    };
  });
  const projected=new T.Vector3();
  let selectedLabel;
  const targets=new Map();
  for(const p of data.plots){
    const house=houses.get(p.id);
    if(house){
      const local=residentialBounds.get(p.id);
      const box=local ? new T.Box3(new T.Vector3(...local[0]),new T.Vector3(...local[1])).translate(house.position) :
        new T.Box3().setFromObject(house,true);
      targets.set(p.id,box);
    }else{
      const [x,y]=p.envelope[0],[x2,y2]=p.envelope[2];
      const center=new T.Vector3((x+x2)/2,2.4,D-(y+y2)/2);
      targets.set(p.id,new T.Box3().setFromCenterAndSize(center,new T.Vector3(10,4.8,9)));
    }
  }
  let frame=0,disposed=false,flight=null,framedId=null;
  const closeViews=createCloseViews(houses,gardens,finishMaterials,()=>{
    life.houseLights();
    renderer.shadowMap.needsUpdate=true;redraw();
  });
  function stopFlight(){flight=null;framedId=null;}
  controls.addEventListener('start',stopFlight);
  // Неподвижная камера не требует повторной раскладки номеров и загрузки деталей.
  const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView=false,timer=0,dirty=true,lastTick=0,elapsed=0;
  function schedule(){
    clearTimeout(timer);
    if(!motionPreference.matches&&inView&&!document.hidden&&!disposed){
      timer=setTimeout(()=>{if(!frame)frame=requestAnimationFrame(draw);},host.clientWidth<600?55:38);
    }else lastTick=0;
  }
  const visibility=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;resume();});
  visibility.observe(host);
  motionPreference.addEventListener('change',schedule);
  function refreshLight(){
    if(!document.hidden&&inView&&life.daylight()){renderer.shadowMap.needsUpdate=true;redraw();}
  }
  function resume(){refreshLight();schedule();}
  const lightTimer=setInterval(refreshLight,60000);
  document.addEventListener('visibilitychange',resume);
  function draw(now){
    frame=0;
    if(disposed)return;
    if(!motionPreference.matches&&inView&&!document.hidden){
      if(lastTick)elapsed+=Math.min(.15,(now-lastTick)*.001);
      lastTick=now;life.update(elapsed);
    }
    schedule();
    if(!dirty&&!flight){focus.render(scene,camera,life.evening);return;}
    dirty=false;
    if(flight){
      const t=T.MathUtils.clamp((now-flight.start)/flight.duration,0,1),ease=t*t*(3-2*t);
      const target=flight.from.clone().lerp(flight.to,ease);
      const angle=flight.yaw+flight.turn*ease;
      const tilt=T.MathUtils.lerp(flight.tilt,flight.endTilt,ease);
      const direction=new T.Vector3(Math.sin(angle),Math.tan(tilt),Math.cos(angle)).normalize();
      moveTo(target,flight.initialZoom*Math.pow(flight.zoom/flight.initialZoom,ease),direction);
      if(t>=1)flight=null;
    }
    fitField(camera,controls.target);
    const width=host.clientWidth,height=host.clientHeight;
    if(!flight)closeViews.update(camera,width,height);
    focus.render(scene,camera,life.evening);
    host.classList.toggle('vm-close',width*camera.zoom/(camera.right-camera.left)>=6);
    const detail=T.MathUtils.clamp((camera.zoom-1)/.8,0,1);
    const distant=camera.zoom<.85, occupied=[];
    const isolated=selectedLabel&&camera.zoom>2&&
      targets.get(Number(selectedLabel.element.dataset.plotNumber)).containsPoint(controls.target);
    const order=distant && selectedLabel ? [selectedLabel,...labels.filter(label=>label!==selectedLabel)] : labels;
    for(const {element,overview,gate} of order){
      if(isolated&&element!==selectedLabel.element){element.hidden=true;continue;}
      projected.lerpVectors(overview,gate,detail).project(camera);
      const x=(projected.x+1)*width/2,y=(1-projected.y)*height/2;
      element.hidden=x<8||x>width-8||y<8||y>height-8;
      if(element.hidden) continue;
      if(distant && occupied.some(([px,py])=>Math.abs(x-px)<(width<600?17:23)&&Math.abs(y-py)<(width<600?14:18))){
        element.hidden=true;
        continue;
      }
      if(distant) occupied.push([x,y]);
      element.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
    }
  }
  function redraw(){dirty=true;if(!frame&&!disposed) frame=requestAnimationFrame(draw);}
  controls.addEventListener('change',redraw);
  function size(){
    const width=host.clientWidth,height=host.clientHeight;
    if(!width||!height) return;
    const aspect=width/height;
    const right=new T.Vector3(homeDirection.z,0,-homeDirection.x).normalize();
    const up=homeDirection.clone().cross(right);
    const h=(Math.abs(right.x)*W+Math.abs(right.z)*D)/aspect;
    const v=Math.abs(up.x)*W+Math.abs(up.z)*D+8;
    const half=Math.max(h,v)*(width<600 ? .512 : .529);
    camera.left=-half*aspect;camera.right=half*aspect;
    camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2,Math.sqrt(2600000/(width*height))));
    renderer.setSize(width,height,false);
    focus.resize(width,height);
    if(framedId!==null)frameTarget(framedId,false);
    redraw();
  }
  const resizer=new ResizeObserver(size);
  resizer.observe(host);size();
  function moveTo(target,zoom,direction) {
    const offset=direction?direction.clone().multiplyScalar(480):camera.position.clone().sub(controls.target);
    controls.target.copy(target);
    camera.position.copy(target).add(offset);
    camera.zoom=T.MathUtils.clamp(zoom,controls.minZoom,controls.maxZoom);
    camera.updateProjectionMatrix();controls.update();redraw();
  }
  function frameTarget(id,animate){
    const box=targets.get(id),target=box.getCenter(new T.Vector3()),span=box.getSize(new T.Vector3());
    const p=plots.find(plot=>plot.id===id);
    const [a,b]=p.gate,side=a[0]===b[0];
    const front=side?Math.sign(a[0]-target.x):p.inwardSign;
    // Смотрим со стороны въезда чуть сбоку, чтобы была видна глубина дома.
    const direction=side?new T.Vector3(front,.59,.42):new T.Vector3(.39,.59,front);
    // Въезд сбоку или за деревьями. У 11-го со стороны улицы глухой торец.
    if([10,11,18,35,39].includes(id))direction.x=-.52;
    if(id===11)direction.z=1;
    if(!houses.has(id))direction.copy(homeDirection);
    direction.normalize();
    const right=new T.Vector3(direction.z,0,-direction.x).normalize();
    const up=direction.clone().cross(right);
    const extent=v=>Math.abs(v.x)*span.x+Math.abs(v.y)*span.y+Math.abs(v.z)*span.z;
    const width=camera.right-camera.left,height=camera.top-camera.bottom;
    // Оставляем запас, чтобы углы корпуса помещались и при последующем вращении.
    const zoom=T.MathUtils.clamp(Math.min(width*.80/extent(right),height*.75/extent(up),
      width*.91/Math.hypot(span.x,span.z),height*.85/span.length()),controls.minZoom,controls.maxZoom);
    framedId=id;
    if(animate && !motionPreference.matches){
      const initial=camera.position.clone().sub(controls.target).normalize();
      const yaw=Math.atan2(initial.x,initial.z);
      const turn=T.MathUtils.euclideanModulo(Math.atan2(direction.x,direction.z)-yaw+Math.PI,2*Math.PI)-Math.PI;
      flight={start:performance.now(),from:controls.target.clone(),to:target,initialZoom:camera.zoom,zoom,
        yaw,turn,tilt:Math.asin(initial.y),endTilt:Math.asin(direction.y),duration:660+100*Math.abs(turn)};
      redraw();
    }else{flight=null;moveTo(target,zoom,direction);}
  }
  function select(id,focus=false){
    const p=data.plots.find(plot=>plot.id===id);
    if(!p) return;
    selectedLabel=labels.find(label=>Number(label.element.dataset.plotNumber)===id);
    const points=p.polygon.map(([x,y])=>new T.Vector3(x,.23,D-y));
    const verts=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      const side=new T.Vector3(b.z-a.z,0,a.x-b.x).normalize().multiplyScalar(.26);
      const q=[a.clone().sub(side),a.clone().add(side),b.clone().add(side),b.clone().sub(side)];
      for(const j of [0,1,2,0,2,3]) verts.push(...q[j].toArray());
    }
    outline.geometry.dispose();outline.geometry=new T.BufferGeometry();
    outline.geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    if(focus)frameTarget(id,true);
    redraw();
  }
  const ray=new T.Raycaster(), touches=new Set();
  let start=null;
  function down(e){
    touches.add(e.pointerId);
    start=touches.size===1&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
  }
  function move(e){if(start && Math.hypot(e.clientX-start.x,e.clientY-start.y)>5) start=null;}
  function up(e){
    touches.delete(e.pointerId);
    if(!start||start.id!==e.pointerId) return;
    const click=start;start=null;
    if(Math.hypot(e.clientX-click.x,e.clientY-click.y)>5)return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
    const hit=ray.intersectObjects(closeViews.pickable(meshes),false)[0];
    const id=hit && hit.object.userData.plotAt(hit);
    if(id) {select(id,true);onSelect(id);}
  }
  function cancel(e){touches.delete(e.pointerId);start=null;}
  function contextLost(e){e.preventDefault();onFailure();}
  function touchMode(e){
    if(e.pointerType==='touch')controls.touches.ONE=host.closest('.vm-expanded')?T.TOUCH.ROTATE:-1;
  }
  canvas.addEventListener('pointerdown',touchMode,true);
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',cancel);
  canvas.addEventListener('webglcontextlost',contextLost);
  function rotate(angle){
    stopFlight();
    const offset=camera.position.clone().sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0),angle);
    camera.position.copy(controls.target).add(offset);controls.update();redraw();
  }
  function reset(){
    stopFlight();
    controls.target.copy(center);camera.position.copy(center).addScaledVector(homeDirection,480);
    camera.zoom=1;camera.updateProjectionMatrix();controls.update();redraw();
  }
  return {
    select, reset, rotate,
    zoom(factor){stopFlight();moveTo(controls.target.clone(),camera.zoom*factor);},
    destroy(){
      disposed=true;clearTimeout(timer);visibility.disconnect();
      motionPreference.removeEventListener('change',schedule);
      clearInterval(lightTimer);document.removeEventListener('visibilitychange',resume);life.dispose();
      cancelAnimationFrame(frame);resizer.disconnect();closeViews.dispose();
      canvas.removeEventListener('pointerdown',touchMode,true);
      canvas.removeEventListener('webglcontextlost',contextLost);
      canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);
      canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',cancel);
      controls.dispose();focus.dispose();
      const resources=new Set();
      scene.traverse(o=>{if(o.geometry) resources.add(o.geometry);if(o.material) resources.add(o.material);if(o.isInstancedMesh) o.dispose();});
      resources.forEach(o=>o.dispose());sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();
    }
  };
}
