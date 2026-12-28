"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mountainSlugs, route } from "@/data/mountains";
import { live, useExperience } from "@/stores/experience";
import { summits } from "../config";
import { damp } from "../lib/math";
import { atmosphere } from "../lib/uniforms";
import { OUTPUT } from "../shaders/chunks";

const LEGS = route.order.length - 1;
const LIFT = 0.16;

/* Constant width on screen: the tube is re-inflated from its centre line by distance. */
const vertex = /* glsl */ `
attribute vec3 aCentre;
varying float vT; varying float vFacing;
void main(){
  vT=uv.x;
  vec3 c=(modelMatrix*vec4(aCentre,1.)).xyz;
  float d=distance(c,cameraPosition);
  vec3 w=c+normal*clamp(d*.0021,.0025,.05);
  vFacing=abs(dot(normalize(cameraPosition-w),normal));
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const fragment = /* glsl */ `
uniform float uTime; uniform float uDay; uniform float uDrawn; uniform float uVisible; uniform vec2 uLeg;
varying float vT; varying float vFacing;
void main(){
  float drawn=1.-smoothstep(uDrawn-.002,uDrawn+.002,vT);
  float head=exp(-pow((vT-uDrawn)*70.,2.))*step(.001,uDrawn)*step(uDrawn,.999);
  float inLeg=smoothstep(uLeg.x-.004,uLeg.x,vT)*(1.-smoothstep(uLeg.y,uLeg.y+.004,vT));
  float pulse=pow(max(.5+.5*sin((vT*26.-uTime*.55)*6.2831),0.),14.);
  float a=(drawn*(.42+pulse*.4)+.10+inLeg*.75+head*1.6)*uVisible;
  vec3 dark=vec3(.10,1.25,.62)*(1.+inLeg*.9+head*2.+pulse*.5);
  vec3 col=mix(dark,vec3(.0,.24,.14),uDay);
  gl_FragColor=vec4(col,clamp(a*mix(1.,1.4,uDay),0.,1.)*(.35+.65*vFacing));
  ${OUTPUT}
}`;

/** Light drawn from summit to summit. It follows the crow, not the roads. */
export function RouteLight() {
  const { geometry, material } = useMemo(() => {
    const curve = new THREE.CurvePath<THREE.Vector3>();
    const tops = route.order.map((s) => new THREE.Vector3(...summits[s]).add(new THREE.Vector3(0, LIFT, 0)));
    for (let i = 0; i < LEGS; i++) {
      const a = tops[i];
      const b = tops[i + 1];
      const mid = a.clone().lerp(b, 0.5);
      mid.y = Math.max(a.y, b.y) + a.distanceTo(b) * 0.09;
      curve.add(new THREE.QuadraticBezierCurve3(a, mid, b));
    }
    // Sample leg by leg so that vT is even across legs whatever their length.
    const per = 90;
    const pts = Array.from({ length: LEGS * per + 1 }, (_, i) => {
      const leg = Math.min(LEGS - 1, Math.floor(i / per));
      return curve.curves[leg].getPoint(i / per - leg);
    });
    const sides = 6;
    const pos: number[] = [];
    const nor: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    pts.forEach((p, i) => {
      const t = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      const s = new THREE.Vector3().crossVectors(t, up).normalize();
      const u = new THREE.Vector3().crossVectors(s, t);
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        const n = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a));
        pos.push(p.x, p.y, p.z);
        nor.push(n.x, n.y, n.z);
        uvs.push(i / (pts.length - 1), k / sides);
        if (i < pts.length - 1 && k < sides) {
          const q = i * (sides + 1) + k;
          idx.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1);
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aCentre", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { ...atmosphere, uDrawn: { value: 0 }, uVisible: { value: 0 }, uLeg: { value: new THREE.Vector2(-1, -1) } },
    });
    return { geometry: g, material: m };
  }, []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

  useFrame((_, dt) => {
    const { mode, focus, touring, stop } = useExperience.getState();
    const u = material.uniforms;
    const visible = mode === "map" ? 1 : mode === "journey" ? 0.9 : mode === "final" ? 0.55 : 0;
    const drawn = mode === "journey" ? live.journey : touring ? stop / LEGS : mode === "map" || mode === "final" ? 1 : 0;
    u.uVisible.value = damp(u.uVisible.value, visible, 2.5, dt);
    u.uDrawn.value = damp(u.uDrawn.value, drawn, mode === "journey" ? 8 : 1.6, dt);
    // Highlight the path that leads to the chosen mountain.
    const i = focus && mode === "map" ? route.order.indexOf(focus) : -1;
    if (i > 0) u.uLeg.value.set((i - 1) / LEGS, i / LEGS);
    else u.uLeg.value.set(-1, -1);
  });
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={15} />;
}

const beamVertex = /* glsl */ `
varying float vY; varying float vI;
void main(){ vY=uv.y; vI=instanceColor.r;
  vec4 c=modelMatrix*instanceMatrix*vec4(0.,position.y,0.,1.);
  vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  float d=distance(c.xyz,cameraPosition);
  c.xyz+=right*position.x*clamp(d*.006,.006,.12);
  gl_Position=projectionMatrix*viewMatrix*c; }`;
const beamFragment = /* glsl */ `
uniform float uDay; uniform float uVisible;
varying float vY; varying float vI;
void main(){ float a=pow(clamp(1.-vY,0.,1.),1.8)*uVisible*(.25+vI*.75);
  gl_FragColor=vec4(mix(vec3(.12,1.5,.8),vec3(.0,.30,.18),uDay),a*.8); ${OUTPUT} }`;

/** A thread of light stands on every summit. */
export function SummitBeams() {
  const mesh = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 0.85).translate(0, 0.425, 0);
    const m = new THREE.ShaderMaterial({
      vertexShader: beamVertex.replace("varying", "attribute vec3 instanceColor;\nvarying"), fragmentShader: beamFragment, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { ...atmosphere, uVisible: { value: 0 } },
    });
    const inst = new THREE.InstancedMesh(g, m, 7);
    mountainSlugs.forEach((s, i) => inst.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...summits[s])));
    g.setAttribute("instanceColor", new THREE.InstancedBufferAttribute(new Float32Array(21), 3));
    inst.frustumCulled = false;
    inst.renderOrder = 16;
    return inst;
  }, []);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); }, [mesh]);
  useFrame((_, dt) => {
    const { mode, focus, hover } = useExperience.getState();
    const m = mesh.material as THREE.ShaderMaterial;
    m.uniforms.uVisible.value = damp(m.uniforms.uVisible.value, mode === "map" || mode === "mountains" ? 1 : 0, 3, dt);
    const a = mesh.geometry.attributes.instanceColor as THREE.InstancedBufferAttribute;
    mountainSlugs.forEach((s, i) => a.setX(i, damp(a.getX(i), s === focus || s === hover ? 1 : 0, 6, dt)));
    a.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}
