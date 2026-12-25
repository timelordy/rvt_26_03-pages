import * as T from './vendor/three-orbit-0.180.js?v=roads1';

export const brookX=z=>-48+19*Math.sin(z*.014)+8*Math.sin(z*.034+.5);
export const highwayX=z=>386+23*Math.sin(z*.010)+14*Math.sin(z*.024-.5);

export function villageRoads({triangle,box,solid,beam,tree}){
  const bridgeX=brookX(63);
  const deckHeight=x=>.1+.94*(1-T.MathUtils.smoothstep(Math.abs(x-bridgeX),8,22));
  function road(points,width,{dirt=false,line=false,elevation=()=>dirt?.073:.10}={}){
    const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
    const steps=Math.max(2,Math.ceil(curve.getLength()/2.8));
    const path=curve.getSpacedPoints(steps);
    const sections=path.map((pt,i)=>{
      const axis=path[Math.min(i+1,steps)].clone().sub(path[Math.max(0,i-1)]).normalize();
      return (offset,level)=>[pt.x-axis.z*offset,elevation(pt.x)+level,pt.z+axis.x*offset];
    });
    const band=(i,left,right,level,color)=>{
      const a=sections[i](left,level),b=sections[i](right,level);
      const c=sections[i+1](right,level),d=sections[i+1](left,level);
      triangle(a,b,c,color);triangle(a,c,d,color);
    };
    for(let i=0;i<steps;i++){
      const half=width/2;
      band(i,-half-.85,half+.85,-.045,dirt?'#aca484':'#bbb49e');
      band(i,-half,half,0,dirt?'#cbb794':'#778694');
      if(line && i%4===0)band(i,-.10,.10,.018,'#e4dfc5');
      if(dirt){
        for(const offset of [-width*.25,width*.25])band(i,offset-.24,offset+.24,.012,'#dac8a6');
      }
    }
  }
  // Поперечные улицы входят в два крайних проезда, северный ведет к шоссе.
  road([[12,15],[15,8],[35,4],[97,2],[158,2],[230,-2],[282,0],[304,5],[340,9],[highwayX(12),12]],6.5);
  road([[158,14.7],[158,9],[158,2]],6.4);
  road([[304,14.7],[304,10],[304,5]],6.4);
  road([[12,225],[18,232],[38,237],[95,240],[158,240],[218,243],[284,238],[300,232],[304,225]],6.5);
  road([[158,225],[158,233],[158,240]],6.4);
  road([[-1750,179],[-780,140],[-410,98],[-185,75],[-111,58],[-67,63],[bridgeX,63],[8.6,63]],7.3,{line:true,elevation:deckHeight});
  const eastEnd=highwayX(180);
  road([[307.5,171],[328,171],[353,173],[379,176],[eastEnd,180]],7.3,{line:true});
  road([[158,240],[156,255],[142,273],[130,306],[116,332],[100,354],[67,369]],3.8,{dirt:true});
  road([[highwayX(-84),-84],[353,-84],[332,-94],[303,-101],[276,-101]],3.8,{dirt:true});
  road([[-109,58],[-112,84],[-127,104],[-139,128],[-139,141]],4.0,{dirt:true});
  road([[highwayX(263),263],[421,267],[446,265],[473,252],[499,250]],4,{dirt:true});
  road([[45,3.8],[45,-4],[45,-13],[57,-16]],4.5,{dirt:true});
  road([[154,258],[145,258],[135,255],[121,255]],3.4,{dirt:true});

  // Мост и тумбы стоят на поднятом участке дороги.
  box(bridgeX,.65,63,16,.68,8.35,'#9b9d93');
  for(const z of [58.9,67.1]){
    box(bridgeX,1.10,z,16.3,.24,.42,'#c2beac');
    for(const x of [-7.8,-3.9,0,3.9,7.8])box(bridgeX+x,1.66,z,.17,1.10,.17,'#667470');
    for(const h of [1.71,2.14])box(bridgeX,h,z,16,.13,.14,'#73817c');
  }
  // Остановочный карман на восточном подъезде.
  box(339,.135,166.1,14,.12,3.3,'#a5a59b');
  box(339,.23,163.4,8.1,.23,2.85,'#c7c4b8');
  for(const x of [335.9,342.1])box(x,1.49,162.6,.18,2.55,.18,'#586869');
  box(339,1.56,162.55,5.9,1.75,.11,'#94aaa4');
  box(339,2.85,163.4,7.2,.23,2.95,'#596f70');
  box(339,.73,163.0,4.7,.18,.60,'#a68561');
  box(344,.98,164,.13,1.84,.13,'#6e746c');box(344,2.05,164,.67,.67,.15,'#718c9c');

  function barn(x,z,w,d,h,wall,roof){
    box(x,h/2,z,w,h,d,wall);
    const left=x-w/2-.5,right=x+w/2+.5,front=z+d/2+.5,back=z-d/2-.5,top=h+w*.27;
    for(const end of [front,back])triangle([left,h,end],[x,top,end],[right,h,end],wall);
    for(const edge of [left,right]){
      triangle([edge,h,front],[edge,h,back],[x,top,back],roof);
      triangle([edge,h,front],[x,top,back],[x,top,front],roof);
    }
    box(x,1.8,front-.43,w*.40,3.6,.18,'#655f55');
  }
  box(-138,.055,140,43,.12,31,'#bdb39b');
  road([[257,-15.52],[256,-10],[252,-2]],3.82,{dirt:true});
  road([[252,-7],[230,-6],[198,-7],[179,-12],[175,-18]],3.45,{dirt:true});
  box(178,.037,-23,27,.11,19,'#c6b584');
  barn(172,-24,10.8,12,5.25,'#b2553d','#445e69');
  barn(185,-26,6.3,8.6,3.8,'#ce7052','#536770');
  for(const s of [-1,1])beam([172+s*2,.24,-17.84],[172-s*2,3.53,-17.84],.16,'#f6ead0');
  for(let i=0;i<4;i++)tree(162,-11-6*i,5.6+i%3,i,false,5.1);
  barn(-151,140,12,22,4.8,'#a67660','#747c74');
  barn(-127,148,9,13,3.4,'#a5977d','#6d787c');
  for(const x of [-146,-139]){
    solid('roll',x,3.8,120,2.8,7.6,2.8,'#adb5ad');
    solid('fir',x,8.28,120,3,1.5,3,'#87938b');
    for(const h of [1.4,3.9,6.4])solid('roll',x,h,120,2.86,.11,2.86,'#8e9a94');
  }
  // Плодовый сад с проездом для техники и площадкой разгрузки.
  box(269,.05,-103,18,.11,13,'#b7ac91');
  barn(263,-111,8,13,3.3,'#968c74','#718071');
  for(let row=0;row<5;row++)for(let col=0;col<7;col++){
    tree(208+col*8.3,-78-row*7.8,3.6+(row+col)%3*.32,row*7+col,false,4.0);
  }
  barn(64,378,13,21,4.3,'#a99473','#82877a');
  // Северная площадка снабжает стройку. Между бытовками и штабелями оставлен проезд.
  box(61,.054,-17,39,.12,18,'#b4ad99');
  for(const x of [51,60]){
    box(x,1.43,-22,7.6,2.7,3.1,'#b6aca0');
    box(x,2.84,-22,7.9,.20,3.4,'#748288');
    box(x-2.25,1.21,-20.4,1.0,2.08,.12,'#637576');
    for(const dx of [.1,2.05])box(x+dx,1.73,-20.4,1.43,.93,.12,'#83a0a5');
  }
  for(let i=0;i<3;i++)for(let level=0;level<4;level++){
    box(68+i*4.4,.28+level*.31,-21,3.5,.28,2.3,'#bc946a');
  }
  for(let i=0;i<4;i++){
    box(68+i*2.35,.61,-12,1.98,1.02,2.14,'#b99f89');
    box(68+i*2.35,1.14,-12,.14,.08,2.17,'#776e62');
  }
  // Теплицы и грядки стоят рядом с проселком. Поперечные дуги читаются и сверху.
  for(const x of [109,117]){
    const profile=[[-2.65,.20],[-2.55,1.5],[-1.85,2.40],[0,2.86],[1.85,2.4],[2.55,1.5],[2.65,.20]];
    const z1=261,z2=278;
    for(let i=1;i<profile.length;i++){
      const [u,h]=profile[i-1],[v,k]=profile[i],a=[x+u,h,z1],b=[x+v,k,z1],c=[x+v,k,z2],d=[x+u,h,z2];
      const tint=i<4?'#b8cac0':'#d0d5c6';
      triangle(a,d,c,tint);triangle(a,c,b,tint);
      for(const z of [z1,z1+4.25,z1+8.50,z1+12.75,z2])beam([x+u,h,z],[x+v,k,z],.085,'#83958c');
      for(const z of [z1,z2]){
        triangle([x,.15,z],[x+u,h,z],[x+v,k,z],'#b4c4b9');
      }
    }
    box(x,1.14,z1-.05,1.65,2.14,.12,'#869b91');
  }
  for(let row=0;row<5;row++){
    const x=88+row*2.5;
    box(x,.13,268,1.45,.21,16,'#a39172');
    for(let i=0;i<12;i++)solid('crown',x,.43,261+i*1.25,.53,.42,.49,row%2?'#73885a':'#87935c',i);
  }
  for(let i=0;i<7;i++){
    const x=313+i*13,z=183+(i*i)*.16;
    if(Math.abs(x-highwayX(z))<9)continue;
    box(x,3.65,z,.24,7.3,.24,'#88765e');box(x,7.05,z,.25,.18,2.15,'#897e6d');
    if(i<6 && Math.abs(x+13-highwayX(183+(i+1)**2*.16))>=9){
      for(const off of [-.78,.78]){
        const q=[x+6.5,6.61,z+off+(2*i+1)*.08];
        beam([x,7.2,z+off],q,.075,'#67716c');
        beam(q,[x+13,7.2,183+(i+1)**2*.16+off],.075,'#67716c');
      }
    }
  }
  // Группы посадок подчеркивают развилки и оставляют открытым вид на поселок.
  for(const [x,z,n] of [[48,-7,4],[211,-10,3],[59,248,4],[246,248,3],[-87,52,4],[350,155,3],[427,262,3]]){
    for(let i=0;i<n;i++)tree(x+i*5.6,z+Math.sin(i*2)*2.1,4.1+(i%3)*1.1,i+4,false);
  }
}
