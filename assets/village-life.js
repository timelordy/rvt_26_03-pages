import * as T from './vendor/three-orbit-0.180.js?v=roads1';
import {modelStatus} from './model-status.js?v=life1';

// Высота солнца для Казани. Дата и часы в UTC, часовой пояс устройства не влияет.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function sunHeight(now){
  const rad=Math.PI/180,latitude=55.79*rad,longitude=49.12;
  const year=now.getUTCFullYear(),start=Date.UTC(year,0,1);
  const a=2*Math.PI*(now-start-43200000)/(Date.UTC(year+1,0,1)-start);
  const {sin,cos}=Math;
  const minutes=229.18*(.000075+.001868*cos(a)-.032077*sin(a)-.014615*cos(2*a)-.040849*sin(2*a));
  const tilt=.006918-.399912*cos(a)+.070257*sin(a)-.006758*cos(2*a)+.000907*sin(2*a)-.002697*cos(3*a)+.00148*sin(3*a);
  const utcMinutes=now.getUTCHours()*60+now.getUTCMinutes();
  const angle=((utcMinutes+minutes)/4+longitude-180)*rad;
  return Math.asin(sin(latitude)*sin(tilt)+cos(latitude)*cos(tilt)*cos(angle))/rad;
}

// Знаки, окна и ореолы собираются один раз. Текстуры принадлежат конкретной сцене.
export function createLife(scene,houses,sun,sky,redraw){
  const textures=[],lamps=[],windows=[],smoke=[],time={value:0};
  const paint=(w,h,draw)=>{
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;draw(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;textures.push(map);
    return map;
  };
  function panel(map,x,y,z,w,h,angle=0){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    mesh.position.set(x,y,z);mesh.rotation.y=angle;scene.add(mesh);
  }
  const poster=new Image();
  function canteen(x,z){
    const name=paint(1536,256,ctx=>{
      ctx.fillStyle='#ffce17';ctx.fillRect(0,0,1536,256);
      ctx.strokeStyle='#fff7d1';ctx.lineWidth=7;ctx.strokeRect(13,13,1510,230);
      ctx.font='900 160px Arial, sans-serif';ctx.textAlign='center';
      ctx.fillStyle='#c92525';ctx.fillText('ДОБРАЯ СТОЛОВАЯ',768,184,1440);
    });
    panel(name,x,4.52,z,9.78,1.63);
    poster.onload=()=>{
      const map=new T.CanvasTexture(poster);
      map.colorSpace=T.SRGBColorSpace;textures.push(map);
      panel(map,x+3.76,1.48,z+.93,1.94,1.94);
      redraw();
    };
    poster.src=new URL('./dobraya-stolovaya.jpg',import.meta.url).href;
  }
  function sign(label,x,y,z,w,h,angle){
    const map=paint(768,144,ctx=>{
      ctx.fillStyle='#235452';ctx.fillRect(0,0,768,144);
      ctx.strokeStyle='#eacf8a';ctx.lineWidth=5;ctx.strokeRect(6,6,756,132);
      ctx.fillStyle='#fff3c9';ctx.font='bold 92px Georgia, serif';ctx.textAlign='center';
      ctx.fillText(label,384,103,718);
    });
    panel(map,x,y,z,w,h,angle);
  }
  let glow,panes,bulbs,animate,lastDay,lastNight,warmth=0;
  function populate(){
    const lights=(name,geometry,material,items)=>{
      const mesh=new T.InstancedMesh(geometry,material,items.length);
      const obj=new T.Object3D();
      items.forEach(([x,y,z,w=1,h=1,d=1],i)=>{
        obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
      });
      mesh.name=name;scene.add(mesh);return mesh;
    };
    const pool=paint(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,222,127,.95)');g.addColorStop(.43,'rgba(255,180,69,.41)');
      g.addColorStop(1,'rgba(255,158,55,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    glow=lights('pools',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({map:pool,transparent:true,opacity:.68,depthWrite:false}),
      [...lamps.map(([x,,z])=>[x,.224,z,10,1,10]),[220,.227,115.5,13,1,8]]);
    bulbs=lights('lanterns',new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial(),
      lamps.map(([x,y,z])=>[x,y,z,.292,.31,.292]));
    panes=lights('shop-glass',new T.BoxGeometry(),new T.MeshBasicMaterial(),windows);
    animate=motion(scene,smoke);
    animate(0);daylight();
  }
  function houseLights(){
    for(const [id,house] of houses){
      if(modelStatus.get(id)!=='accepted')continue;
      house.traverse(part=>{
        if(part.material?.name==='FacadeGlass')part.material.emissive.set(0xffb451).multiplyScalar(warmth);
      });
    }
  }
  function daylight(){
    const altitude=sunHeight(new Date());
    const day=T.MathUtils.smoothstep(altitude,0,9);
    const night=1-T.MathUtils.smoothstep(altitude,-6,0);
    const dusk=1-day-night;
    const lampsOn=1-T.MathUtils.smoothstep(altitude,-2,4);
    if(day===lastDay&&night===lastNight)return false;
    lastDay=day;lastNight=night;warmth=lampsOn;
    // Дневной, сумеречный и ночной свет плавно сменяют друг друга.
    const blend=(color,bright,low,dark)=>color.set(low).lerp(new T.Color(bright),day).lerp(new T.Color(dark),night);
    blend(sky.color,'#daeefd','#b9bce9','#859fef');
    blend(sky.groundColor,'#988b91','#ae7c90','#8469a0');
    blend(sun.color,'#fff1ce','#ffb369','#a7c7ff');
    sky.intensity=1.86*day+1.42*dusk+.83*night;
    sun.intensity=2.35*day+2.45*dusk+.66*night;
    sun.shadow.bias=-.00035-.00039*dusk;
    sun.position.set(-116*day-182*dusk+96*night,155*day+77*dusk+160*night,90*day+32*dusk-80*night);
    sun.position.setLength(224).add(sun.target.position);
    glow.visible=lampsOn>0;glow.material.opacity=lampsOn*(.51+.26*night);
    bulbs.material.color.set('#f3deaf').lerp(new T.Color('#fff5b0'),lampsOn);
    panes.material.color.set('#84bdcf').lerp(new T.Color('#ffcd72'),lampsOn);
    houseLights();return true;
  }
  return {lamps,windows,smoke,sign,canteen,time,populate,daylight,houseLights,
    update(t){time.value=t;animate(t);},dispose(){poster.onload=null;textures.forEach(t=>t.dispose());}};
}

// Для каждой формы число движущихся деталей постоянно. Цвет задается в первом кадре.
function motion(scene,smoke){
  const obj=new T.Object3D(),a=new T.Vector3(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
  const matte=new T.MeshStandardMaterial({flatShading:true,roughness:.9});
  const shapes=[];
  function batch(name,geometry,material=matte){
    const state={index:0,mesh:null,entries:[],name,geometry,material};
    shapes.push(state);
    return color=>{
      obj.updateMatrix();
      if(state.mesh)state.mesh.setMatrixAt(state.index++,obj.matrix);
      else state.entries.push([obj.matrix.clone(),new T.Color(color)]);
    };
  }
  const rail=batch('movement',new T.BoxGeometry());
  const round=batch('scenery',new T.IcosahedronGeometry(1,1));
  const shine=batch('ripples',new T.BoxGeometry(),new T.MeshBasicMaterial());
  const cloud=batch('steam',new T.IcosahedronGeometry(1,0),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.28}));
  function oval(p,x,y,z,c,shape=round){
    obj.position.fromArray(p);obj.rotation.set(0,0,0);obj.scale.set(x,y,z);shape(c);
  }
  function line(p,q,width,color){
    a.fromArray(p);v.fromArray(q).sub(a);
    obj.position.copy(a).addScaledVector(v,.5);obj.scale.set(width,v.length(),width);
    obj.quaternion.setFromUnitVectors(up,v.normalize());rail(color);
  }
  const navy='#344860',white='#ffefd2',red='#e45450';
  return t=>{
    for(const shape of shapes)shape.index=0;
    const sail=(angle,r,w)=>[257+Math.cos(angle)*r-Math.sin(angle)*w,12.76+Math.sin(angle)*r+Math.cos(angle)*w,-13.68];
    for(let i=0;i<4;i++){
      const a=.5+t*.265+i*Math.PI/2;
      line(sail(a,0,0),sail(a,10.5,0),.32,'#77442f');
      line(sail(a,2.7,1.96),sail(a,10.5,1.96),.148,'#8e563d');
      for(let j=0;j<=13;j++){
        const r=2.79+j*.58;
        line(sail(a,r,0),sail(a,r,1.96),.39,white);
      }
    }
    oval([257,12.76,-13.68],.79,.79,.73,red);
    for(let i=0;i<7;i++){
      const x=157+133*Math.sin(t*.046)+Math.abs(i-3)*2.12,z=103+62*Math.sin(.072*t+.4)+i*2.15;
      const y=20+1.94*Math.sin(t+.62*i);
      for(const s of [-1,1])line([x,y,z],[x+.25,y+.53*Math.sin(5.2*t+i),z+s*1.04],.148,navy);
    }
    for(const [x,y,z] of smoke)for(let i=0;i<6;i++){
      const k=(i/6+t*.247)%1,r=.29+1.2*k;
      oval([x+3.1*k*k,y+6.6*k,z+.28*Math.sin(k*9)],r,.76*r,r,'#f8f6e8',cloud);
    }
    for(let i=0;i<44;i++){
      const u=Math.sin(i*1.139),v=Math.cos(i*1.139),r=(i%9+1)/11;
      const w=.051+Math.pow(.5+.5*Math.sin(t*2.55+i*12.3),3)*1.25;
      oval([-18+r*u*20,.119,126+r*v*26+.22*Math.sin(t+i)],w,.012,.077,'#b3eff0',shine);
    }
    for(const state of shapes){
      if(!state.mesh){
        const {name,geometry,material,entries}=state;
        const mesh=state.mesh=new T.InstancedMesh(geometry,material,entries.length);
        mesh.name=name;mesh.frustumCulled=false;
        entries.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
        entries.length=0;scene.add(mesh);
      }
      state.mesh.instanceMatrix.needsUpdate=true;
    }
  };
}
