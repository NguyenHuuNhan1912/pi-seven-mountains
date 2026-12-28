"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { atmosphere, terrainUniforms } from "../lib/uniforms";
import type { TerrainData } from "../lib/terrain-data";
import { ATMOSPHERE, NOISE, OUTPUT, TERRAIN_SAMPLING } from "../shaders/chunks";

const vertex = /* glsl */ `
varying vec3 vWorld;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

/* Stacked sheets of mist. Each one thins out where the ground rises through it, so valleys fill first. */
const fragment = /* glsl */ `
${NOISE}
${ATMOSPHERE}
${TERRAIN_SAMPLING}
uniform float uLayer;
varying vec3 vWorld;
void main(){
  vec2 uv=terrainUv(vWorld.xz);
  float ground=texture2D(tHeight,clamp(uv,0.,1.)).r;
  float depth=vWorld.y-ground;
  if(depth<=0.) discard;
  vec2 drift=vec2(.021,.013)*uTime*(1.+uLayer*.25);
  vec2 q=vWorld.xz*.30+uLayer*5.7;
  float warp=fbm(q*.7-drift*.6);
  float n=fbm(q+warp*1.5+drift);
  float fine=fbm(q*3.4-drift*2.);
  float a=smoothstep(.40,.80,n*.8+fine*.28);
  a*=smoothstep(0.,.075,depth);
  float r=length(vWorld.xz*vec2(1.,.78));
  a*=1.-smoothstep(12.,24.,r);
  vec3 V=vWorld-cameraPosition; float d=length(V);
  a*=smoothstep(.5,3.4,d)*smoothstep(.0,.05,abs(V.y/d)+.012);
  /* Seen from high above the sheets stack up, so they thin out. */
  a*=1.-.6*smoothstep(7.,20.,cameraPosition.y);
  float s=pow(max(dot(V/d,uSunDir),0.),4.);
  vec3 col=mix(vec3(.12,.33,.27),vec3(.90,.94,.90),uDay)+sunTint()*s*mix(.26,.12,uDay);
  gl_FragColor=vec4(applyFog(col,vWorld,.7),a*mix(.34,.17,uDay)*(1.-uLayer*.09));
  ${OUTPUT}
}`;

const HEIGHTS = [0.07, 0.15, 0.25, 0.38, 0.54];

export function Mist({ terrain, layers }: { terrain: TerrainData; layers: number }) {
  const geometry = useMemo(() => new THREE.PlaneGeometry(64, 64).rotateX(-Math.PI / 2), []);
  const materials = useMemo(
    () =>
      HEIGHTS.slice(0, layers).map(
        (_, i) =>
          new THREE.ShaderMaterial({
            vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide,
            uniforms: { ...atmosphere, ...terrainUniforms(terrain), uLayer: { value: i } },
          }),
      ),
    [terrain, layers],
  );
  useEffect(() => () => { geometry.dispose(); materials.forEach((m) => m.dispose()); }, [geometry, materials]);
  return materials.map((m, i) => <mesh key={i} geometry={geometry} material={m} position-y={HEIGHTS[i]} renderOrder={5 + i} />);
}
