"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { atmosphere } from "../lib/uniforms";
import { ATMOSPHERE, NOISE, OUTPUT } from "../shaders/chunks";

const vertex = /* glsl */ `
varying vec3 vDir;
void main(){ vDir=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`;

const fragment = /* glsl */ `
${NOISE}
${ATMOSPHERE}
varying vec3 vDir;
void main(){
  vec3 d=normalize(vDir);
  vec3 c=skyColor(d);
  /* High, thin cloud lit from below by the sun. */
  vec2 p=d.xz/(max(d.y,0.)+.16);
  float t=uTime*.004;
  float n=fbm(p*vec2(1.1,2.6)+vec2(t,0.)), m=fbm(p*vec2(2.7,6.)-vec2(t*1.6,.3));
  float cirrus=smoothstep(.46,.86,n*.72+m*.36)*smoothstep(.02,.16,d.y)*(1.-smoothstep(.5,.95,d.y));
  float s=max(dot(d,uSunDir),0.);
  vec3 lit=mix(vec3(.06,.23,.195)+vec3(1.,.40,.13)*pow(s,6.)*.75, vec3(.95,.97,.93)+vec3(.16,.09,.0)*s, uDay);
  c=mix(c,lit,cirrus*mix(.42,.6,uDay));
  /* Stars fade out towards the dawn. */
  vec2 sp=vec2(atan(d.z,d.x)*62.,asin(clamp(d.y,-1.,1.))*70.);
  vec2 id=floor(sp); float r=hash(id);
  float star=step(.965,r)*smoothstep(.13,.0,length(fract(sp)-.5-(vec2(hash(id+3.),hash(id+9.))-.5)*.6));
  c+=vec3(.75,1.,.9)*star*(.35+.65*sin(uTime*.8+r*90.)*.5+.3)*smoothstep(.16,.6,d.y)*(1.-uDay)*(1.-pow(s,2.))*(1.-cirrus);
  gl_FragColor=vec4(c,1.);
  ${OUTPUT}
}`;

export function Sky() {
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 48, 32), []);
  const material = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...atmosphere }, side: THREE.BackSide, depthWrite: false }),
    [],
  );
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={-10} />;
}
