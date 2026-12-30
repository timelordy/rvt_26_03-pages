import * as T from './vendor/three-orbit-0.180.js?v=roads1';
import {modelStatus} from './model-status.js?v=dec30b';

// Центры стекол из Revit относительно начала модели. Только уличные светильники.
const fixtures=new Map([[4,[
  [-12.198,0.749,-16.796],[12.167,0.749,-16.806],[0.061,0.749,-16.806],[0.7,0.749,-7.758],
  [-8.2,0.749,-7.755],[-8.103,0.749,-5.656],[6.58,0.749,-0.4],[6.58,0.749,1.3],
  [7.797,0.749,-5.656],[0.297,0.749,-5.656],[7.834,0.749,11.03],[7.866,0.749,-0.4],
  [7.866,0.749,1.3],[7.92,0.749,6.03],[-1.2,0.749,13.8],[-6.271,0.749,13.8],
  [-6.271,0.749,11.58],[-11.271,0.749,16.931],[11.199,0.749,16.946],[-11.548,0.749,6.931],
  [-11.392,0.749,11.931],[11.33,0.749,11.946],[11.448,0.749,6.946],[11.743,0.749,-1.806],
  [11.923,0.749,-6.806],[12.049,0.749,-11.806],[-12.128,0.749,-11.756],[-12.009,0.749,-6.756],
  [-11.85,0.749,-1.756],[-6.439,0.749,-16.806],[6.58,0.749,-16.806],[-6.07,0.749,16.931],
  [-1.436,0.749,16.946],[-6.07,0.749,18.051],[-1.436,0.749,18.081],[9.634,0.749,13.76],
  [-5.505,2.427,9.066],[-2.161,2.427,9.066],[-0.035,2.427,9.138],[3.304,2.427,9.138],
  [-6.166,2.427,0.304],[-6.166,2.427,4.604],[-0.12,2.427,-4.238],[6.166,2.427,-0.695],
  [6.166,2.427,1.572]
]],[15,[
  [6.876,3.202,-6.415],[9.076,3.202,-6.415],[11.536,3.202,-6.415],
  [6.876,3.202,-3.415],[9.076,3.202,-3.415],[11.536,3.202,-3.415]
]]]);

// Один проход по небольшим областям экрана вокруг фонарей. Глубина отсекает дальние поверхности.
export function gardenLights(houses,streetLamps,depthMap,projectionInverse,cameraWorld,evening){
  const lamps=streetLamps.map(point=>new T.Vector3(...point));
  for(const [id,points] of fixtures){
    const house=houses.get(id);
    if(!house||modelStatus.get(id)!=='accepted')continue;
    for(const point of points)lamps.push(new T.Vector3(...point).add(house.position));
  }
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    uniforms:{depthMap,projectionInverse,cameraWorld,evening,streetCount:{value:streetLamps.length},view:{value:null},projection:{value:null}},
    vertexShader:`
      uniform mat4 view,projection;
      uniform int streetCount;
      varying vec3 center;
      varying vec2 uvScreen,offset;
      varying float range,poolRadius;
      void main(){
        center=instanceMatrix[3].xyz;
        // Во дворе высокие фонари стоят ближе друг к другу, чем на улице.
        poolRadius=gl_InstanceID<streetCount?5.4:2.6;
        range=center.y>3.?poolRadius+2.85:(center.y>1.6?3.15:2.08);
        offset=position.xy*2.*range;
        vec4 p=view*vec4(center,1.);
        p.xy+=offset;
        gl_Position=projection*p;
        uvScreen=gl_Position.xy*.5+.5;
      }
    `,
    fragmentShader:`
      uniform sampler2D depthMap;
      uniform mat4 projectionInverse,cameraWorld;
      uniform float evening;
      varying vec3 center;
      varying vec2 uvScreen,offset;
      varying float range,poolRadius;
      void main(){
        float z=texture2D(depthMap,uvScreen).r;
        vec3 p=(cameraWorld*projectionInverse*vec4(uvScreen*2.-1.,z*2.-1.,1.)).xyz;
        vec3 delta=p-center;
        float d=length(delta);
        float beam=1.-smoothstep(.05,range,d);
        float light=beam*beam*(1.-smoothstep(-.1,.64,delta.y)*.87);
        if(center.y>3.){
          float pool=1.-smoothstep(0.,poolRadius,length(delta.xz));
          light=pool*pool*smoothstep(.15,2.4,-delta.y)*.84+beam*.19;
        }
        float radius=length(offset);
        float visibility=1.-smoothstep(.16,.42,dot(delta,cameraWorld[2].xyz));
        float core=(1.-smoothstep(.055,.125+min(.12,fwidth(radius)),radius))*visibility;
        float halo=exp(-6.*radius)*visibility;
        vec3 tint=mix(vec3(1.,.51,.17),vec3(1.,.89,.57),core);
        gl_FragColor=vec4(tint,evening*min(.98,.65*light+.44*halo+.93*core));
        #include <colorspace_fragment>
      }
    `
  });
  const lampMesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),material,lamps.length);
  const matrix=new T.Matrix4();
  lamps.forEach((v,i)=>lampMesh.setMatrixAt(i,matrix.makeTranslation(v.x,v.y,v.z)));
  lampMesh.frustumCulled=false;lampMesh.renderOrder=1;lampMesh.name='garden-lights';
  return lampMesh;
}
