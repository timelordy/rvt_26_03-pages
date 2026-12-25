import {brookX} from './village-roads.js?v=life1';

// Общественные места в общей системе координат генплана. Размеры в метрах.
const tile='#cb6548',pine='#34786e',cream='#ffedcd',timber='#aa6947',iron='#425766';
const sky='#80c7db',sun='#f4bc4d',rose='#e96166';

export function buildCommons({box,solid,tree,beam,triangle},life){
  const disc=(x,y,z,r,h,c,rz=r)=>solid('roll',x,y,z,r,h,rz,c);
  function bed(x,z,n){
    box(x,.33,z,n+.4,.36,1.34,'#e6c6a0');
    for(let i=0;i<n;i++){
      const dx=x+i-n/2+.5;
      solid('crown',dx,.59,z,.67,.39,.61,'#509150',i);
      for(let j=0;j<4;j++)solid('crown',dx+.31*Math.cos(j*2),.89+.08*Math.sin(j),z+.34*Math.sin(j*2),
        .18,.18,.18,[rose,sun,'#fff5b4'][i%3]);
    }
  }
  function lamp(x,z){
    disc(x,1.74,z,.087,3.2,iron);
    disc(x,.45,z,.21,.6,iron);
    disc(x,3.49,z,.26,.56,cream);
    solid('fir',x,3.92,z,.46,.38,.46,pine);
    life.lamps.push([x,3.49,z]);
  }
  function gazebo(x,z){
    disc(x,.19,z,3.06,.21,'#dab184');
    disc(x,.36,z,2.77,.16,cream);
    for(let i=0;i<8;i++){
      const point=(k,y,r=2.46)=>[x+r*Math.cos((k+.5)*Math.PI/4),y,z+r*Math.sin((k+.5)*Math.PI/4)];
      box(...point(i,2),.16,3.33,.16,cream);
      if(i%4){
        for(const y of [.65,1.39,3.38])beam(point(i,y),point(i+1,y),.13,cream);
        for(let j=1;j<5;j++)beam(point(i+j/5,.63,2.31),point(i+j/5,1.4,2.31),.075,cream);
      }
      triangle(point(i,3.55,3.18),point(i+1,3.55,3.18),[x,5.46,z],i%2?'#418b80':pine);
      beam(point(i,3.55,3.18),[x,5.46,z],.085,'#4e8d80');
    }
    disc(x,5.58,z,.13,.42,sun);
    for(const s of [-1,1])box(x+s*1.83,.77,z,.56,.47,1.95,timber);
    life.lamps.push([x,3.36,z]);
  }
  function terrace(x,z,tint){
    disc(x,.71,z,.085,1.05,iron);disc(x,1.18,z,.77,.13,cream);
    for(const s of [-1,1]){
      box(x+s*1.13,.53,z,.59,.63,.66,pine);
      box(x+s*1.4,1.09,z,.09,.69,.66,pine);
    }
    disc(x,1.99,z,.049,1.66,iron);
    for(let i=0;i<12;i++){
      const edge=k=>[x+1.67*Math.cos(k*Math.PI/6),2.65,z+1.67*Math.sin(k*Math.PI/6)];
      triangle(edge(i),edge(i+1),[x,3.28,z],i%2?cream:tint);
    }
  }
  // Небольшие строения с вальмовой кровлей и окнами на улицу.
  function pavilion(x,z,w,d,h,wall,roof){
    const l=w/2+.45,b=d/2+.46,r=l-b*.83;
    box(x,h/2+.15,z,w,h,d,wall);
    box(x,h+.1,z,w+.85,.24,d+.87,cream);
    for(const s of [-1,1]){
      const a=[x-l,h+.22,z+s*b],c=[x+l,h+.22,z+s*b],top=k=>[x+k*r,h+1.8,z];
      triangle(a,c,top(1),roof);triangle(a,top(-1),top(1),roof);
      triangle([x+s*l,h+.22,z-b],[x+s*l,h+.22,z+b],top(s),roof);
      for(const q of [-1,1])box(x+s*(w/2-.10),h/2+.18,z+q*(d/2-.10),.28,h,.28,cream);
      for(const side of [-1,1]){
        const px=x+s*w*.267,pz=z+side*(d/2+.04),width=w*.28;
        box(px,h*.52,pz,width+.25,h*.5+.28,.12,cream);
        life.windows.push([px,h*.52,pz+side*.07,width,h*.5,.05]);
        box(px,h*.52,pz+side*.13,.09,h*.5,.07,pine);
        box(px,h*.63,pz+side*.13,width,.08,.07,pine);
      }
    }
    box(x,h*.365,z+d/2+.065,w*.147,h*.68,.16,pine);
    box(x,h*.48,z+d/2+.16,w*.105,h*.32,.06,sky);
    box(x,h+.22,z,w+.96,.13,d+.97,roof);
  }

  box(231,.093,116.41,47,.046,18.3,'#e0c495');
  box(231,.12,116.41,46.36,.017,17.7,'#f1dab3');
  for(let i=-5;i<=5;i++)box(231+4*i,.132,116.41,.054,.005,17.7,'#c7ab8e');
  pavilion(220,111.26,10.6,6.1,4.52,'#f6bb75',tile);
  box(216.5,5.93,110.8,.93,2.16,.93,'#9b5042');
  box(216.5,6.98,110.8,1.16,.33,1.16,cream);
  life.smoke.push([216.5,7.2,110.8]);
  for(let i=-6;i<=6;i++){
    const tint=i%2?cream:'#ffb719';
    box(220+i*.81,3.34,115.03,.81,.19,1.66,tint);
    box(220+i*.81,3.18,115.83,.81,.32,.13,tint);
    solid('crown',220+i*.81,3.03,115.83,.402,.16,.085,tint);
  }
  box(220,4.52,115.03,9.98,1.81,.22,'#bb3730');
  for(const s of [-1,1]){
    box(220+s*4.32,3.56,115.03,.12,.32,.12,iron);
    box(223.76+s*.79,.39,115.94,.11,.44,.11,timber);
  }
  box(223.76,1.48,115.94,2.1,2.1,.17,'#e5a331');
  life.canteen(220,115.17);
  terrace(228.2,112.85,tile);terrace(232.42,112.85,pine);terrace(210.98,112.9,sun);
  gazebo(215.45,122.33);gazebo(51.9,122.45);
  bed(222,124.44,5);bed(230.5,108.65,7);bed(246,123.78,10);
  for(const x of [208.8,225.9,235.1,252.95])lamp(x,114.65);
  for(const x of [211,238.7,251])lamp(x,121.38);
  for(const x of [211.5,235.8,253.55])tree(x,108.92,5.9,Math.round(x),false,4.35,x>240);

  // Мягкое покрытие, горка со ступенями и две качели.
  box(244.77,.15,111.55,14.7,.06,7.87,'#79b9ac');
  disc(240.94,.19,111.55,3.26,.035,'#edc987');
  box(240,1.14,110.72,2.21,2.01,2.24,sky);
  for(const s of [-1,1]){
    for(const d of [-1,1])box(240+s,2.11,110.72+d,.14,4, .14,rose);
    beam([239.2,2.21,110.72+s*.86],[236.94,.24,110.72+s*.86],.14,iron);
    for(const dx of [-1.36,1.36])beam([247+dx,3.72,111.4],[247+dx,.19,111.4+s*1.51],.17,timber);
    box(247+s*.65,1.01,111.4,.86,.14,.56,rose);
    for(const q of [-.36,.36])box(247+s*.65+q,2.24,111.4,.05,2.49,.05,iron);
  }
  for(let j=0;j<6;j++)box(237.28+j*.36,.42+j*.32,110.72,.38,.23,1.64,timber);
  for(let i=-4;i<=4;i++)beam([240+i*.15,2.2,111.75],[240+i*.15,.35,114.64],.16,sun);
  solid('fir',240,4.23,110.72,1.99,1.59,1.99,rose,.39);
  box(247,3.66,111.4,3.41,.24,.25,pine);
  for(const x of [241.8,246.3,250.8])terrace(x,121.05,x===246.3?rose:pine);

  // Западный въезд между мостом и первым перекрестком.
  box(-4,.059,55.25,10.6,.18,7.56,'#dac7a9');
  pavilion(-4.3,55.3,6.1,4.5,3.54,'#edc28a',pine);
  for(const s of [-1,1]){
    box(-6,3.18,63+s*4.68,.78,6.25,.78,cream);
    box(-6,1.21,63+s*4.68,1.17,2.18,1.17,timber);
    box(-6,6.84,63+s*4.68,1.03,.22,1.03,sun);
    life.lamps.push([-6,6.26,63+s*4.68]);
    life.sign('С О С Е Д И',-6+s*.32,5.99,63,8.52,1.58,s*Math.PI/2);
  }
  box(-6,5.98,63,.56,1.68,9.42,pine);
  box(-6,6.92,63,.97,.22,10.52,pine);
  box(-8.1,.91,59.15,.62,1.7,.64,sun);
  for(let i=0;i<9;i++)beam([-8.1,1.54+i*.32,59.16+i*.68],[-8.1,1.86+i*.32,59.84+i*.68],.17,i%2?cream:rose);
  for(const s of [-1,1]){
    box(-7.39,1.94,55.25+s*.94,.12,1.9,1.24,cream);
    life.windows.push([-7.48,1.94,55.25+s*.94,.09,1.64,1.06]);
  }
  bed(-3.4,68.43,11);bed(.91,57.95,3);bed(-10.48,57.95,3);lamp(2.9,68.43);lamp(-12.9,57.6);
  for(const dx of [-13,-7,1,6])tree(dx,72.45+Math.cos(dx),4.97,dx+18,false,4.75,dx===1);
  buildLandscape({box,solid,beam,triangle,tree,disc,lamp});
}

function buildLandscape({box,solid,beam,triangle,tree,disc,lamp}){
  // Берег из колец с общим неровным контуром. У дальней кромки пруд сливается с ручьем.
  function contour(a,r,y){
    const t=1+.08*Math.sin(a*3)+.04*Math.sin(a*7);
    return [-18+20*Math.cos(a)*t*r,y,126+26*Math.sin(a)*t*r];
  }
  // Западный берег не должен перекрывать русло ручья.
  const shore=(z,s)=>[brookX(z)+s*(2.3+.6*Math.sin(z*.028)),.103,z];
  for(let z=93;z<160;z++){
    const a=shore(z,-1),b=shore(z,1),c=shore(z+1,1),d=shore(z+1,-1);
    triangle(a,d,c,'#61b8bd');triangle(a,c,b,'#61b8bd');
    if(z%5===0)tree(brookX(z)-4.5,z,4.2+z%4,z,z%3===0,4);
  }
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32,b=a+Math.PI/32;
    triangle([-18,.09,126],contour(b,.86,.09),contour(a,.86,.09),'#429fb4');
    for(const [inner,outer,tint] of [[.86,1,'#58bdc1'],[1,1.055,'#e1cc91'],[1.055,1.23,'#8ebc67']]){
      const p=contour(a,inner,.09),q=contour(b,inner,.09),r=contour(b,outer,.09),s=contour(a,outer,.09);
      triangle(p,q,s,tint);triangle(s,q,r,tint);
    }
    const [x,,z]=contour(a,1.12,0);
    if(x<-31||Math.abs(z-118)<4)continue;
    if(i%4===0)tree(x,z,4.2+i%5,i,i%3===0&&i%7!==0,4.2,i%7===0);
    if(i%3===0){
      const [u,,v]=contour(a,.99,0);
      solid('crown',u,.26,v,1.17,.71,.83,i%2?'#9caa93':'#d6ceae',a);
      for(let j=0;j<7;j++)solid('fir',u+Math.sin(j)*1.25,.78,v+Math.cos(j)*1.26,.24,1.4+j%3*.38,.24,'#7a9f56');
    }
  }
  box(4.32,.128,118,6.2,.09,4.18,'#e0c495');
  for(let i=0;i<27;i++)box(1.43-i*.49,.395,118,.464,.35,i<20?3.88:7.8,i%2?'#ca9361':'#dba673');
  for(const s of [-1,1]){
    for(const x of [1,-3,-7,-11]){
      const z=118+s*(x===-11?3.72:1.88);
      disc(x,.58,z,.17,1.2,timber);disc(x,1.19,z,.18,.12,cream);
      if(x>-7)beam([x,1.03,z],[x-4,1.03,z],.086,cream);
    }
  }
  lamp(3.55,115.34);lamp(3.55,120.66);
  for(let i=0;i<15;i++){
    const x=-9+3.26*Math.sin(i*1.65),z=131+2.42*Math.cos(i*2);
    disc(x,.13,z,.59,.04,'#6fae70',.47);
    if(i%3===0)solid('crown',x,.24,z,.24,.21,.23,'#f4afba');
  }
  // Мельница и плодовый сад.
  for(const s of [-1,1]){
    for(let i=0;i<=6;i++){
      const x=257+s*(5+i*3.1);
      box(x,.87,-11,.24,1.67,.24,timber);
      if(i<6)for(const y of [.64,1.31])box(x+s*1.55,y,-11,3.15,.18,.13,cream);
      if(i>1)tree(x,-13.21,1+i%3*.15,2+i,false,2.4);
    }
    for(let i=0;i<5;i++)tree(257+s*(10+i*3.26),-19-i%2*4.55,3.8+i%3,i,false,3.81,i===2);
  }
  solid('trunk',257,6.62,-20,5.13,13.3,5.13,'#fff0c7');
  disc(257,12.76,-20,4.65,.85,timber);
  solid('fir',257,15.46,-20,5.47,5.57,5.47,tile);
  box(257,2,-15.08,2.4,4,.52,pine);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    solid('box',257+4.49*Math.sin(a),7.8,-20+4.49*Math.cos(a),1.27,2.07,.24,sky,a);
  }
  disc(257,5.87,-20,6,.37,timber);
  for(let i=0;i<20;i++){
    const point=(k,y)=>[257+5.81*Math.sin(k*Math.PI/10),y,-20+5.81*Math.cos(k*Math.PI/10)];
    beam(point(i,5.9),point(i,7.1),.115,cream);
    beam(point(i,7.1),point(i+1,7.1),.115,cream);
  }
  for(let i=0;i<6;i++)for(let j=0;j<4;j++)tree(196+5.74*i,-13-j*5.49,4+(i+j)%3*.49,i+j,false,4.3,j===1);
  for(let i=0;i<14;i++)tree(237+i*4.76,-38+2*Math.cos(i),5+i%4,i,true);
  for(const [x,z,rx,rz,h] of [[41,-94,85,40,16],[138,-69,59,39,12],[302,-55,38,19,9],
    [-87,163,32,55,14],[233,312,72,48,13],[332,293,45,38,8],[345,97,24,52,10]]){
    const point=(j,k)=>{
      const a=j*Math.PI/12,r=k/6;
      return [x+rx*r*Math.cos(a),-.07+h*(1-r*r)**2,z+rz*r*Math.sin(a)];
    };
    for(let i=0;i<24;i++)for(let k=1;k<=6;k++){
      const c=['#afc977','#a8c976','#a0c573','#99bf6b','#91bb6a','#8db668'][k-1];
      triangle(point(i,k-1),point(i+1,k),point(i,k),c);
      if(k>1)triangle(point(i,k-1),point(i+1,k-1),point(i+1,k),c);
    }
  }
}
