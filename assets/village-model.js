import * as T from './vendor/three-orbit-0.180.js?v=roads1';
import {buildCommons} from './village-commons.js?v=life1';
import {siteState} from './model-status.js?v=life1';
import {modelAnchors} from './revit-models.js?v=edu25';
import {yards} from './yard-layouts.js?v=edu25';
import {countrysideDetails} from './village-field.js?v=life1';
import {villageRoads} from './village-roads.js?v=life1';
import {paintLawn} from './village-grass.js';
import {scaffolding,constructionSite,albertGarden} from './village-yards.js?v=life1';

// Координата z растет к югу, как вертикальная ось плана на экране.
export function buildVillage(scene, {world, plots}, houses, assignments=new Map(), gardens=new Map(),life) {
  const meshes = [], batches = new Map(), vertices = [], colors = [], facePlots = [], lawnMask=[];
  const geometries = {
    box: new T.BoxGeometry(1, 1, 1),
    crown: new T.IcosahedronGeometry(1, 1),
    fir: new T.ConeGeometry(1, 1, 7),
    trunk: new T.CylinderGeometry(.8, 1, 1, 7),
    roll: new T.CylinderGeometry(1,1,1,16),
  };
  const material = new T.MeshStandardMaterial({roughness: 1, flatShading: true});
  const leaves = new T.MeshStandardMaterial({roughness:.96,vertexColors:true});
  leaves.onBeforeCompile=shader=>{
    shader.uniforms.wind=life.time;
    shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      float gust=sin(1.86*wind+dot(instanceMatrix[3].xz,vec2(.34,.17)));
      transformed.x+=.028*gust*(position.y+.84)*smoothstep(1.1,3.8,instanceMatrix[3].y);
      #include <project_vertex>`);
  };
  const crownPos=geometries.crown.getAttribute('position'),shades=[];
  const shade=new T.Color('#a5bdc0'),sunlit=new T.Color('#fff5cc'),leaf=new T.Color();
  for(let i=0;i<crownPos.count;i++){
    const x=crownPos.getX(i),y=crownPos.getY(i),z=crownPos.getZ(i);
    leaf.copy(shade).lerp(sunlit,T.MathUtils.smoothstep(y-.17*x,-.88,.84));
    shades.push(leaf.r,leaf.g,leaf.b);
    const bump=1+.047*Math.sin(5*x+2*z)*Math.cos(6*y-z);
    crownPos.setXYZ(i,x*bump,y*bump,z*bump);
  }
  geometries.crown.setAttribute('color',new T.Float32BufferAttribute(shades,3));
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
  const up=new T.Vector3(0,1,0), a=new T.Vector3(), b=new T.Vector3();
  function beam(start,end,gauge,color){
    a.fromArray(start);b.fromArray(end).sub(a);
    transform.position.copy(a).addScaledVector(b,.5);
    transform.scale.set(gauge,b.length(),gauge);
    transform.quaternion.setFromUnitVectors(up,b.normalize());
    instance('box',color);
  }
  function triangle(a, b, c, color,grass=0) {
    vertices.push(...a, ...b, ...c);
    lawnMask.push(grass,grass,grass);
    const tint = new T.Color(color);
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
    facePlots.push(plotId);
  }
  function lawn(points, tint) {
    const loop = points.map(([x, y]) => new T.Vector2(x, world.height - y));
    for (const [a,b,c] of T.ShapeUtils.triangulateShape(loop, [])) {
      const xyz = i => [loop[i].x, .10, loop[i].y];
      triangle(xyz(c), xyz(b), xyz(a), tint,1);
    }
  }
  const greens=['#69a54e','#84b657','#49966a','#a7c660','#5ca65e','#78ad72'];
  const petals=['#dc8eaa','#f9b6bd','#eea2b3','#ffc7b6'];
  function tree(x, z, size, seed, conifer = false, width, flowering=false) {
    const palette=flowering?petals:greens,tint=palette[seed%palette.length];
    const w=width ? width/(conifer ? .62 : .86) : size;
    if(size<1.6){
      solid('crown',x,.13+size*.46,z,(width||size)*.50,size*.48,(width||size)*.45,tint,seed);
      return;
    }
    solid('trunk',x,size*.33,z,size*.046,size*.65,size*.046,'#786348');
    if (conifer) {
      solid('fir',x,size*.50,z,w*.31,size*.65,w*.31,tint,seed);
      solid('fir',x,size*.76,z,w*.23,size*.54,w*.23,'#557457',seed+.3);
    } else {
      solid('crown',x,size*.76,z,w*.32,size*.26,w*.32,tint,seed);
      for(let j=0;j<4;j++){
        const angle=seed*1.8+j*Math.PI*.5,dx=Math.cos(angle)*w*.205,dz=Math.sin(angle)*w*.185;
        const h=size*(.55+.035*((seed+j)%3));
        if(j<2)beam([x,size*.30,z],[x+dx,h,z+dz],size*.049,'#886a51');
        solid('crown',x+dx,h,z+dz,w*.25,size*.225,w*.235,palette[(seed+(j===1?1:0))%palette.length],angle);
      }
    }
  }
  function roll(x,z,angle){
    transform.rotation.set(0,angle,Math.PI/2);
    transform.position.set(x,1.08,z);transform.scale.set(1.1,1.85,1.1);
    instance('roll','#bf9a58');
    for(const offset of [-.54,.54]){
      transform.position.set(x+Math.cos(angle)*offset,1.08,z-Math.sin(angle)*offset);
      transform.scale.set(1.116,.065,1.116);instance('roll','#9d8053');
    }
  }
  for(const z of [63,171]) {
    box(158,.041,z,300,.07,10.3,'#e1d7c6');
    box(158,.089,z,300,.045,7.3,'#778694');
  }
  for(const x of [12,158,304]) {
    box(x,.04,120,9.3,.065,211,'#e1d7c6');
    box(x,.09,120,6.6,.05,211,'#778694');
  }
  for(const z of [63,171]) for(let x=22;x<299;x+=10) {
    if(Math.abs(x-158)>7) box(x,.131,z,3.2,.03,.19,'#ebe2c6');
  }
  for(const z of [63,171]) for(const x of [44,z===63?101.5:104,181,238,282]) {
    box(x,1.75,z-4.55,.14,3.4,.14,'#5d6e65');
    box(x,3.42,z-4.13,.14,.12,.92,'#5d6e65');
    life.lamps.push([x,3.32,z-3.77]);
    box(x,3.40,z-3.77,.38,.16,.55,'#e1ddc2');
  }
  promenade({triangle,box,solid,tree,beam},life);
  countrysideDetails({tree,roll});
  villageRoads({triangle,box,solid,beam,tree});
  const grass=['#94be68','#acd17d','#8ebe78','#a6c970','#85bb80'];
  const draw={box,solid,tree,beam};
  buildCommons({...draw,triangle},life);
  const imported=[];
  for(const p of plots) {
    plotId=p.id;
    lawn(p.polygon,grass[p.zone]);
    const [g1,g2]=p.gate,gateZ=world.height-g1[1];
    const street=Math.abs(gateZ-63)<Math.abs(gateZ-171)?63:171;
    const side=Math.sign(gateZ-street),vergeZ=street+side*6.28;
    const west=p.origin[0],east=west+p.width,gateX=(g1[0]+g2[0])/2;
    const treeX=gateX<(west+east)/2?east-5:west+5;
    const walkZ=street+side*4.55;
    box((west+east)/2,.106,walkZ,p.width,.12,1.66,'#dfd7c9');
    for(let x=west+.8;x<east;x+=2.8)box(x,.17,walkZ,.042,.012,1.61,'#bebfba');
    if(Math.abs(treeX-gateX)>4.8){
      tree(treeX,vergeZ,4.7+p.id%3*.45,p.id,false,3.8+p.id%2*.5,p.id%7===2);
      solid('roll',treeX,.105,vergeZ,.68,.10,.68,'#a8926a');
    }
    if(p.id!==16){
      const edge=street+Math.sign(gateZ-street)*3.65;
      box((g1[0]+g2[0])/2,.132,(gateZ+edge)/2,Math.abs(g2[0]-g1[0]),.038,Math.abs(gateZ-edge),'#c4bdab');
    }
    const boundary=p.polygon.map(([x,y])=>[x,world.height-y]);
    for(let i=0;i<boundary.length;i++){
      const [x,z]=boundary[i], [endX,endZ]=boundary[(i+1)%boundary.length];
      const dx=endX-x, dz=endZ-z;
      solid('box',x+dx/2,.132,z+dz/2,Math.hypot(dx,dz),.048,.24,'#748e65',-Math.atan2(dz,dx));
    }
    const house=houses.get(p.id),state=siteState(p.id,assignments.has(p.id));
    if(p.col%2===0){
      const x=gateX<west+p.width/2?east-1.6:west+1.6;
      box(x,1.81,vergeZ,.13,3.36,.13,'#465966');
      box(x,3.54,vergeZ,.51,.18,.51,'#465966');
      life.lamps.push([x,3.28,vergeZ]);
    }
    const shape=house?p[modelAnchors.get(p.id)]:p.envelope;
    const xs=shape.map(pt=>pt[0]),ys=shape.map(pt=>pt[1]);
    const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=world.height-(Math.min(...ys)+Math.max(...ys))/2;
    const yard=house && yards[p.id];
    if(p.tree && !yard?.trees.some(([x,z])=>Math.hypot(cx+x-p.tree[0],cz+z-world.height+p.tree[1])<2))
      tree(p.tree[0],world.height-p.tree[1],5.7,p.id);
    if(!house){
      constructionSite(draw,cx,cz,p,state);
      if(state!=='free')life.workers.push([cx,cz+p.inwardSign*5.98,p.inwardSign]);
      continue;
    }
    if(yard){
      yard.trees.forEach(([x,z,h,w,fir],i)=>tree(cx+x,cz+z,h,i+p.id,!!fir,w));
    }else if(p.id===16){
      albertGarden(draw,p,cx,cz,world.height);
    }
    for(const obj of [house,gardens.get(p.id)]){
      if(!obj)continue;
      obj.position.set(cx,.12,cz);
      obj.traverse(part=>{
        if(!part.isMesh)return;
        part.userData.plotAt=()=>p.id;
        part.castShadow=true;part.receiveShadow=true;
        imported.push(part);
      });
      scene.add(obj);
    }
    if(state==='accepted')life.residents.push([gateX,walkZ]);
    if(state==='accepted'||state==='corrected')continue;
    for(const [x,z,alongZ,length] of yard?.scaffolds??[[-4.75,0,1,8.5],[1.6,6.20,0,6.5]]){
      scaffolding(draw,cx+x,cz+z,Boolean(alongZ),length,yard?.roof[4]??5.5);
    }
  }
  const patches = new T.BufferGeometry();
  patches.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  patches.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  patches.setAttribute('lawnMask',new T.Float32BufferAttribute(lawnMask,1));
  patches.computeVertexNormals();
  const lots=new T.Mesh(patches,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true}));
  paintLawn(lots.material,true);
  lots.userData.plotAt=hit=>facePlots[hit.faceIndex];
  meshes.push(lots);
  for(const [shape,items] of batches){
    const mesh=new T.InstancedMesh(geometries[shape],shape==='crown'?leaves:material,items.length);
    items.forEach((item,i)=>{mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,new T.Color(item.color));});
    mesh.userData.plotAt=hit=>items[hit.instanceId]?.plotId;
    mesh.computeBoundingSphere();
    meshes.push(mesh);
  }
  for(const mesh of meshes){mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}
  return meshes.concat(imported);
}

// Две части аллеи выходят на тротуары трех поперечных улиц.
function promenade({triangle,box,solid,tree,beam},life){
  const axis=118,sidewalk=4.65;
  const grove='#91bb6e',edge='#d0b095',paving='#e1c8a9',metal='#405c68',wood='#b57d51';
  function seat(x,z,side){
    for(const dx of [-.8,.8])box(x+dx,.41,z,.15,.44,.53,metal);
    box(x,.65,z,2.25,.13,.61,wood);
    box(x,.92,z+side*.26,2.25,.39,.11,wood);
  }
  function oval(x,z,rx,rz,y,color){
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
      triangle([x,y,z],[x+rx*Math.cos(b),y,z+rz*Math.sin(b)],[x+rx*Math.cos(a),y,z+rz*Math.sin(a)],color);
    }
  }
  function flowerStall(x,z){
    box(x,.24,z,4.65,.21,2.65,'#d9b891');
    box(x,1.04,z-.49,4.2,1.48,1.38,'#48938c');
    for(let i=-4;i<=4;i++)box(x+i*.45,1.03,z+.22,.06,1.34,.07,'#67a79c');
    box(x,1.82,z,4.5,.17,1.86,'#e1bd8f');
    for(const dx of [-2.05,2.05])for(const dz of [-.95,.99])
      box(x+dx,1.94,z+dz,.13,3.37,.13,'#6d7565');
    for(let i=0;i<9;i++){
      const left=x-2.43+i*.54,right=left+.54,tint=i%2?'#fff1c8':'#d96560';
      const a=[left,3.83,z-1.23],b=[right,3.83,z-1.23],c=[right,3.38,z+1.35],d=[left,3.38,z+1.35];
      triangle(a,d,c,tint);triangle(a,c,b,tint);
      box(left+.27,3.27,z+1.36,.54,.24,.065,tint);
      solid('crown',left+.27,3.17,z+1.36,.269,.13,.055,tint);
    }
    for(let i=0;i<5;i++){
      const px=x-1.56+i*.78,pz=z+.16;
      solid('trunk',px,2.07,pz,.23,.32,.23,'#b86e52');
      solid('crown',px,2.35,pz,.35,.30,.34,'#608958',i);
      for(let j=0;j<4;j++)solid('crown',px+.20*Math.cos(j*2),2.52+j%2*.08,pz+.21*Math.sin(j*2),
        .15,.15,.15,['#ec9bab','#eec26c','#c09fc9'][i%3]);
    }
  }
  function walker(x,z,heading,coat,trousers,skin){
    const c=Math.cos(heading),s=Math.sin(heading);
    const pt=(u,h,v)=>[x+u*c-v*s,h,z+u*s+v*c];
    for(const side of [-1,1]){
      beam(pt(side*.12,.97,0),pt(side*.13,.47,side*.13),.18,trousers);
      beam(pt(side*.13,.47,side*.13),pt(side*.13,.23,side*.26),.145,trousers);
      solid('crown',...pt(side*.13,.21,side*.26+.05),.11,.07,.17,'#485764',-heading);
      beam(pt(side*.22,1.44,.01),pt(side*.26,1.03,-side*.22),.135,coat);
    }
    solid('crown',x,1.21,z,.28,.40,.19,coat,-heading);
    solid('crown',x,1.73,z,.168,.21,.165,skin);
    solid('crown',...pt(0,1.84,-.032),.173,.125,.164,'#59483d');
  }
  for(const [west,east,side] of [[12,158,-1],[158,304,1]]){
    const start=west+sidewalk,end=east-sidewalk,center=(west+east)/2;
    box(center,.045,axis,end-start,.07,15.2,grove);
    // У площадки полотно слегка изгибается. Каменная кромка идет по тому же профилю.
    const section=x=>{
      const bend=Math.max(0,1-Math.abs(x-center)/38);
      return axis-side*.95*bend*bend*(3-2*bend);
    };
    for(const [half,y,color] of [[2.24,.14,edge],[1.94,.152,paving]]){
      for(let x=start;x<end;x+=2){
        const nx=Math.min(end,x+2),z=section(x),nz=section(nx);
        const a=[x,y,z-half],b=[x,y,z+half],c=[nx,y,nz+half],d=[nx,y,nz-half];
        triangle(a,b,c,color);triangle(a,c,d,color);
      }
    }
    const pocket=axis+side*2.7;
    oval(center,pocket,9.1,4.7,.164,edge);
    oval(center,pocket,8.75,4.38,.174,paving);
    if(side<0){
      const z=axis-4.9;
      for(const dx of [-3.6,3.6])for(const dz of [-1.25,1.25])box(center+dx,1.69,z+dz,.22,3.04,.22,wood);
      for(const dz of [-1.25,1.25])box(center,3.16,z+dz,8.2,.26,.23,wood);
      for(let dx=-4;dx<=4;dx+=.8)box(center+dx,3.41,z,.24,.25,3.65,'#b89365');
      seat(center-1.6,z,-1);seat(center+1.6,z,-1);
      flowerStall(center-7.15,z+.55);
      walker(center-6.38,z+2.60,2.9,'#6895ab','#506777','#ad775e');
    }else{
      const z=pocket+1.5;
      solid('roll',center,.36,z,2.38,.38,1.80,'#f3d9b8');
      solid('roll',center,.57,z,2.13,.05,1.56,'#70c8d0');
      solid('trunk',center,.93,z,.31,.86,.31,'#c9b394');
      solid('roll',center,1.32,z,.90,.20,.90,'#eed5b2');
      solid('roll',center,1.43,z,.81,.04,.81,'#94dce1');
      solid('crown',center,1.63,z,.11,.25,.11,'#e5f7ec');
      seat(center-4.8,pocket+1.65,1);seat(center+4.8,pocket+1.65,1);
      walker(center+3.4,axis+.30,1.4,'#d98464','#596d85','#d8a77e');
      walker(center+4.8,axis+.72,1.0,'#e7bd72','#725f64','#b78462');
    }
    for(let i=0;i<11;i++){
      const x=start+8+i*(end-start-16)/10;
      for(const flank of [-1,1]){
        if(side>0&&Math.abs(x-center)<24.5||flank>0&&Math.abs(x-52)<5)continue;
        if(flank===side && Math.abs(x-center)<12)continue;
        const z=axis+flank*5.45,seed=i+(flank+1)*3;
        tree(x,z,5.6+(i%3)*.65,seed,false,4.9+i%2*.8,(i===2||i===8)&&flank===side);
        if(i%2===1){
          const bedX=x+3.1;
          oval(bedX,z,3.6,1.35,.105,'#879968');
          for(let k=-1;k<=1;k++)tree(bedX+k*1.6,z,.82+(k+1)*.12,seed+k+1,false,1.65);
          for(let k=0;k<8;k++){
            const fx=bedX+(k-3.5)*.57,fz=z-flank*(.63+.18*Math.sin(k*2));
            solid('crown',fx,.41,fz,.28,.26,.25,k%3?'#e98e9d':'#f2c56b',k);
          }
        }
      }
      if(i%3===0){
        const z=section(x)-side*2.7;
        life.lamps.push([x,3.23,z]);
        box(x,1.63,z,.14,2.98,.14,metal);
        solid('trunk',x,3.23,z,.24,.44,.24,'#f3deaf');
        box(x,3.48,z,.62,.12,.62,metal);
      }
    }
  }
  for(const x of [12,158,304]){
    for(const side of [-1,1])box(x+side*3.97,.145,axis,1.36,.06,4.45,paving);
    for(let dx=-2.7;dx<=2.71;dx+=.9)box(x+dx,.161,axis,.45,.04,3.95,'#eee8d6');
  }
}
