/** Shared GLSL. Colours are linear. uDay runs from 0 (jade dawn) to 1 (misty daylight). */
export const NOISE = /* glsl */ `
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
`;

export const ATMOSPHERE = /* glsl */ `
uniform float uTime;
uniform float uDay;
uniform vec3 uSunDir;
vec3 sunTint(){ return mix(vec3(1.,.47,.13), vec3(1.,.92,.74), uDay); }
vec3 skyColor(vec3 d){
  float y=max(d.y,0.);
  vec3 hor=mix(vec3(.090,.330,.245), vec3(.66,.80,.72), uDay);
  vec3 mid=mix(vec3(.010,.165,.150), vec3(.30,.56,.56), uDay);
  vec3 top=mix(vec3(.003,.050,.066), vec3(.09,.29,.35), uDay);
  vec3 c=mix(hor,mid,smoothstep(0.,.2,y));
  c=mix(c,top,smoothstep(.12,.7,y));
  float s=max(dot(d,uSunDir),0.);
  float low=mix(exp(-y*5.),1.,uDay);
  c+=sunTint()*(pow(s,5.)*mix(.15,.12,uDay)*low+pow(s,30.)*mix(.30,.22,uDay)+pow(s,260.)*mix(.55,.5,uDay)+smoothstep(.99955,.99975,s)*mix(2.4,2.4,uDay));
  return c;
}
vec3 applyFog(vec3 col, vec3 p, float amount){
  vec3 v=p-cameraPosition; float d=length(v); vec3 r=v/d;
  float b=2.4, a=mix(.058,.026,uDay);
  float k=d*r.y*b; k=abs(k)<1e-3?1e-3:k;
  float ground=a*exp(-b*max(cameraPosition.y,0.))*d*(1.-exp(-k))/k;
  float f=1.-exp(-(ground+d*mix(.0105,.0055,uDay))*amount);
  vec3 fc=skyColor(normalize(vec3(r.x,max(r.y,0.)+.015,r.z)));
  return mix(col,fc,f);
}
`;

export const TERRAIN_SAMPLING = /* glsl */ `
uniform sampler2D tHeight;
uniform sampler2D tSurface;
uniform sampler2D tLight;
uniform vec2 uSize;
vec2 terrainUv(vec2 xz){ return xz/uSize+.5; }
float sunAt(vec2 uv){ vec2 l=texture2D(tLight,uv).rg; return mix(l.r,l.g,uDay); }
`;

export const OUTPUT = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
