"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SIZE, toY } from "../config";
import { seeded } from "../lib/random";
import { atmosphere, highlight, terrainUniforms } from "../lib/uniforms";
import type { TerrainData } from "../lib/terrain-data";
import { ATMOSPHERE, NOISE, OUTPUT, TERRAIN_SAMPLING } from "../shaders/chunks";

/* Plants take their light from the baked terrain maps, so a forest costs no shadow pass. */
const vertex = /* glsl */ `
${NOISE}
${ATMOSPHERE}
${TERRAIN_SAMPLING}
uniform float uGlow[9];
uniform float uDim;
attribute vec4 aPlace;  /* xyz root, w scale */
attribute vec3 aLook;   /* tint, spin, region */
attribute float aTone;
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLit; varying float vTone; varying float vGlow; varying float vTint;
void main(){
  float s=sin(aLook.y), c=cos(aLook.y);
  mat3 spin=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  vec3 p=spin*position*aPlace.w;
  float sway=sin(uTime*1.1+aPlace.x*3.+aPlace.z*2.)*.5+sin(uTime*2.3+aPlace.z*7.)*.22;
  p.x+=sway*position.y*aPlace.w*.045;
  vWorld=p+aPlace.xyz;
  vNormal=spin*normal;
  vec2 uv2=terrainUv(aPlace.xz);
  vLit=vec3(sunAt(uv2),texture2D(tSurface,uv2).a,0.);
  vTone=aTone; vTint=aLook.x;
  int id=int(aLook.z+.5); vGlow=0.; for(int i=1;i<9;i++){ if(i==id) vGlow=uGlow[i]; }
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;

const fragment = /* glsl */ `
${ATMOSPHERE}
uniform float uDim;
uniform vec3 uLeaf;
uniform vec3 uLeafAlt;
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLit; varying float vTone; varying float vGlow; varying float vTint;
void main(){
  vec3 N=normalize(vNormal), V=normalize(cameraPosition-vWorld);
  vec3 bark=vec3(.045,.038,.028);
  vec3 albedo=mix(mix(uLeaf,uLeafAlt,vTint),bark,vTone)*mix(1.45,1.75,uDay);
  float ndl=max(dot(N,uSunDir)*.65+.35,0.);
  float through=pow(max(dot(-V,uSunDir),0.),3.)*(1.-vTone);
  vec3 sunCol=sunTint()*mix(3.4,2.5,uDay);
  vec3 amb=mix(vec3(.21,.54,.44),vec3(.68,.80,.76),uDay)*(N.y*.45+.55);
  vec3 col=albedo*(sunCol*vLit.x*(ndl+through*.9)+amb*vLit.y*vLit.y);
  float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
  col+=vec3(.02,.45,.25)*rim*.10*(1.-uDay)*vLit.y;
  col+=albedo*vGlow*mix(vec3(.4,2.4,1.4),vec3(.4,.8,.5),uDay)*.55;
  col*=1.-uDim*(1.-clamp(vGlow,0.,1.))*mix(.5,.16,uDay);
  gl_FragColor=vec4(applyFog(col,vWorld,1.),1.);
  ${OUTPUT}
}`;

const tone = (g: THREE.BufferGeometry, value: number) => {
  const flat = g.index ? g.toNonIndexed() : g;
  flat.deleteAttribute("uv");
  flat.setAttribute("aTone", new THREE.BufferAttribute(new Float32Array(flat.attributes.position.count).fill(value), 1));
  return flat;
};

/** A clump of broadleaf canopy: two squashed, knocked-about blobs. */
function canopyGeometry() {
  const rand = seeded(5);
  const blob = (r: number, x: number, y: number, z: number) => {
    const g = new THREE.IcosahedronGeometry(r, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.1, p.getY(i) * 0.85, p.getZ(i));
    return g.rotateY(rand() * 3).translate(x, y, z);
  };
  const g = mergeGeometries([tone(blob(0.55, 0, 0.42, 0), 0), tone(blob(0.38, 0.42, 0.3, 0.16), 0)]);
  // Rounded normals read as foliage instead of cut gems.
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), p.getY(i) - 0.1, p.getZ(i)).normalize().lerp(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)), 0.3).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Thốt nốt, the sugar palm of the delta: bare trunk, round fan-leaved crown. */
function palmGeometry() {
  const parts = [tone(new THREE.CylinderGeometry(0.022, 0.034, 1, 5, 1, true).translate(0, 0.5, 0), 1)];
  const rand = seeded(11);
  for (let i = 0; i < 16; i++) {
    const fan = new THREE.CircleGeometry(0.17, 5, 0, Math.PI * 1.3).translate(0, 0.13, 0);
    fan.rotateX((rand() - 0.5) * 1.2).rotateZ((rand() - 0.5) * 3.9).rotateY((i / 16) * Math.PI * 2 + rand());
    fan.translate(0, 1.02, 0);
    parts.push(tone(fan, 0));
  }
  const g = mergeGeometries(parts);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 0.9) continue;
    const v = new THREE.Vector3(p.getX(i), p.getY(i) - 0.98, p.getZ(i)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

type Plant = [x: number, y: number, z: number, scale: number, tint: number, spin: number, region: number];

function forest(terrain: TerrainData, count: number): Plant[] {
  const rand = seeded(2024);
  const out: Plant[] = [];
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const x = (rand() - 0.5) * SIZE[0];
    const z = (rand() - 0.5) * SIZE[1];
    const y = terrain.heightAt(x, z);
    if (y < toY(9) || terrain.waterAt(x, z) > 0.1) continue;
    const e = 0.05;
    const slope = Math.hypot(terrain.heightAt(x + e, z) - y, terrain.heightAt(x, z + e) - y) / e;
    if (slope > 1.25 && rand() < 0.75) continue;
    const region = terrain.regionAt(x, z);
    // The seven get the denser cover: they are what the camera visits.
    if ((region === 0 || region === 8) && rand() < 0.55) continue;
    out.push([x, y - 0.012, z, 0.034 + rand() * rand() * 0.05, rand(), rand() * 6.28, region]);
  }
  return out;
}

function palms(terrain: TerrainData, count: number): Plant[] {
  const rand = seeded(404);
  const out: Plant[] = [];
  while (out.length < count) {
    const x0 = (rand() - 0.5) * SIZE[0] * 0.86;
    const z0 = (rand() - 0.5) * SIZE[1] * 0.86;
    // Planted along field bunds, so they stand in rows.
    const dir = rand() * Math.PI;
    const n = 3 + Math.floor(rand() * 9);
    for (let i = 0; i < n && out.length < count; i++) {
      const x = x0 + Math.cos(dir) * i * 0.07 + (rand() - 0.5) * 0.03;
      const z = z0 + Math.sin(dir) * i * 0.07 + (rand() - 0.5) * 0.03;
      const y = terrain.heightAt(x, z);
      if (y > toY(14) || terrain.waterAt(x, z) > 0.1) continue;
      out.push([x, y - 0.004, z, 0.07 + rand() * 0.045, rand(), rand() * 6.28, 0]);
    }
  }
  return out;
}

function Plants({ terrain, plants, geometry, leaf, leafAlt, side = THREE.DoubleSide }: { side?: THREE.Side; terrain: TerrainData; plants: Plant[]; geometry: () => THREE.BufferGeometry; leaf: THREE.Vector3Tuple; leafAlt: THREE.Vector3Tuple }) {
  const { g, m } = useMemo(() => {
    const base = geometry();
    const g = new THREE.InstancedBufferGeometry();
    for (const [k, a] of Object.entries(base.attributes)) g.setAttribute(k, a);
    const place = new Float32Array(plants.length * 4);
    const look = new Float32Array(plants.length * 3);
    plants.forEach(([x, y, z, s, tint, spin, region], i) => {
      place.set([x, y, z, s], i * 4);
      look.set([tint, spin, region], i * 3);
    });
    g.setAttribute("aPlace", new THREE.InstancedBufferAttribute(place, 4));
    g.setAttribute("aLook", new THREE.InstancedBufferAttribute(look, 3));
    g.instanceCount = plants.length;
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, side,
      uniforms: { ...atmosphere, ...highlight, ...terrainUniforms(terrain), uLeaf: { value: new THREE.Vector3(...leaf) }, uLeafAlt: { value: new THREE.Vector3(...leafAlt) } },
    });
    return { g, m };
  }, [terrain, plants, geometry, leaf, leafAlt, side]);
  useEffect(() => () => { g.dispose(); m.dispose(); }, [g, m]);
  return <mesh geometry={g} material={m} frustumCulled={false} />;
}

const FOREST: [THREE.Vector3Tuple, THREE.Vector3Tuple] = [[0.012, 0.045, 0.022], [0.06, 0.115, 0.04]];
const PALM: [THREE.Vector3Tuple, THREE.Vector3Tuple] = [[0.02, 0.06, 0.03], [0.05, 0.09, 0.035]];

export function Vegetation({ terrain, trees, palmCount }: { terrain: TerrainData; trees: number; palmCount: number }) {
  const canopy = useMemo(() => forest(terrain, trees), [terrain, trees]);
  const palmTrees = useMemo(() => palms(terrain, palmCount), [terrain, palmCount]);
  return (
    <>
      <Plants terrain={terrain} side={THREE.FrontSide} plants={canopy} geometry={canopyGeometry} leaf={FOREST[0]} leafAlt={FOREST[1]} />
      <Plants terrain={terrain} plants={palmTrees} geometry={palmGeometry} leaf={PALM[0]} leafAlt={PALM[1]} />
    </>
  );
}
