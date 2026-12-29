// Координаты в метрах позволяют показать детали при приближении с любой стороны.
export function finishHouseSurface(material){
  const pane=material.name==='FacadeGlass';
  if(pane){
    material.color.set('#85b9d1');
    material.roughness=.39;
  }
  const glass=pane||(material.transparent&&material.opacity<.85);
  material.customProgramCacheKey=()=>pane?'lit-window':glass?'sky-glass':'painted-house';
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 surfacePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nsurfacePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 surfacePoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+(glass?`
        float reflection=.5+.5*sin(surfacePoint.y*1.52+(surfacePoint.x+surfacePoint.z)*.56);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.65,.79),.08+.22*reflection);
      `:`
        vec3 n=normalize(cross(dFdx(surfacePoint),dFdy(surfacePoint)));
        if(n.y<0.)n=-n;
        float slopeMask=smoothstep(.40,.63,n.y)*(1.-smoothstep(.955,.995,n.y))*smoothstep(2.5,3.8,surfacePoint.y);
        vec2 down=n.xz/max(.01,length(n.xz));
        vec2 across=vec2(-down.y,down.x);
        float course=dot(surfacePoint.xz,down)/(.45*max(n.y,.5));
        float sheet=dot(surfacePoint.xz,across)/.84+.5*mod(floor(course),2.);
        float aa=fwidth(course),bb=fwidth(dot(surfacePoint.xz,across)/.84);
        float line=1.-smoothstep(.018,.048+aa,abs(fract(course+.5)-.5));
        float endLine=1.-smoothstep(.009,.027+bb,abs(fract(sheet+.5)-.5));
        float detail=1.-smoothstep(.20,.75,max(aa,bb));
        float tile=.5+.5*sin(37.1*floor(course)+63.36*floor(sheet));
        diffuseColor.rgb*=1.+slopeMask*detail*(.05*sin(course*6.283)-.16*line-.072*endLine+.057*(tile-.5));
        float foot=1.-smoothstep(.06,1.35,surfacePoint.y);
        diffuseColor.rgb*=1.-.13*foot*(1.-n.y);
      `));
    if(pane)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float lit=clamp(emissive.r,0.,1.);
      float gradient=.5+.5*sin(1.76*surfacePoint.y+.38*(surfacePoint.x-surfacePoint.z));
      float tint=.5+.5*sin(.42*surfacePoint.x+.34*surfacePoint.z+surfacePoint.y*.83);
      vec3 warm=vec3(1.,.43,.102)+vec3(.05,.25,.19)*gradient+vec3(0.,.077,.058)*tint;
      outgoingLight=mix(outgoingLight-totalEmissiveRadiance,warm,lit);
      #include <opaque_fragment>
      gl_FragColor.a=1.-lit;
    `);
  };
}
