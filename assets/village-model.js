import * as T from './vendor/three-orbit-0.180.js?v=roads1';
import {modelAnchors} from './revit-models.js';
import {yards} from './yard-layouts.js?v=field1';
import {countrysideDetails} from './village-field.js?v=roads1';
import {villageRoads} from './village-roads.js';
import {scaffolding,constructionSite,albertGarden} from './village-yards.js';

// Координата z растет к югу, как вертикальная ось плана на экране.
export function buildVillage(scene, {world, plots}, houses, assignments=new Map(), gardens=new Map()) {
  const meshes = [], batches = new Map(), vertices = [], colors = [], facePlots = [];
  const geometries = {
    box: new T.BoxGeometry(1, 1, 1),
    crown: new T.IcosahedronGeometry(1, 0),
    fir: new T.ConeGeometry(1, 1, 7),
    trunk: new T.CylinderGeometry(.8, 1, 1, 7),
    roll: new T.CylinderGeometry(1,1,1,16),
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
  const up=new T.Vector3(0,1,0), a=new T.Vector3(), b=new T.Vector3();
  function beam(start,end,gauge,color){
    a.fromArray(start);b.fromArray(end).sub(a);
    transform.position.copy(a).addScaledVector(b,.5);
    transform.scale.set(gauge,b.length(),gauge);
    transform.quaternion.setFromUnitVectors(up,b.normalize());
    instance('box',color);
  }
  function triangle(a, b, c, color) {
    vertices.push(...a, ...b, ...c);
    const tint = new T.Color(color);
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
    facePlots.push(plotId);
  }
  function lawn(points, tint) {
    const loop = points.map(([x, y]) => new T.Vector2(x, world.height - y));
    for (const [a,b,c] of T.ShapeUtils.triangulateShape(loop, [])) {
      const xyz = i => [loop[i].x, .10, loop[i].y];
      triangle(xyz(c), xyz(b), xyz(a), tint);
    }
  }
  function tree(x, z, size, seed, conifer = false, width) {
    const greens = ['#687e4c','#829458','#557757','#98a45e','#748953'];
    const tint = greens[seed % greens.length];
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
      solid('crown',x,size*.72,z,w*.37,size*.43,w*.35,tint,seed);
      solid('crown',x+w*.17,size*.59,z+w*.09,w*.28,size*.26,w*.27,tint,seed+.8);
      solid('crown',x-w*.16,size*.7,z-w*.085,w*.24,size*.31,w*.25,greens[(seed+1)%greens.length],seed+.3);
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
  function wheel(x,y,z,radius,width,heading){
    transform.position.set(x,y,z);
    transform.rotation.set(Math.PI/2,-heading,0,'YXZ');
    transform.scale.set(radius,width,radius);
    instance('roll','#424a47');
    transform.rotation.order='XYZ';
  }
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
      if(k%2===0) box(x+k*13,.52,120.4,2.1,.55,.65,'#99704d');
    }
  }
  countrysideDetails({tree,roll});
  villageRoads({triangle,box,solid,beam,tree,wheel});
  const grass=['#a5bb8c','#cdbb88','#a1bba4','#c4aa8f','#a3b9bb'];
  const draw={box,solid,tree,beam};
  const imported=[];
  for(const p of plots) {
    plotId=p.id;
    lawn(p.polygon,grass[p.zone]);
    if(p.id!==16){
      const [g1,g2]=p.gate, gateZ=world.height-g1[1];
      const street=Math.abs(gateZ-63)<Math.abs(gateZ-171)?63:171;
      const edge=street+Math.sign(gateZ-street)*3.65;
      box((g1[0]+g2[0])/2,.132,(gateZ+edge)/2,Math.abs(g2[0]-g1[0]),.038,Math.abs(gateZ-edge),'#c4bdab');
    }
    const boundary=p.polygon.map(([x,y])=>[x,world.height-y]);
    for(let i=0;i<boundary.length;i++){
      const [x,z]=boundary[i], [endX,endZ]=boundary[(i+1)%boundary.length];
      const dx=endX-x, dz=endZ-z;
      solid('box',x+dx/2,.132,z+dz/2,Math.hypot(dx,dz),.048,.43,'#5e705b',-Math.atan2(dz,dx));
    }
    const house=houses.get(p.id);
    const shape=house?p[modelAnchors.get(p.id)]:p.envelope;
    const xs=shape.map(pt=>pt[0]),ys=shape.map(pt=>pt[1]);
    const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=world.height-(Math.min(...ys)+Math.max(...ys))/2;
    const yard=house && yards[p.id];
    if(p.tree && !yard?.trees.some(([x,z])=>Math.hypot(cx+x-p.tree[0],cz+z-world.height+p.tree[1])<2))
      tree(p.tree[0],world.height-p.tree[1],5.7,p.id);
    if(!house){
      if(assignments.has(p.id))constructionSite(draw,cx,cz);
      else scaffolding(draw,cx,cz,Boolean(p.row%2),6.2,4.2);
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
    for(const [x,z,alongZ,length] of yard?.scaffolds??[[-4.75,0,1,8.5],[1.6,6.20,0,6.5]]){
      scaffolding(draw,cx+x,cz+z,Boolean(alongZ),length,yard?.roof[4]??5.5);
    }
  }
  const patches = new T.BufferGeometry();
  patches.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  patches.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  patches.computeVertexNormals();
  const lots=new T.Mesh(patches,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1,flatShading:true}));
  lots.userData.plotAt=hit=>facePlots[hit.faceIndex];
  meshes.push(lots);
  for(const [shape,items] of batches){
    const mesh=new T.InstancedMesh(geometries[shape],material,items.length);
    items.forEach((item,i)=>{mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,new T.Color(item.color));});
    mesh.userData.plotAt=hit=>items[hit.instanceId]?.plotId;
    mesh.computeBoundingSphere();
    meshes.push(mesh);
  }
  for(const mesh of meshes){mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}
  return meshes.concat(imported);
}
