import * as T from './vendor/three-orbit-0.180.js';
import {modelStatus} from './model-status.js';

// Координата z растет к югу, как вертикальная ось плана на экране.
export function buildVillage(scene, {world, plots, cards}, assignments) {
  const meshes = [], batches = new Map(), vertices = [], colors = [], facePlots = [];
  const geometries = {
    box: new T.BoxGeometry(1, 1, 1),
    crown: new T.IcosahedronGeometry(1, 0),
    fir: new T.ConeGeometry(1, 1, 7),
    trunk: new T.CylinderGeometry(.8, 1, 1, 7),
  };
  const material = new T.MeshStandardMaterial({roughness: 1, flatShading: true});
  let plotId = 0;
  const transform = new T.Object3D();
  function instance(shape, color) {
    if (!batches.has(shape)) batches.set(shape, []);
    transform.updateMatrix();
    batches.get(shape).push({matrix: transform.matrix.clone(), color, plotId});
  }
  function solid(shape, x, y, z, width, height, depth, color, angle = 0) {
    transform.position.set(x, y, z);
    transform.rotation.set(0, angle, 0);
    transform.scale.set(width, height, depth);
    instance(shape, color);
  }
  function box(x, y, z, w, h, d, color) {
    solid('box', x, y, z, w, h, d, color);
  }
  const up = new T.Vector3(0, 1, 0);
  function beam(a, b, size, color) {
    const direction = new T.Vector3(...b).sub(new T.Vector3(...a));
    transform.position.set(...a).addScaledVector(direction, .5);
    transform.scale.set(size, direction.length(), size);
    transform.quaternion.setFromUnitVectors(up, direction.normalize());
    instance('box', color);
  }
  function triangle(a, b, c, color) {
    vertices.push(...a, ...b, ...c);
    const tint = new T.Color(color);
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
    facePlots.push(plotId);
  }
  function face(a, b, c, d, color) {
    triangle(a, b, c, color);
    triangle(a, c, d, color);
  }
  function lawn(points, tint) {
    const loop = points.map(([x, y]) => new T.Vector2(x, world.height - y));
    for (const [a,b,c] of T.ShapeUtils.triangulateShape(loop, [])) {
      const xyz = i => [loop[i].x, .10, loop[i].y];
      triangle(xyz(c), xyz(b), xyz(a), tint);
    }
  }
  function tree(x, z, size, seed, conifer = false) {
    const greens = ['#687e4c','#829458','#557757','#98a45e','#748953'];
    const tint = greens[seed % greens.length];
    solid('trunk',x,size*.33,z,size*.046,size*.65,size*.046,'#786348');
    if (conifer) {
      solid('fir',x,size*.50,z,size*.31,size*.65,size*.31,tint,seed);
      solid('fir',x,size*.76,z,size*.23,size*.54,size*.23,'#557457',seed+.3);
    } else {
      solid('crown',x,size*.72,z,size*.37,size*.43,size*.35,tint,seed);
      solid('crown',x+size*.17,size*.59,z+size*.09,size*.28,size*.26,size*.27,tint,seed+.8);
      solid('crown',x-size*.16,size*.7,z-size*.085,size*.24,size*.31,size*.25,greens[(seed+1)%greens.length],seed+.3);
    }
  }
  const tile = ['#a8442f','#315e70','#4e6354','#865437','#5b5267','#326a65','#843f4e','#475364','#a97837','#804d37','#466486'];
  const plaster = ['#cf9b52','#dcbe93','#83a9b5','#a85a47','#c3d1ba','#e3c36a','#719e8d','#deaa90','#b6bacd','#9d795e','#bcc7a4','#c7aa91','#8dabb0'];
  const wood = '#99704d', woodLight = '#c69a68', glass = '#50717a', trim = '#ece4d0';
  function roof(x,z,w,d,y,pitch,kind,color,wall) {
    const l=x-w/2-.28, r=x+w/2+.28, f=z+d/2+.28, b=z-d/2-.28, top=y+pitch;
    if (kind==='flat') {
      box(x,y+.12,z,w+.45,.34,d+.45,color);
    } else if (kind==='shed') {
      face([l,y,b],[l,y,f],[r,top,f],[r,top,b],color);
      for (const v of [f,b]) triangle([l,y,v],[r,y,v],[r,top,v],wall);
      face([r,y,f],[r,y,b],[r,top,b],[r,top,f],wall);
    } else if (kind==='hip') {
      const span=Math.min(w*.28,d*.30);
      const ridgeF=[x,top,f-span], ridgeB=[x,top,b+span];
      face([l,y,f],[l,y,b],ridgeB,ridgeF,color);
      face([r,y,b],[r,y,f],ridgeF,ridgeB,color);
      triangle([l,y,f],ridgeF,[r,y,f],color);
      triangle([r,y,b],ridgeB,[l,y,b],color);
    } else {
      for (const v of [f,b]) triangle([l,y,v],[r,y,v],[x,top,v],wall);
      face([l,y,f],[l,y,b],[x,top,b],[x,top,f],color);
      face([x,top,f],[x,top,b],[r,y,b],[r,y,f],color);
      box(x,top+.035,z,.19,.15,d+.7,color);
    }
  }
  function unfinishedRoof(x,z,w,d,h,pitch,kind,color) {
    const eave=h+.45, low=z-d/2-.28, high=z+d/2+.28;
    const left=x-w/2-.28, right=x+w/2+.28;
    const hipSpan=Math.min(w*.28,d*.30);
    function ridge(line){
      if(kind==='flat') return [right,eave,line];
      if(kind==='shed') return [right,eave+pitch,line];
      const rise=kind==='hip'?Math.min(1,(line-low)/hipSpan,(high-line)/hipSpan):1;
      return [x,eave+pitch*rise,line];
    }
    for (let i=0;i<=4;i++) {
      const line=low+i*(high-low)/4, apex=ridge(line);
      beam([left,eave,line],apex,.20,woodLight);
      if(apex[0]!==right) beam(apex,[right,eave,line],.20,woodLight);
      if(kind!=='flat') beam([left,eave,line],[right,eave,line],.15,wood);
    }
    for (const edge of [left,right]) box(edge,eave,z,.22,.24,high-low,wood);
    // Уложена половина покрытия, вторая половина остается открытой до приемки.
    const half=z;
    const breaks=kind==='hip'?[low,low+hipSpan,half]:[low,half];
    for(let i=1;i<breaks.length;i++){
      const a=breaks[i-1], b=breaks[i], ra=ridge(a), rb=ridge(b);
      ra[1]+=.14;rb[1]+=.14;
      face([left,eave+.14,a],[left,eave+.14,b],rb,ra,color);
      if(ra[0]!==right) face(ra,rb,[right,eave+.14,b],[right,eave+.14,a],color);
    }
  }
  function windowAt(x,y,z,side=false) {
    box(x,y,z,side?.22:1.75,1.52,side?1.75:.22,trim);
    box(x,y,z,side?.265:1.48,1.25,side?1.48:.265,glass);
    box(x,y,z,side?.28:.08,1.25,side?.08:.28,trim);
  }
  function house(p,card,accepted) {
    const xs=p.envelope.map(v=>v[0]), zs=p.envelope.map(v=>world.height-v[1]);
    const x=(Math.min(...xs)+Math.max(...xs))/2, z=(Math.min(...zs)+Math.max(...zs))/2;
    const n=p.inwardSign, w=8.4+(p.id%4)*.65, d=9.4+(p.id%3)*.65;
    const floors=card?.floors ?? (p.id%2+1), h=floors===2?5.8:3.2;
    const wall=plaster[(p.id+2*p.row)%plaster.length], top=tile[(p.id+3*p.row)%tile.length];
    const f=z+n*d/2, level=.45, pitch=2.3;
    box(x,.24,z,w+.36,.40,d+.36,'#aa9f89');
    box(x,h/2+level,z,w,h,d,wall);
    if(!accepted) unfinishedRoof(x,z,w,d,h,pitch,card?.roof,top);
    else {
      const kind=card?.roof ?? ['gable','hip','shed'][p.id%3];
      roof(x,z,w,d,h+level,pitch,kind==='dual'?'gable':kind,top,wall);
      if(kind==='dual') {
        const wingX=x+w*.34, wingZ=f+n*.45;
        box(wingX,1.59,wingZ,3.4,2.8,3.1,wall);
        roof(wingX,wingZ,3.4,3.1,3.04,1.15,'gable',top,wall);
      }
      if(kind!=='flat') box(x+w*.23,h+pitch+.17,z-d*.18,.62,1.6,.72,'#8e745f');
      if(kind==='gable'||kind==='dual') {
        for(let i=1;i<=5;i++) {
          const line=z-d/2+i*d/6, y=h+level;
          beam([x-w/2-.28,y+.025,line],[x,y+pitch+.025,line],.045,top);
          beam([x+w/2+.28,y+.025,line],[x,y+pitch+.025,line],.045,top);
        }
      }
    }
    for(let i=0;i<floors;i++) {
      const y=1.92+i*2.7;
      windowAt(x-w*.27,y,f);
      if(i || card?.roof!=='dual') windowAt(x+w*.28,y,f);
      for(const t of [-1,1]) {
        windowAt(x-w/2,y,z+t*d*.26,true);
        windowAt(x+w/2,y,z+t*d*.26,true);
        windowAt(x+t*w*.23,y,z-n*d/2);
      }
    }
    box(x,1.57,f,1.2,2.25,.25,'#635642');
    box(x,.22,f+n*.9,2.4,.38,1.65,'#c7b596');
    box(x,2.76,f+n*.57,2.3,.18,1.45,top);
    box(x,.18,z-n*(d/2+1.05),w*.58,.22,2.5,'#c49d72');
    if(p.id%3!==1){
      const deck=z-n*(d/2+1.15), length=w*.62;
      for(const side of [-1,1]) {
        box(x+side*length*.46,1.48,deck-n*1.04,.17,2.65,.17,wood);
        box(x,2.78,deck+side*1.04,length,.17,.16,wood);
      }
      for(let i=0;i<6;i++) box(x-length*.5+i*length/5,2.90,deck,.17,.15,2.45,woodLight);
    }
  }
  const boardW=world.width-3, boardD=world.height-9, mx=world.width/2, mz=world.height/2;
  box(mx,-1.85,mz,boardW,3.7,boardD,'#b7a283');
  box(mx,-.16,mz,boardW+.05,.36,boardD+.05,'#a8b88b');
  for(const z of [63,171]) {
    box(158,.041,z,300,.07,10.3,'#ccc6b0');
    box(158,.089,z,300,.045,7.3,'#939997');
  }
  for(const x of [12,158,304]) {
    box(x,.04,120,9.3,.065,211,'#ccc6b0');
    box(x,.09,120,6.6,.05,211,'#939997');
  }
  for(const z of [63,171]) for(let x=22;x<299;x+=10) {
    if(Math.abs(x-158)>7) box(x,.131,z,3.2,.03,.19,'#ebe2c6');
  }
  for(const z of [63,171]) for(const x of [44,104,181,238,282]) {
    box(x,1.75,z-4.55,.14,3.4,.14,'#5d6e65');
    box(x,3.42,z-4.13,.14,.12,.92,'#5d6e65');
    box(x,3.40,z-3.77,.38,.16,.55,'#e1ddc2');
  }
  for(const x of [85,232]) {
    box(x,.07,118,127,.08,2.1,'#e1cfad');
    for(let k=-4;k<=4;k++) {
      tree(x+k*13,114.3,4.4+(k+4)%3,k+5);
      if(k%2===0) box(x+k*13,.52,120.4,2.1,.55,.65,wood);
    }
  }
  for(let i=0;i<26;i++) {
    const x=8+i*12;
    tree(x,8.5+Math.sin(i)*2,5.4+(i%4)*.7,i,true);
    tree(x,231+Math.sin(i*2)*2,5.3+(i%3)*.8,i+4,i%3!==0);
  }
  const grass=['#a5bb8c','#cdbb88','#a1bba4','#c4aa8f','#a3b9bb'];
  for(const p of plots) {
    plotId=p.id;
    lawn(p.polygon,grass[p.zone]);
    const boundary=p.polygon.map(([x,y])=>[x,world.height-y]);
    for(let i=0;i<boundary.length;i++){
      const [x,z]=boundary[i], [endX,endZ]=boundary[(i+1)%boundary.length];
      const dx=endX-x, dz=endZ-z;
      solid('box',x+dx/2,.132,z+dz/2,Math.hypot(dx,dz),.048,.43,'#5e705b',-Math.atan2(dz,dx));
    }
    if(p.tree) tree(p.tree[0],world.height-p.tree[1],5.7,p.id);
    if(!assignments.has(p.id) || !modelStatus.has(p.id)) continue;
    const accepted=modelStatus.get(p.id)==='accepted';
    const [ox,oy]=p.origin, n=p.inwardSign;
    const X=a=>ox+a, Z=b=>world.height-oy-n*b;
    const gate=(p.gate[0][0]+p.gate[1][0])/2;
    const centerX=(p.envelope[0][0]+p.envelope[2][0])/2;
    const dz=Math.abs(p.envelope[0][1]-p.envelope[2][1])/2+Math.abs(oy-p.envelope[0][1]);
    const walkEnd=dz-5;
    box(gate,.142,(Z(-3.1)+Z(walkEnd))/2,2.65,.07,walkEnd+3.1,'#d7c6a6');
    box((gate+centerX)/2,.145,Z(walkEnd),Math.abs(centerX-gate)+1,.07,1.3,'#d7c6a6');
    // У каждой изгороди остается разрыв напротив ворот из карточки участка.
    for(let i=0;i<boundary.length;i++){
      const a=boundary[i], b=boundary[(i+1)%boundary.length];
      const hedge=(x1,z1,x2,z2)=>{
        const len=Math.hypot(x2-x1,z2-z1);
        if(len<.2) return;
        solid('box',(x1+x2)/2,.55,(z1+z2)/2,len,.85,.39,'#79895e',-Math.atan2(z2-z1,x2-x1));
      };
      if(Math.abs(a[1]-Z(0))<.01 && Math.abs(b[1]-Z(0))<.01){
        hedge(Math.min(a[0],b[0]),a[1],gate-2.1,a[1]);
        hedge(gate+2.1,a[1],Math.max(a[0],b[0]),a[1]);
      } else hedge(...a,...b);
    }
    const card=cards.find(c=>c.id===assignments.get(p.id)?.cardId);
    house(p,card,accepted);
    const back=p.depth-5.3, yard=p.conditionTitle;
    tree(X(p.width-5),Z(back),5.0+p.id%3,p.id+2,p.id%4===0);
    if(p.id%3!==0) tree(X(4.5),Z(back-1.6),5.4,p.id);
    if(yard==='Дождевой сад') {
      const gx=X(p.width*.5),gz=Z(back);
      box(gx,.16,gz,3,.12,2,'#829771');
      solid('trunk',gx,.25,gz,.96,.08,.54,'#72978b');
      for(let i=0;i<7;i++){
        const a=i*2*Math.PI/7;
        solid('crown',gx+Math.cos(a)*1.12,.47,gz+Math.sin(a)*.69,.34,.43,.28,'#71874e',a);
      }
    } else if(yard==='Сад за домом'||(p.id%3===0 && !['Соседняя терраса','Тихий двор'].includes(yard))) {
      for(let t=0;t<3;t++) {
        box(X(6+t*1.6),.21,Z(back),1.1,.22,4,'#9b7959');
        for(let j=0;j<4;j++) solid('crown',X(6+t*1.6),.45,Z(back-1.4+j*.85),.40,.29,.39,'#789654',j);
      }
    } else {
      box(X(p.width*.53),.18,Z(back-1.2),4,.18,3,'#ccb896');
      box(X(p.width*.53),.84,Z(back-1.2),1.8,.15,.9,wood);
      for(const off of [-.85,.85]) box(X(p.width*.53),.5,Z(back-1.2+off),1.8,.28,.42,woodLight);
      if(yard==='Соседняя терраса')box(X(p.width*.53)-2.15,.88,Z(back-1.2),.5,1.55,3,'#657c52');
      if(yard==='Тихий двор')box(X(p.width*.53),.88,Z(back-2.85),4,1.55,.5,'#657c52');
    }
    if(yard==='Боковой проход') box(X(p.width-1.55),.15,Z(p.depth/2),1.95,.065,p.depth-4,'#c6c6a2');
    if(yard==='Два маршрута'){
      box(gate+4,.15,Z(3.1),2.6,.09,5.4,'#bcbaa6');
      for(let j=0;j<4;j++)box(gate+2.6,.42,Z(1.3+j*1.2),.48,.5,.75,'#87955e');
    }
    if(!accepted){
      const side=X(p.width-5.1),front=Z(8.5);
      for(let i=0;i<5;i++)box(side,.30+i*.16,front+i%2*.09,3.8,.13,.8,woodLight);
      for(let i=0;i<3;i++)box(side,.36+i*.26,front-n*1.8,1.2,.23,.9,'#b78467');
    } else {
      const x=X(p.width-4.2),z=Z(5.2);
      box(x,.24,z,3.6,.23,.98,'#aa8c69');
      for(let j=0;j<5;j++){
        solid('crown',x-1.42+j*.70,.60,z,.39,.39,.4,'#7c934f',j);
        solid('crown',x-1.42+j*.70,.89,z,.23,.18,.23,p.id%2?'#cf916f':'#e6c679',j);
      }
    }
  }
  const patches = new T.BufferGeometry();
  patches.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  patches.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  patches.computeVertexNormals();
  const roofsAndLots=new T.Mesh(patches,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true}));
  roofsAndLots.userData.plotAt=hit=>facePlots[hit.faceIndex];
  meshes.push(roofsAndLots);
  for(const [shape,items] of batches){
    const mesh=new T.InstancedMesh(geometries[shape],material,items.length);
    items.forEach((item,i)=>{mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,new T.Color(item.color));});
    mesh.userData.plotAt=hit=>items[hit.instanceId]?.plotId;
    mesh.computeBoundingSphere();
    meshes.push(mesh);
  }
  for(const mesh of meshes){mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}
  return meshes;
}
