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

export function constructionSite(draw,x,z,plot,state){
  const {box,beam,solid}=draw,front=plot.inwardSign;
  const variant=(plot.id+plot.row)%3;
  const stage=state==='free'?0:1+variant;
  const place=(dx,y,dz,...args)=>box(x+dx,y,z+front*dz,...args);
  const wood='#c79560',concrete='#d4cbb9',brick='#c07855',steel='#506774';
  place(0,.134,0,10.8,.055,12.7,stage?'#d1b993':['#c6bc8c','#bac298','#d1b58a'][variant]);
  if(!stage&&variant===1)scaffolding(draw,x-4.91,z,true,6.83,3.2);
  else scaffolding(draw,x,z-front*4.52,false,stage?8.2:5.4,stage>=2?4.7:3.3);
  if(!stage){
    for(const dx of [-4,4])for(const dz of [-3.45,3.45]){
      place(dx,.55,dz,.12,.8,.12,wood);
      place(dx,.89,dz,.15,.13,.15,'#fcf2c8');
      if(dz<0)place(dx,.64,0,.03,.035,6.9,'#fff6dc');
      if(dx<0)place(0,.64,dz,8,.035,.03,'#fff6dc');
    }
    if(variant===0){
      for(const s of [-1,1])solid('crown',x+s*2.1,.23,z+s*front*1.4,1.73,1.15,1.61,s>0?'#d7ad71':'#beb9a8',plot.id);
    }else if(variant===1){
      for(const dx of [-1.66,1.66]){
        place(dx,.29,0,2.4,.21,3.61,wood);
        place(dx,.96,0,2.21,1.17,3.32,dx<0?'#518da8':'#559589');
        for(const dz of [-1,1])place(dx,.97,dz,2.27,1.24,.11,'#ebdabe');
      }
    }else{
      for(const s of [-1,1]){
        place(0,.18,s*2.6,6.7,.035,.76,'#977451');
        place(s*3,.18,0,.7,.035,4.52,'#977451');
        for(let i=0;i<5;i++)solid('crown',x+s*2.19,.25,z-1.82+i*.89,.48,.54,.73,'#b99161',i);
      }
    }
    place(-3.2,.79,4.7,.11,1.31,.11,steel);
    place(-3.2,1.42,4.7,1.32,.82,.16,'#f8eaca');
    place(-3.2,1.42,4.7,1.4,.15,.18,'#419184');
  }else{
    place(0,.28,0,8.4,.24,7.3,concrete);
    for(const side of [-1,1]){
      place(0,.51,side*3.48,8.4,.32,.34,'#a49d90');
      place(side*4.03,.51,0,.34,.32,6.7,'#a49d90');
    }
    if(stage>=2){
      const h=stage===2?1.48:3.05;
      place(0,.65+h/2,-3.48,8.4,h,.33,brick);
      for(const s of [-1,1]){
        place(s*4.03,.65+h/2,-1.03,.33,h,4.6,brick);
        place(s*3.1,1.02,3.48,2.2,.72,.34,brick);
        for(let i=1;i<=h/.28;i++)place(s*4.03,.65+i*.28,-1.03,.38,.032,4.6,'#edbb91');
        if(stage===3){
          place(s*4.03,2.17,2.38,.33,3.04,2.2,brick);
          for(const d of [1.48,3.79])place(s*d,1.87,3.48,.78,2.44,.34,brick);
        }
      }
      if(stage===3){
        place(0,3.39,3.48,8.4,.60,.34,concrete);
        for(let i=-4;i<=4;i++)place(i,3.81,0,.17,.22,7.6,wood);
      }
    }
    if(stage===1){
      place(-2,1.54,-1.35,3.62,2.32,2.44,'#4c969a');
      place(-2,2.75,-1.35,3.87,.19,2.67,steel);
      place(-3,1.42,-.10,.88,2,.09,'#f1e1be');
      place(-1.38,1.78,-.1,1.4,1,.09,'#a9d8e6');
      place(-1.38,1.78,-.1,.07,1,.12,steel);
    }
  }
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)
    place(2.94+i%2*.08,.25+i*.15,4.72+j*.31,3.27,.13,.27,i%2?'#e7c084':wood);
  for(const dx of [-1,1])place(2.94+dx,.54,5.03,.10,.79,.96,steel);
  if(!stage)return;
  for(const dx of [-3.88,-2.16]){
    place(dx,.26,5,1.55,.18,1.16,wood);
    for(let i=0;i<5;i++)for(let j=-1;j<=1;j++)
      place(dx+j*.47,.45+i*.202,5,.45,.19,1.05,i%2?brick:'#d89162');
    place(dx,1.01,5,.08,.72,1.1,'#eee8d2');
  }
  for(const s of [-1,1])beam([x+s*.74,.17,z+front*5.25],[x+s*.74,.82,z+front*5.25],.09,steel);
  place(0,.84,5.25,1.9,.13,.65,wood);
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
