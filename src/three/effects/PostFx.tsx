"use client";

import { Bloom, DepthOfField, EffectComposer, GodRays, HueSaturation, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, KernelSize, ToneMappingMode } from "postprocessing";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useExperience } from "@/stores/experience";
import { summits, type QualityProfile } from "../config";
import { atmosphere } from "../lib/uniforms";

/** Light source for the shafts: a disc with no edge, so the sun never reads as a sticker. */
function softDisc() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.55)");
  g.addColorStop(0.5, "rgba(255,255,255,.1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function PostFx({ profile }: { profile: QualityProfile }) {
  const theme = useExperience((s) => s.theme);
  const focus = useExperience((s) => s.focus);
  const mode = useExperience((s) => s.mode);
  const halo = useMemo(() => softDisc(), []);
  useEffect(() => () => halo.dispose(), [halo]);
  const [sun, setSun] = useState<THREE.Mesh | null>(null);
  const dark = theme === "dark";
  const close = profile.depthOfField && focus !== null && (mode === "mountains" || mode === "detail");
  // The sky has no parallax, so the light source travels with the camera and stays on the disc.
  useFrame(({ camera }) => {
    if (!sun) return;
    sun.position.copy(atmosphere.uSunDir.value).multiplyScalar(120).add(camera.position);
    sun.lookAt(camera.position);
  });

  return (
    <>
      {profile.godRays && (
        <mesh ref={setSun} frustumCulled={false}>
          <planeGeometry args={[14, 14]} />
          <meshBasicMaterial blending={THREE.AdditiveBlending} map={halo} color={dark ? "#ff9a2e" : "#fff1cf"} transparent depthWrite={false} toneMapped={false} fog={false} />
        </mesh>
      )}
      <EffectComposer autoClear={false} multisampling={profile.multisampling} enableNormalPass={false}>
        {profile.godRays && sun ? (
          <GodRays sun={sun} samples={36} resolutionScale={0.35} density={0.94} decay={0.93} weight={dark ? 0.17 : 0.1} exposure={dark ? 0.2 : 0.1} clampMax={1} kernelSize={KernelSize.SMALL} blur blendFunction={BlendFunction.SCREEN} />
        ) : <></>}
        {close && focus ? <DepthOfField target={summits[focus] as unknown as [number, number, number]} focalLength={0.09} bokehScale={1.5} height={540} /> : <></>}
        <Bloom mipmapBlur intensity={dark ? 0.6 : 0.18} luminanceThreshold={dark ? 0.75 : 1.05} luminanceSmoothing={0.35} radius={0.72} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <HueSaturation saturation={dark ? 0.24 : 0.16} />
        <Vignette eskil={false} offset={0.22} darkness={dark ? 0.3 : 0.08} />
        <Noise premultiply opacity={dark ? 0.07 : 0.03} blendFunction={BlendFunction.SOFT_LIGHT} />
      </EffectComposer>
    </>
  );
}
