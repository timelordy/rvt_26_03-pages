import * as T from './vendor/three-orbit-0.180.js?v=roads1';
import {brookX} from './village-roads.js?v=life1';

// Используем одни и те же изгибы для берегов, колеи и объектов вдоль них.
const brook='-48.0 + 19.0*sin(z*.014) + 8.0*sin(z*.034+.5)';
const fieldFunctions=`
  varying vec2 fieldXZ;
  float brookX(float z){return ${brook};}
  float highwayX(float z){return 386.+23.*sin(z*.010)+14.*sin(z*.024-.5);}
  float laneZ(float x){
    float t=x-highwayX(180.);
    return 180.+13.*(1.-cos(t*.014))+23.*(1.-cos(t*.006));
  }
  float fieldHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float fieldNoise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(fieldHash(i),fieldHash(i+vec2(1,0)),f.x),
               mix(fieldHash(i+vec2(0,1)),fieldHash(i+vec2(1,1)),f.x),f.y);
  }
  float stripe(float phase){
    return cos(phase)*(1.0-smoothstep(.6,3.0,fwidth(phase)));
  }
  vec3 fieldColor(vec2 p){
    vec2 farm=vec2(p.x+.17*p.y+7.0*sin(p.y*.014),p.y-.14*p.x+8.0*sin(p.x*.015));
    float v=farm.y/94.+.18*sin(farm.y*.014)+.13*sin(farm.y*.023);
    float row=floor(v);
    float width=row==0.?145.:mix(85.,196.,fieldHash(vec2(row,6.4)));
    float shift=row==0.?.5:fieldHash(vec2(row,3.8))*3.6;
    vec2 grid=vec2(farm.x/width+shift,v);
    vec2 cell=floor(grid), f=fract(grid);
    float seed=fieldHash(cell);
    vec3 sage=vec3(.46,.69,.43), wheat=vec3(.85,.76,.49), meadow=vec3(.57,.74,.43);
    vec3 crop=mix(sage,wheat,smoothstep(.24,.76,seed));
    if(seed<.25)crop=mix(vec3(.39,.65,.46),sage,seed*4.);
    if(seed>.92)crop=vec3(.68,.75,.49);
    // У въезда с востока лежит скошенное поле с рулонами.
    if(cell.x==3.0 && cell.y==0.0)crop=wheat;
    float angle=seed>.48?.28:1.28;
    float rows=dot(p,vec2(cos(angle),sin(angle)));
    vec2 margin=min(f,1.-f)*vec2(width,94.);
    float rim=min(margin.x,margin.y);
    crop+=mix(.012*stripe(rim*3.1),.012*stripe(rows*2.7)+.008*stripe(rows*.49),smoothstep(3.,7.,rim));
    crop=mix(vec3(.54,.70,.42),crop,smoothstep(.2,2.4,rim));
    vec2 outside=max(abs(p-vec2(162.5,120.))-vec2(148.,98.),0.);
    float apron=smoothstep(0.,28.,length(outside)+5.*sin(p.x*.04)*sin(p.y*.035));
    vec3 color=mix(meadow,crop,apron);
    float water=abs(p.x-brookX(p.y)), channel=2.3+.6*sin(p.y*.028);
    color=mix(color,vec3(.56,.66,.45),1.-smoothstep(channel+1.,channel+11.,water));
    color=mix(color,vec3(.74,.72,.56),1.-smoothstep(channel,channel+1.6,water));
    color=mix(color,vec3(.38,.72,.74)+.020*stripe(p.y*1.6+p.x*.15),1.-smoothstep(channel-.35,channel+.25,water));
    float road=abs(p.y-laneZ(p.x)),start=smoothstep(-1.,1.,p.x-highwayX(180.));
    color=mix(color,vec3(.76,.71,.56),start*(1.-smoothstep(2.1,3.05,road)));
    color=mix(color,vec3(.86,.80,.65),start*(1.-smoothstep(.19,.62,abs(road-1.08))));
    color+=(fieldNoise(p*.09)-.5)*.032+(fieldNoise(p*.021)-.5)*.040;
    float slope=.23*cos(p.y*.010)+.336*cos(p.y*.024-.5);
    float hwy=abs(p.x-highwayX(p.y))*inversesqrt(1.+slope*slope);
    float aa=max(.12,fwidth(hwy)*.65);
    color=mix(color,vec3(.74,.72,.64),1.-smoothstep(6.4-aa,6.4+aa,hwy));
    color=mix(color,vec3(.50,.53,.52),1.-smoothstep(4.65-aa,4.65+aa,hwy));
    float edges=1.-smoothstep(.10,.10+aa,abs(hwy-4.25));
    float dash=(1.-smoothstep(.10,.10+aa,hwy))*(1.-smoothstep(2.,2.25,abs(mod(p.y,10.)-5.)));
    color=mix(color,vec3(.88,.87,.79),max(edges,dash)*min(1.,.26/aa));
    return mix(color,vec3(.76,.79,.69),smoothstep(260.,1050.,length(p-vec2(162.5,120.)))*.76);
  }
`;

// Края гряд плавно сходят к нулю до дороги, русла ручья и границ застройки.
const ridges=[
  [35,-93,70,53,19],[109,-88,79,44,13],[232,-160,99,42,18],[309,-59,52,19,7],
  [-87,163,31,61,14],[-104,257,42,74,21],[340,80,19,57,9],
  [229,314,79,58,18],[316,309,62,47,12],[196,394,106,65,21],
  [40,294,57,42,9],[478,87,46,74,12]
];
function elevation(x,z){
  let y=0;
  for(const [cx,cz,w,d,h] of ridges){
    const u=(x-cx)/w,v=(z-cz)/d;
    const r=u*u+v*v+.16*u*v;
    if(r<1)y+=h*(1-r)**2;
  }
  return y;
}

export function createField(scene){
  const cols=138,rows=126,step=6;
  const geometry=new T.PlaneGeometry(cols*step,rows*step,cols,rows).rotateX(-Math.PI/2);
  geometry.translate(156,-.025,120);
  const position=geometry.getAttribute('position');
  for(let i=0;i<position.count;i++)
    position.setY(i,elevation(position.getX(i),position.getZ(i))-.025);
  geometry.computeVertexNormals();
  const material=new T.MeshStandardMaterial({roughness:1});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 fieldXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfieldXZ=position.xz;');
    shader.fragmentShader=fieldFunctions+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb=pow(fieldColor(fieldXZ),vec3(2.2));');
  };
  const mesh=new T.Mesh(geometry,material);
  mesh.name='field';mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]], point=new T.Vector3(), direction=new T.Vector3();
  const groundY=-.025;
  return function fitField(camera,target){
    // Лучи из четырех углов кадра дают видимую часть горизонтальной земли.
    camera.getWorldDirection(direction);
    const height=(camera.top-camera.bottom)/(2*camera.zoom);
    const depth=height*Math.hypot(direction.x,direction.z)/Math.abs(direction.y);
    const distance=Math.max(480,depth+Math.abs(target.y-groundY)/Math.abs(direction.y)+64);
    camera.position.copy(target).addScaledVector(direction,-distance);
    const far=distance*2+128;
    if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}
    camera.updateMatrixWorld();
    // Растягиваем только крайние плоские ячейки, чтобы за кадром не было обрыва.
    let x0=-258,x1=570,z0=-258,z1=498;
    for(const [x,y] of corners){
      point.set(x*1.005,y*1.005,0).unproject(camera);
      point.addScaledVector(direction,(groundY-point.y)/direction.y);
      x0=Math.min(x0,point.x);x1=Math.max(x1,point.x);
      z0=Math.min(z0,point.z);z1=Math.max(z1,point.z);
    }
    const last=rows*(cols+1);
    if(position.getX(0)===x0&&position.getX(cols)===x1&&position.getZ(0)===z0&&position.getZ(last)===z1)return;
    for(let i=0;i<=last;i+=cols+1){position.setX(i,x0);position.setX(i+cols,x1);}
    for(let i=0;i<=cols;i++){position.setZ(i,z0);position.setZ(i+last,z1);}
    position.needsUpdate=true;
  };
}

export function countrysideDetails({tree,roll}){
  for(const z of [-170,-72,20,235,365]){
    const x=brookX(z);
    tree(x+6,z,6.6,3,false,6.2);
    tree(x+9,z+5.1,4.2,5,false,4.4);
    tree(x-5.8,z-3.1,1.3,1,false,2.8);
  }
  for(const [x,z] of [[364,64],[378,66],[392,68],[373,83],[393,85],[406,102]]){
    roll(x,z,.25);
  }
  // Посадки оставляют просветы у дорог, мельницы и теплиц.
  for(const [x0,z0,dx,dz,count] of [
    [-16,-43,5.4,-.78,34],[89,-30,4.7,-.34,14],[274,-52,4.8,-.52,17],
    [-65,97,-.41,5.1,29],[326,24,.47,5.1,24],[175,258,5.7,.58,29],
    [1,257,4.9,.45,15],[293,277,4.1,.64,15],[412,92,3.8,.82,13]
  ]){
    for(let i=0;i<count;i++){
      const seed=i+Math.abs(x0);
      if(seed%13===4)continue;
      const x=x0+i*dx+1.6*Math.sin(seed*3.48),z=z0+i*dz+2.35*Math.cos(seed*1.74);
      const h=4.8+1.4*Math.cos(seed*1.24)+1.85*(seed%3);
      tree(x,z,h,seed,seed%5===1,4.8+.45*(seed%4),false,elevation(x,z)-.13);
    }
  }
  tree(330,178,5.8,1,false,5.7);
  tree(337,181,4.5,2,false,4.3);
  tree(473,212,7.4,5,false,6.3);
}
