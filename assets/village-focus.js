import * as T from './vendor/three-orbit-0.180.js?v=roads1';

import {gardenLights} from './village-lights.js?v=lights1';

// Глубина кадра позволяет восстановить координаты даже у выступающих крыш и крон.
export function createVillageFocus(renderer,world,houses,streetLamps){
  const buffer=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)});
  buffer.texture.colorSpace=T.SRGBColorSpace;
  const uniforms={
    evening:{value:0},windowLight:{value:null},
    picture:{value:buffer.texture},depthMap:{value:buffer.depthTexture},
    projectionInverse:{value:null},cameraWorld:{value:null},
    townCenter:{value:new T.Vector2(world.width/2,world.height/2)},
    radiusUV:{value:new T.Vector2()},texel:{value:new T.Vector2()},depthSpan:{value:1}
  };
  // На стеклах в альфа-канале хранится маска света. Отделяем ее от ярких вывесок и фонарей.
  const small=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const blurred=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  uniforms.windowLight.value=small.texture;
  const mask=new T.ShaderMaterial({
    uniforms:{picture:uniforms.picture,texel:uniforms.texel},depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform sampler2D picture;
      uniform vec2 texel;
      varying vec2 coord;
      void main(){
        float light=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          light+=1.-texture2D(picture,coord+vec2(float(i),float(j))*texel*1.6).a;
        }
        gl_FragColor=vec4(vec3(light/9.),1.);
      }
    `
  });
  // Два прохода размытия в четверть размера, по горизонтали и по вертикали.
  const blur=new T.ShaderMaterial({
    uniforms:{image:{value:small.texture},stepUV:{value:new T.Vector2()}},
    depthTest:false,depthWrite:false,vertexShader:mask.vertexShader,
    fragmentShader:`
      uniform sampler2D image;
      uniform vec2 stepUV;
      varying vec2 coord;
      void main(){
        float light=0.;
        for(int i=-4;i<=4;i++){
          float r=float(i);
          light+=texture2D(image,coord+stepUV*r).r*exp(-.19*r*r);
        }
        gl_FragColor=vec4(vec3(light*.248),1.);
      }
    `
  });
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D picture,depthMap,windowLight;
      uniform float evening;
      uniform mat4 projectionInverse,cameraWorld;
      uniform vec2 townCenter,radiusUV,texel;
      uniform float depthSpan;
      float contact(vec2 offset,float depth,vec2 slope){
        float sampleZ=texture2D(depthMap,coord+offset*texel).r;
        float delta=(depth+dot(slope,offset)-sampleZ)*depthSpan;
        return smoothstep(.045,.35,delta)*(1.-smoothstep(1.7,5.5,delta));
      }
      void main(){
        float depth=texture2D(depthMap,coord).r;
        vec4 view=projectionInverse*vec4(coord*2.-1.,depth*2.-1.,1.);
        vec2 ground=(cameraWorld*vec4(view.xyz/view.w,1.)).xz;
        vec2 outside=max(abs(ground-townCenter)-(townCenter-vec2(4.,6.)),0.);
        float blur=smoothstep(1.,64.,length(outside))*smoothstep(25.,92.,min(projectionInverse[0][0],projectionInverse[1][1]));
        vec3 color=texture2D(picture,coord).rgb;
        vec2 slope=clamp(vec2(dFdx(depth),dFdy(depth)),vec2(-.3/depthSpan),vec2(.3/depthSpan));
        if(blur>.01){
          vec2 radius=radiusUV*blur;
          vec3 sum=color*2.;
          for(int i=0;i<16;i++){
            float t=(float(i)+.5)/16.;
            float angle=float(i)*2.399963;
            vec2 offset=vec2(cos(angle),sin(angle))*sqrt(t)*radius;
            sum+=texture2D(picture,coord+offset).rgb*(1.-.55*t);
          }
          color=sum/13.6;
        }else{
          float crease=(contact(vec2(2.,1.),depth,slope)+contact(vec2(-1.,2.),depth,slope)
            +contact(vec2(-2.,-1.),depth,slope)+contact(vec2(1.,-2.),depth,slope))*.25;
          color*=mix(vec3(1.),vec3(.69,.75,.83),crease);
        }
        if(evening>0.){
          float glow=texture2D(windowLight,coord).r;
          color+=(1.-color)*vec3(.76,.33,.079)*glow;
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  });
  const screen=new T.Scene(),camera2D=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
  quad.frustumCulled=false;screen.add(quad);
  const lamps=gardenLights(houses,streetLamps,uniforms.depthMap,uniforms.projectionInverse,uniforms.cameraWorld,uniforms.evening);
  screen.add(lamps);
  return {
    resize(width,height){
      const ratio=renderer.getPixelRatio();
      const samples=Math.min(width*height*ratio*ratio<1400000?4:2,renderer.capabilities.maxSamples);
      if(buffer.samples!==samples){buffer.dispose();buffer.samples=samples;}
      buffer.setSize(Math.max(1,Math.floor(width*ratio)),Math.max(1,Math.floor(height*ratio)));
      uniforms.texel.value.set(1/buffer.width,1/buffer.height);
      small.setSize(Math.ceil(buffer.width/4),Math.ceil(buffer.height/4));
      blurred.setSize(small.width,small.height);
      const radius=width<600?3.7:5.8;
      uniforms.radiusUV.value.set(radius/width,radius/height);
    },
    render(scene,camera,evening){
      uniforms.projectionInverse.value=camera.projectionMatrixInverse;
      uniforms.cameraWorld.value=camera.matrixWorld;
      uniforms.depthSpan.value=camera.far-camera.near;
      renderer.setRenderTarget(buffer);renderer.render(scene,camera);
      uniforms.evening.value=evening;
      lamps.visible=false;
      if(evening>0){
        const radius=Math.min(6,2.25+camera.zoom*.31);
        quad.material=mask;
        renderer.setRenderTarget(small);renderer.render(screen,camera2D);
        quad.material=blur;
        blur.uniforms.image.value=small.texture;
        blur.uniforms.stepUV.value.set(radius/buffer.width,0);
        renderer.setRenderTarget(blurred);renderer.render(screen,camera2D);
        blur.uniforms.image.value=blurred.texture;
        blur.uniforms.stepUV.value.set(0,radius/buffer.height);
        renderer.setRenderTarget(small);renderer.render(screen,camera2D);
        quad.material=material;
        lamps.material.uniforms.view.value=camera.matrixWorldInverse;
        lamps.material.uniforms.projection.value=camera.projectionMatrix;
        lamps.visible=lamps.count>0;
      }
      renderer.setRenderTarget(null);renderer.render(screen,camera2D);
    },
    dispose(){
      buffer.dispose();small.dispose();blurred.dispose();blur.dispose();mask.dispose();quad.geometry.dispose();material.dispose();
      lamps.geometry.dispose();lamps.material.dispose();lamps.dispose();
    }
  };
}
