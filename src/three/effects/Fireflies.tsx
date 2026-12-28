"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mountainSlugs } from "@/data/mountains";
import { summits } from "../config";
import { seeded } from "../lib/random";
import { atmosphere } from "../lib/uniforms";
import type { TerrainData } from "../lib/terrain-data";
import { OUTPUT } from "../shaders/chunks";

const vertex = /* glsl */ `
uniform float uTime;
attribute vec4 aSeed;
varying float vA; varying float vWarm;
void main(){
  vec3 p=position;
  p.x+=sin(uTime*(.12+aSeed.x*.2)+aSeed.y*40.)*.28;
  p.y+=sin(uTime*(.2+aSeed.y*.3)+aSeed.z*40.)*.09;
  p.z+=cos(uTime*(.10+aSeed.z*.2)+aSeed.x*40.)*.28;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  float d=-mv.z;
  float blink=pow(max(.5+.5*sin(uTime*(.5+aSeed.w*1.4)+aSeed.x*50.),0.),3.);
  vA=(.15+.85*blink)*smoothstep(.3,1.4,d)*(1.-smoothstep(16.,30.,d));
  vWarm=step(.72,aSeed.w);
  gl_PointSize=clamp((26.+aSeed.x*30.)/d,1.5,16.)*(1.+blink*.5);
  gl_Position=projectionMatrix*mv;
}`;
const fragment = /* glsl */ `
uniform float uDay;
varying float vA; varying float vWarm;
void main(){
  float r=length(gl_PointCoord-.5)*2.;
  float a=pow(max(1.-r,0.),2.4);
  vec3 c=mix(vec3(.10,1.5,.75),vec3(1.7,.85,.25),vWarm);
  gl_FragColor=vec4(mix(c,vec3(1.,1.,.92),uDay)*a*vA*mix(1.5,.5,uDay),a*vA);
  ${OUTPUT}
}`;

export function Fireflies({ terrain, count }: { terrain: TerrainData; count: number }) {
  const { geometry, material } = useMemo(() => {
    const rand = seeded(9);
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4).map(() => rand());
    for (let i = 0; i < count; i++) {
      const [sx, , sz] = summits[mountainSlugs[i % 7]];
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 5.5;
      const x = sx + Math.cos(a) * r;
      const z = sz + Math.sin(a) * r;
      pos.set([x, terrain.heightAt(x, z) + 0.05 + rand() * rand() * 1.1, z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...atmosphere },
    });
    return { geometry: g, material: m };
  }, [terrain, count]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={20} />;
}
