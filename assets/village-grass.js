// Рисунок привязан к земле в метрах и остается на месте при повороте камеры.
export function paintLawn(material,masked=false){
  material.customProgramCacheKey=()=>masked?'parcel-grass':'garden-grass';
  material.onBeforeCompile=shader=>{
    const vertexHeader='varying vec2 lawnXZ; varying float lawnAmount;\n'+(masked?'attribute float lawnMask;\n':'');
    shader.vertexShader=vertexHeader+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nvec3 groundPt=(modelMatrix*vec4(transformed,1.)).xyz; lawnXZ=groundPt.xz;'+
      (masked?'lawnAmount=lawnMask;':'lawnAmount=1.-smoothstep(.22,.70,abs(groundPt.y-.14));'));
    shader.fragmentShader='varying vec2 lawnXZ; varying float lawnAmount;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float cut=lawnXZ.x*.88+lawnXZ.y*.44;
        float stripe=sin(cut*1.12)/(1.+fwidth(cut)*1.12);
        float cloud=sin(lawnXZ.x*.27+sin(lawnXZ.y*.38))*cos(lawnXZ.y*.22);
        ${masked?'':'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.48,.12),lawnAmount*.43);'}
        diffuseColor.rgb*=1.+lawnAmount*(.052*stripe+.030*cloud);`);
  };
}
