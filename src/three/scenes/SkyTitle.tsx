"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { live, useExperience } from "@/stores/experience";
import { damp } from "../lib/math";
import { atmosphere } from "../lib/uniforms";
import { OUTPUT } from "../shaders/chunks";

const vertex = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const fragment = /* glsl */ `
uniform sampler2D tText; uniform float uOpacity; uniform float uDay;
varying vec2 vUv;
void main(){
  float a=texture2D(tText,vUv).a;
  vec3 dark=mix(vec3(.80,.98,.86),vec3(1.7,1.66,1.5),smoothstep(.15,.75,vUv.y));
  vec3 col=mix(dark,vec3(.006,.050,.036),uDay);
  gl_FragColor=vec4(col,a*uOpacity);
  ${OUTPUT}
}`;

/** Renders the page's own heading into the sky, behind the range, so the summits cut into the letters. */
export function SkyTitle({ text }: { text: string }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const [art, setArt] = useState<{ texture: THREE.CanvasTexture; ratio: number } | null>(null);

  useEffect(() => {
    let alive = true;
    let texture: THREE.CanvasTexture | undefined;
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-be-vietnam") || "sans-serif";
    const font = `600 420px ${family}, sans-serif`;
    document.fonts.load(font, text).catch(() => []).then(() => {
      if (!alive) return;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      const setup = () => {
        ctx.font = font;
        ctx.letterSpacing = "-16px";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#fff";
      };
      setup();
      const width = Math.ceil(ctx.measureText(text).width) + 60;
      canvas.width = width;
      canvas.height = 640;
      setup();
      ctx.fillText(text, 30, 520);
      texture = new THREE.CanvasTexture(canvas);
      texture.anisotropy = 8;
      texture.colorSpace = THREE.NoColorSpace;
      setArt({ texture, ratio: width / 640 });
    });
    return () => { alive = false; texture?.dispose(); };
  }, [text]);

  const material = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, uniforms: { ...atmosphere, tText: { value: null }, uOpacity: { value: 0 } } }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const [mesh, setMesh] = useState<THREE.Mesh | null>(null);

  useFrame((_, dt) => {
    if (!mesh || !art) return;
    const { mode } = useExperience.getState();
    material.uniforms.tText.value = art.texture;
    const show = mode === "hero" ? 1 - live.hero * 1.5 : 0;
    material.uniforms.uOpacity.value = damp(material.uniforms.uOpacity.value, Math.max(0, show), 3, dt);
    mesh.visible = material.uniforms.uOpacity.value > 0.004;
    if (!mesh.visible) return;
    // Sized to the opening frame, then left to stand in the world as the camera moves in.
    const aspect = camera.aspect;
    const distance = 30;
    const fov = aspect < 1 ? 58 : aspect < 1.5 ? 44 : 36;
    const viewHeight = 2 * Math.tan((fov * Math.PI) / 360) * distance;
    const width = Math.min(viewHeight * aspect * (aspect < 1 ? 0.86 : 0.74), viewHeight * 0.6 * art.ratio);
    mesh.scale.set(width, width / art.ratio, 1);
    // Held by its baseline, so that the feet of the letters stay behind the summit.
    const baseline = aspect < 1 ? 9.6 : 1.7;
    mesh.position.set(14.9, baseline + (width / art.ratio) * 0.3125 + live.hero * 1.5, aspect < 1 ? -4.2 : -3.4);
    mesh.rotation.set(0, -1.272, 0);
  });
  return art ? <mesh ref={setMesh} material={material} renderOrder={-5}><planeGeometry /></mesh> : null;
}
