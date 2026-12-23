// Все размеры лесов и стартовой площадки в метрах.
export function scaffolding({box,beam}, x, z, alongZ, length, eaves) {
  const bays=Math.max(2,Math.round(length/2.5)), bay=length/bays;
  const levels=Math.max(1,Math.min(4,Math.floor((eaves-.4)/1.85)));
  const floor=level=>.18+level*1.85;
  const height=floor(levels)+.94;
  const at=(u,h,v)=>alongZ?[x+v,h,z+u]:[x+u,h,z+v];
  const plank=(u,h,v,l,t,w,color)=>{
    const [px,py,pz]=at(u,h,v);
    box(px,py,pz,alongZ?w:l,t,alongZ?l:w,color);
  };
  for(let i=0;i<=bays;i++){
    const u=i*bay-length/2;
    for(const v of [-.61,.61]){
      plank(u,.17,v,.34,.11,.34,'#5e6462');
      beam(at(u,.2,v),at(u,height,v),.115,'#d79842');
    }
    for(let n=1;n<=levels;n++)beam(at(u,floor(n)-.13,-.69),at(u,floor(n)-.13,.69),.10,'#667575');
  }
  for(let n=1;n<=levels;n++){
    const h=floor(n);
    for(const v of [-.39,0,.39])plank(0,h,v,length+.24,.14,.36,'#ceb68c');
    for(const v of [-.61,.61]){
      for(const lift of [.48,.91])beam(at(-length/2,h+lift,v),at(length/2,h+lift,v),.085,'#768888');
      plank(0,h+.14,v,length,.23,.09,'#c88236');
    }
    for(let i=0;i<bays;i++){
      const u=i*bay-length/2;
      for(const v of [-.61,.61])beam(at(u,h-1.66,v),at(u+bay,h-.08,v),.095,'#5b757b');
    }
  }
}

export function constructionSite(draw, x, z) {
  const {box,solid,beam}=draw;
  box(x,.15,z,9.3,.09,7.8,'#b3a68e');
  for(const dz of [-2.7,2.7])box(x,.32,z+dz,6.8,.34,.34,'#c8c0af');
  for(const dx of [-3.23,3.23])box(x+dx,.32,z,.34,.34,5.4,'#c8c0af');
  scaffolding(draw,x,z-3.13,false,6.7,4.2);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)
    box(x+1.5+i%2*.10,.27+i*.15,z+.99+j*.31,2.8,.12,.27,i%2?'#d0a578':'#b7885e');
  for(const dx of [-.9,.9])box(x+1.55+dx,.51,z+1.31,.10,.65,.95,'#596d75');
  const bx=x-2.2,bz=z+1.1;
  solid('crown',bx,.65,bz,.64,.31,.40,'#5a9390');
  solid('crown',bx,.83,bz,.55,.13,.33,'#b3a087');
  solid('crown',bx+.55,.34,bz,.26,.26,.095,'#454e52');
  for(const side of [-.26,.26]){
    beam([bx+.52,.35,bz+side*.4],[bx-.92,.82,bz+side],.085,'#79755d');
    beam([bx-.46,.18,bz+side],[bx-.29,.68,bz+side],.08,'#64757b');
  }
}

// Схема участка 16. Координаты въезда из задания, положение наружной двери из IFC.
export function albertGarden({box,solid,tree}, plot, cx, cz, worldHeight) {
  const [west,y]=plot.origin, north=worldHeight-y, east=west+plot.width, south=north+plot.depth;
  const [g1,g2]=plot.gate.map(p=>p[0]), gate=(g1+g2)/2;
  const doorX=cx+1.40,doorZ=cz-5.90;
  function fence(x1,z1,x2,z2){
    const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),steps=Math.ceil(len/2.5),angle=-Math.atan2(dz,dx);
    for(let i=0;i<=steps;i++)box(x1+dx*i/steps,.72,z1+dz*i/steps,.17,1.22,.17,'#485750');
    for(const h of [.46,.73,1])solid('box',(x1+x2)/2,h,(z1+z2)/2,len,.19,.09,'#a08261',angle);
  }
  fence(west+.22,north+.25,g1,north+.25);
  fence(g2,north+.25,east-.22,north+.25);
  for(const x of [west+.22,east-.22])fence(x,north+.25,x,south-4.1);
  const streetEdge=63+7.3/2;
  box(gate,.137,(streetEdge+north)/2,g2-g1,.04,north-streetEdge,'#b6b2a1');
  box(gate,.155,north+2.55,g2-g1,.10,5.1,'#b6b2a1');
  function paved(x1,z1,x2,z2){
    const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),n=Math.ceil(len/.95);
    for(let i=0;i<n;i++)solid('box',x1+dx*(i+.5)/n,.175,z1+dz*(i+.5)/n,
      len/n-.045,.11,1.45,i%3?'#d6cebb':'#c6bfac',-Math.atan2(dz,dx));
  }
  paved(gate,north+5.1,gate,doorZ);
  paved(gate-.70,doorZ,doorX,doorZ);
  const shrub=(x,z,r,seed)=>{
    const colors=['#819060','#62815c','#a0a764','#839b71'];
    solid('crown',x,.23+r*.45,z,r,r*.75,r*.83,colors[seed%4],seed*.71);
  };
  // В последних четырех метрах только посадки и газон.
  tree(west+4.4,south-3.1,5.5,4);
  tree(east-4.1,south-3.4,6.1,2);
  tree(east-3.4,north+5.1,4.5,3);
  for(const [x,z,r] of [[west+4,south-3,3.2],[east-4,south-3.3,3.4],[east-3.4,north+5.1,2.6]]){
    solid('trunk',x,.15,z,r,.07,r*.76,'#918770');
    for(let i=0;i<7;i++){
      const a=i*.9;shrub(x+Math.cos(a)*r*.68,z+Math.sin(a)*r*.48,.62+i%3*.15,i);
    }
  }
  for(let i=0;i<6;i++)shrub(west+1.5,doorZ+2.2+i*1.55,.78,i);
}
