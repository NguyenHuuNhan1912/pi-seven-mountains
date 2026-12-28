import * as THREE from "three";
import { ATMOSPHERE, NOISE, OUTPUT, TERRAIN_SAMPLING } from "../shaders/chunks";
import { atmosphere, highlight, terrainUniforms } from "../lib/uniforms";
import type { TerrainData } from "../lib/terrain-data";
import { EXAGGERATION } from "../config";

const vertex = /* glsl */ `
${ATMOSPHERE}
${TERRAIN_SAMPLING}
varying vec3 vWorld;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  #ifdef RELIEF
    w.y+=texture2D(tHeight,terrainUv(w.xz)).r;
  #endif
  vWorld=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const fragment = /* glsl */ `
precision highp float;
precision highp int;
${NOISE}
${ATMOSPHERE}
${TERRAIN_SAMPLING}
uniform sampler2D tRegions;
uniform float uGlow[9];
uniform float uDim;
uniform float uContour;
uniform float uExaggeration;
varying vec3 vWorld;

/* Rice paddies: long parcels, turned block by block, some of them flooded. */
vec4 paddies(vec2 p, float px){
  vec2 block=floor(p/vec2(2.1,1.7));
  float turn=(hash(block)-.5)*.35+step(.55,hash(block+4.7))*1.5708;
  float s=sin(turn), c=cos(turn);
  vec2 q=mat2(c,-s,s,c)*p;
  vec2 cell=vec2(.42,.115);
  vec2 g=q/cell, id=floor(g), f=fract(g);
  float r=hash(id+block*13.), r2=hash(id*1.7+block*3.1);
  vec2 e2=min(f,1.-f)*cell;
  float bund=1.-smoothstep(.004,.009+px*.8,min(e2.x,e2.y));
  float keep=1.-smoothstep(.03,.11,px);
  vec3 young=vec3(.055,.135,.045), deep=vec3(.022,.075,.034), ripe=vec3(.16,.135,.042);
  vec3 col=mix(deep,young,r); col=mix(col,ripe,step(.84,r2)*.75);
  vec3 mean=vec3(.045,.105,.042);
  col=mix(mean,col,keep);
  col=mix(col,col*.42,bund*keep);
  float wet=step(.63,hash(id*2.3+block))*keep*(1.-bund);
  return vec4(col,wet);
}

void main(){
  vec2 uv=terrainUv(vWorld.xz);
  vec2 inside=step(vec2(0.),uv)*step(uv,vec2(1.));
  float on=inside.x*inside.y;
  vec4 surf=texture2D(tSurface,uv);
  vec3 N=vec3(surf.r*2.-1.,0.,surf.g*2.-1.); N.y=sqrt(max(1.-dot(N.xz,N.xz),.02));
  N=mix(vec3(0.,1.,0.),N,on);
  float ao=mix(1.,surf.a,on), sun=mix(1.,sunAt(uv),on), water=surf.b*on;
  float h=max(vWorld.y,0.)/uExaggeration*1000.;
  vec3 V=cameraPosition-vWorld; float dist=length(V); V/=dist;
  float px=length(fwidth(vWorld.xz));

  float hill=smoothstep(4.,16.,h);
  float slope=1.-N.y;

  /* Broken ground: finer relief than the radar data can carry. */
  float near=1.-smoothstep(7.,22.,dist);
  vec2 np=vWorld.xz*9.;
  float n1=fbm(np), nX=fbm(np+vec2(.12,0.)), nZ=fbm(np+vec2(0.,.12));
  N=normalize(N+vec3(n1-nX,0.,n1-nZ)*(1.6+slope*3.)*hill*mix(.45,1.,near));

  vec4 field=paddies(vWorld.xz,px);
  float canopy=fbm(vWorld.xz*22.);
  vec3 forest=mix(vec3(.010,.040,.022),vec3(.040,.105,.040),smoothstep(.25,.75,canopy));
  forest=mix(forest,vec3(.075,.12,.045),smoothstep(.55,.8,fbm(vWorld.xz*1.9+3.))*.55);
  vec3 rock=mix(vec3(.075,.085,.075),vec3(.17,.165,.14),n1);
  float bare=smoothstep(.30,.50,slope+(n1-.5)*.34)*smoothstep(20.,70.,h);
  vec3 albedo=mix(forest,rock,bare*.85);
  albedo=mix(field.rgb,albedo,hill);
  albedo*=mix(1.4,1.45,uDay);

  float ndl=max(dot(N,uSunDir),0.);
  float wrap=max(dot(N,uSunDir)*.6+.4,0.);
  vec3 sunCol=sunTint()*mix(3.6,2.7,uDay);
  vec3 ambient=mix(vec3(.24,.60,.50),vec3(.72,.84,.80),uDay)*(N.y*.5+.5);
  vec3 col=albedo*(sunCol*sun*(ndl*.85+wrap*.15)+ambient*ao*ao*mix(.85,1.05,uDay));

  /* Still water: canals, lakes and flooded parcels mirror the sky. */
  float wet=max(water,field.a*.8*(1.-hill))*(1.-smoothstep(.02,.4,slope));
  if(wet>.01){
    float rip=(vnoise(vWorld.xz*46.+uTime*.35)-.5)*.05*(1.-smoothstep(.01,.12,px));
    vec3 wn=normalize(vec3(rip,1.,rip*.7));
    vec3 R=reflect(-V,wn);
    float fr=.06+.94*pow(1.-clamp(dot(V,wn),0.,1.),4.);
    vec3 refl=skyColor(normalize(vec3(R.x,abs(R.y)+.01,R.z)));
    float glint=pow(max(dot(R,uSunDir),0.),180.)*sun;
    vec3 deep=mix(vec3(.004,.022,.020),vec3(.10,.19,.17),uDay);
    vec3 w=mix(deep,refl,clamp(fr+.22,0.,1.))+sunTint()*glint*2.2;
    col=mix(col,w,wet);
  }

  /* Region highlight. */
  int id=int(floor(texture2D(tRegions,uv).r*255./30.+.5));
  float glow=0.; for(int i=1;i<9;i++){ if(i==id) glow=uGlow[i]; }
  glow*=on*smoothstep(6.,24.,h);

  /* Dawn light catches the ridge lines. */
  float rim=pow(1.-clamp(dot(normalize(mix(N,vec3(0.,1.,0.),.12)),V),0.,1.),3.2)*hill*ao;
  vec3 jade=vec3(.045,.62,.27), mint=vec3(.0,.52,.38);
  col+=mix(mint,jade,.5)*rim*mix(.34,.0,uDay)*(1.+glow*2.2);

  /* Contour lines: the drawing under the mountain. Every 50 m, heavier every 250 m. */
  float fw=max(fwidth(h),.0001);
  float c50=abs(fract(h/50.-.5)-.5)*50./fw, c250=abs(fract(h/250.-.5)-.5)*250./fw;
  float line=(1.-smoothstep(.35,1.35,c50))*.55+(1.-smoothstep(.7,1.9,c250))*.6;
  line*=hill*(1.-smoothstep(16.,42.,fw))*smoothstep(8.,20.,h);
  float strength=line*(uContour*(1.-uDim*.7)+glow*.95);
  vec3 lineDark=jade*1.5*strength;
  col=mix(col+lineDark*(1.-uDay),mix(col,vec3(.004,.16,.095),clamp(strength,0.,1.)*.8),uDay);
  col+=albedo*glow*mix(vec3(.4,2.6,1.5),vec3(.5,.9,.6),uDay)*.55*ao;
  col*=1.-uDim*(1.-clamp(glow,0.,1.))*mix(.5,.16,uDay);

  col=applyFog(col,vWorld,1.);
  gl_FragColor=vec4(col,1.);
  ${OUTPUT}
}`;

export function createTerrainMaterial(terrain: TerrainData, relief: boolean) {
  return new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    defines: relief ? { RELIEF: "" } : {},
    uniforms: {
      ...atmosphere,
      ...highlight,
      ...terrainUniforms(terrain),
      tRegions: { value: terrain.regions },
      uExaggeration: { value: EXAGGERATION },
    },
  });
}
