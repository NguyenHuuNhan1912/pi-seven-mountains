"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mountainSlugs } from "@/data/mountains";
import { summits } from "../config";
import { seeded } from "../lib/random";
import { atmosphere, terrainUniforms } from "../lib/uniforms";
import type { TerrainData } from "../lib/terrain-data";
import { ATMOSPHERE, NOISE, OUTPUT, TERRAIN_SAMPLING } from "../shaders/chunks";

const vertex = /* glsl */ `
uniform float uTime;
attribute vec4 aCloud;   /* xyz centre, w size */
attribute float aSeed;
varying vec2 vUv; varying vec3 vWorld; varying float vSeed; varying float vLife;
void main(){
  vUv=uv; vSeed=aSeed;
  vec3 c=aCloud.xyz;
  float span=9.;
  c.z+=mod(aSeed*span*3.+uTime*(.03+.03*fract(aSeed*7.)),span)-span*.5;
  c.x+=sin(uTime*.02+aSeed*20.)*.4;
  vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 up=normalize(mix(vec3(0.,1.,0.),vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),.5));
  vec3 w=c+(right*position.x*2.7+up*position.y)*aCloud.w;
  vWorld=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  vLife=1.-smoothstep(.7,1.,abs(c.z-aCloud.z)/(span*.5));
}`;

const fragment = /* glsl */ `
${NOISE}
${ATMOSPHERE}
${TERRAIN_SAMPLING}
varying vec2 vUv; varying vec3 vWorld; varying float vSeed; varying float vLife;
void main(){
  vec2 p=vUv*2.-1.;
  float t=uTime*.018;
  float n=fbm(p*vec2(2.2,1.5)+vSeed*31.+vec2(t,0.));
  float m=fbm(p*vec2(5.2,3.6)-vSeed*17.-vec2(t*1.7,0.));
  float body=1.-length(p*vec2(1.,1.15+p.y*.35));
  float a=smoothstep(.05,.62,body+(n-.5)*1.05+(m-.5)*.4);
  a*=smoothstep(0.,.22,1.-abs(p.x))*smoothstep(0.,.25,1.-abs(p.y));
  float ground=texture2D(tHeight,clamp(terrainUv(vWorld.xz),0.,1.)).r;
  a*=smoothstep(-.02,.22,vWorld.y-ground);
  vec3 V=vWorld-cameraPosition; float d=length(V); V/=d;
  a*=smoothstep(3.,9.,d)*vLife;
  float s=max(dot(V,uSunDir),0.);
  float top=smoothstep(-.6,.7,p.y+(n-.5)*.8);
  vec3 shade=mix(vec3(.08,.20,.18),vec3(.62,.72,.70),uDay);
  vec3 lit=mix(vec3(.26,.47,.39),vec3(1.0,1.0,.97),uDay)+sunTint()*pow(s,3.)*mix(.65,.10,uDay)*(1.-a*.5);
  gl_FragColor=vec4(applyFog(mix(shade,lit,top),vWorld,.55),a*mix(.44,.30,uDay));
  ${OUTPUT}
}`;

/** Summit clouds: they gather around the peaks and drift north to south. */
export function Clouds({ terrain, count }: { terrain: TerrainData; count: number }) {
  const { geometry, material } = useMemo(() => {
    const rand = seeded(77);
    const g = new THREE.InstancedBufferGeometry();
    const quad = new THREE.PlaneGeometry(2, 2);
    g.index = quad.index;
    g.attributes.position = quad.attributes.position;
    g.attributes.uv = quad.attributes.uv;
    const clouds = new Float32Array(count * 4);
    const seeds = new Float32Array(count);
    const tall = mountainSlugs.filter((s) => summits[s][1] > 0.5);
    for (let i = 0; i < count; i++) {
      const [x, y, z] = summits[tall[i % tall.length]];
      const a = rand() * Math.PI * 2;
      const r = 0.8 + rand() * 2.8;
      clouds.set([x + Math.cos(a) * r, y * (0.62 + rand() * 0.55), z + Math.sin(a) * r, 0.42 + rand() * 0.62], i * 4);
      seeds[i] = rand();
    }
    g.setAttribute("aCloud", new THREE.InstancedBufferAttribute(clouds, 4));
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
    g.instanceCount = count;
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false,
      uniforms: { ...atmosphere, ...terrainUniforms(terrain) },
    });
    return { geometry: g, material: m };
  }, [terrain, count]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={12} />;
}
