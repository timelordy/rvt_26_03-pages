import * as T from './vendor/three-orbit-0.180.js?v=revit1';
import {modelAnchors} from './revit-models.js';

// Координата z растет к югу, как вертикальная ось плана на экране.
export function buildVillage(scene, {world, plots}, houses) {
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
      if(k%2===0) box(x+k*13,.52,120.4,2.1,.55,.65,'#99704d');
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
  for(const p of plots){
    const house=houses.get(p.id);
    if(!house) continue;
    const shape=p[modelAnchors.get(p.id)];
    const xs=shape.map(point=>point[0]), ys=shape.map(point=>point[1]);
    house.position.set((Math.min(...xs)+Math.max(...xs))/2,.12,world.height-(Math.min(...ys)+Math.max(...ys))/2);
    house.traverse(part=>{
      if(!part.isMesh)return;
      part.userData.plotAt=()=>p.id;
      part.castShadow=true;part.receiveShadow=true;
      meshes.push(part);
    });
    scene.add(house);
  }
  return meshes;
}
