import * as T from './vendor/three-orbit-0.180.js?v=roads1';
import {modelStatus} from './model-status.js?v=life1';

const lighting={
  day:['#daeefd','#988b91',1.86,'#fff1ce',2.35,[-116,155,90]],
  evening:['#b9bce9','#ae7c90',1.42,'#ffb369',2.45,[-182,77,32]],
  night:['#859fef','#8469a0',.83,'#a7c7ff',.66,[96,160,-80]]
};

// Знаки, окна и ореолы собираются один раз. Текстуры принадлежат конкретной сцене.
export function createLife(scene,houses,sun,sky,redraw){
  const textures=[],lamps=[],windows=[],residents=[],workers=[],smoke=[],time={value:0};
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
  let glow,panes,bulbs,animate,period='day';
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
      [...lamps.map(([x,,z])=>[x,.224,z,10,1,10]),[231,.227,122.2,12,1,9],[220,.227,115.5,13,1,8]]);
    bulbs=lights('lanterns',new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial(),
      lamps.map(([x,y,z])=>[x,y,z,.292,.31,.292]));
    panes=lights('shop-glass',new T.BoxGeometry(),new T.MeshBasicMaterial(),windows);
    animate=motion(scene,{residents,workers,smoke},pool);
    animate(0);setPeriod(period);
  }
  function houseLights(){
    for(const [id,house] of houses){
      if(modelStatus.get(id)!=='accepted')continue;
      house.traverse(part=>{
        if(part.material?.name==='FacadeGlass')part.material.emissive.set(period==='day'?0x000000:0xffb451);
      });
    }
  }
  function setPeriod(value){
    const [above,below,fill,tint,strength,direction]=lighting[value];
    period=value;
    // На закате тень падает под острым углом. Увеличиваем смещение, чтобы не было полос на земле.
    sun.shadow.bias=value==='evening'?-.00074:-.00035;
    sky.color.set(above);sky.groundColor.set(below);sky.intensity=fill;
    sun.color.set(tint);sun.intensity=strength;
    sun.position.copy(sun.target.position).add(new T.Vector3(...direction));
    glow.visible=value!=='day';
    glow.material.opacity=value==='night'?.77:.51;
    bulbs.material.color.set(glow.visible?'#fff5b0':'#f3deaf');
    panes.material.color.set(glow.visible?'#ffcd72':'#84bdcf');
    houseLights();
  }
  return {lamps,windows,residents,workers,smoke,sign,canteen,time,populate,setPeriod,houseLights,
    update(t){time.value=t;animate(t);},dispose(){poster.onload=null;textures.forEach(t=>t.dispose());}};
}

// Для каждой формы число движущихся деталей постоянно. Цвет задается в первом кадре.
function motion(scene,{residents,workers,smoke},pool){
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
  const round=batch('people',new T.IcosahedronGeometry(1,1));
  const shade=batch('contact-shadows',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:pool,transparent:true,opacity:.46,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  const shine=batch('ripples',new T.BoxGeometry(),new T.MeshBasicMaterial());
  const cloud=batch('steam',new T.IcosahedronGeometry(1,0),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.28}));
  function oval(p,x,y,z,c,shape=round){
    obj.position.fromArray(p);obj.rotation.set(0,0,0);obj.scale.set(x,y,z);shape(c);
  }
  function line(p,q,width,color,shape=rail){
    a.fromArray(p);v.fromArray(q).sub(a);
    obj.position.copy(a).addScaledVector(v,.5);obj.scale.set(width,v.length(),width);
    obj.quaternion.setFromUnitVectors(up,v.normalize());shape(color);
  }
  const navy='#344860',white='#ffefd2',saffron='#ffba36',red='#e45450',skin='#e2ac80';
  function person(x,z,dir,coat,phase,role='walk'){
    const p=(u,y,w=0)=>role==='work'?[x+w,y+.17,z-dir*u]:[x+dir*u,y+.18,z+dir*w];
    const ride=role==='ride',work=role==='work',dog=role==='dog';
    const ground=work?.175:.19;
    oval([x,ground,z],ride?2.45:1.55,1,.96,'#19202e',shade);
    if(dog)oval([x+dir*1.38,ground,z+dir*.79],1.51,1,.83,'#19202e',shade);
    const stride=Math.sin(phase),lift=Math.cos(phase);
    const y=ride?1.14:work?.85:.86+Math.abs(lift)*.06;
    const lean=ride?.23:work?.13+.07*stride:.03;
    const tint=dog?'#ab7156':skin;
    oval(p(lean,y+.35),.24,.42,.265,coat);
    oval(p(lean*1.6,y+.87),.21,.246,.21,tint);
    oval(p(lean*1.6-.029,y+.987),.228,.161,.225,work?saffron:navy);
    if(work||ride)oval(p(lean*1.6+.121,y+.982),.218,.041,.197,work?saffron:navy);
    for(const s of [-1,1]){
      const foot=p(ride?.13+s*.197*lift:work?s*.22:s*.32*stride,ride?.41+s*.197*stride:.073+(work?0:Math.max(0,-s*lift)*.16),s*.13);
      const knee=p(ride?.376+s*.12*lift:.066+(work?0:s*.16*stride),ride?.79+s*.12*stride:.49,s*.125);
      line(p(0,y,s*.117),knee,.17,navy);line(knee,foot,.13,navy);
      oval(foot,.172,.081,.099,white);
      const hand=p(ride?.64:work?.55:dog&&s===1?.37:-s*.24*stride,ride?1.26:work?1.14+.24*stride:1.04,s*.296);
      line(p(lean,y+.536,s*.205),hand,.134,coat);
      oval(hand,.085,.089,.089,tint);
    }
    if(work){
      line(p(.55,1.14+.24*stride,.296),p(.78,1.17+.33*stride,.296),.071,'#875437');
      oval(p(.78,1.17+.33*stride,.296),.091,.139,.084,navy,rail);
    }
    if(dog){
      const fur='#b56e39';
      line(p(.37,1.04,.296),p(1.48,.57,.79),.027,navy);
      oval(p(1.38,.397,.79),.437,.211,.193,fur);
      oval(p(1.74,.61,.79),.226,.218,.204,fur);
      oval(p(1.929,.56,.79),.119,.09,.136,white);
      oval(p(2.035,.579,.79),.054,.058,.053,navy);
      for(const s of [-1,1]){
        oval(p(1.677,.68,.79+s*.15),.087,.165,.08,'#713c25');
        for(const k of [-1,1]){
          const u=1.38+k*.23;
          line(p(u,.38,.79+s*.12),p(u+s*k*.17*stride,.035,.79+s*.12),.094,fur);
        }
      }
      line(p(1.02,.41,.79),p(.79,.72,.79+.13*lift),.098,fur);
    }
    if(ride){
      for(const u of [-.56,.74]){
        const hub=p(u,.396);
        for(let i=0;i<16;i++){
          const rim=j=>p(u+.36*Math.cos(j*Math.PI/8),.396+.36*Math.sin(j*Math.PI/8));
          line(rim(i),rim(i+1),.061,navy);
          if(i%4===0)line(hub,rim(i-phase),.023,white);
        }
        line(hub,p(.13,.41),.064,red);line(hub,p(u<0?-.06:.59,1.07),.073,red);
      }
      line(p(.13,.41),p(-.06,1.07),.07,red);line(p(.13,.41),p(.59,1.07),.07,red);
      line(p(-.06,1.07),p(.59,1.07),.06,red);line(p(.59,1.07),p(.64,1.27),.06,navy);
      line(p(.64,1.27,-.32),p(.64,1.27,.32),.054,navy);
    }
  }
  // Короткие маршруты не выходят за границы мощения у киоска и фонтана.
  const strolls=[
    [77.1,92.9,116.22,1.08,1.52,'#6895ab'],
    [211,251,118.62,1.17,56.6,'#d98464'],
    [211,251,119.42,1.17,55.12,'#e7bd72']
  ];
  return t=>{
    for(const shape of shapes)shape.index=0;
    for(const [start,end,z,speed,offset,color] of strolls){
      const length=end-start,step=(offset+t*speed)%(2*length);
      const x=end-Math.abs(length-step);
      person(x,z,step<length?1:-1,color,t*speed*4.58+offset);
    }
    for(const [center,role,speed,offset,color,lane] of [[85,'dog',1.31,13,red,-1.02],
      [85,'ride',3.3,70,'#439aab',1.04],[231,'walk',1.44,53,'#bf7894',.55],[231,'ride',3.08,111,saffron,-.76]]){
      const step=(t*speed+offset)%224,dir=step>112?-1:1;
      const x=center+56-Math.abs(112-step);
      const bend=Math.max(0,1-Math.abs(x-center)/38);
      const z=118+lane+(center===85?1:-1)*.95*bend*bend*(3-2*bend);
      person(x,z,dir,color,t*speed*(role==='ride'?1.5:3.72),role);
    }
    workers.forEach(([x,z,side],i)=>person(x,z,side,i%2?saffron:'#ec7443',4.4*t+i,'work'));
    residents.forEach(([x,z],i)=>{
      const phase=t*.15+i;
      person(x+4*Math.sin(phase),z,Math.sign(Math.cos(phase))||1,red,4.7*t+i);
    });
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
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const jet=u=>[231+Math.cos(a)*(.18+1.51*u),1.52+3.42*u-4.32*u*u,122.2+Math.sin(a)*(.18+1.12*u)];
      for(let j=0;j<9;j++)line(jet(j/9),jet((j+1)/9),.055,'#a2e3ee');
      oval(jet((t*1.32+i*.38)%1),.072,.106,.08,'#ebffff',shine);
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
