"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useCallback, useEffect, useState } from "react";
import * as THREE from "three";
import { mountainSlugs, route } from "@/data/mountains";
import { live, useExperience, type Quality } from "@/stores/experience";
import { CameraDirector } from "../cameras/CameraDirector";
import { PROFILES } from "../config";
import { Clouds } from "../effects/Clouds";
import { Fireflies } from "../effects/Fireflies";
import { Mist } from "../effects/Mist";
import { PostFx } from "../effects/PostFx";
import { Sky } from "../effects/Sky";
import { damp } from "../lib/math";
import { loadTerrain, type TerrainData } from "../lib/terrain-data";
import { atmosphere, highlight, setDay } from "../lib/uniforms";
import { RouteLight, SummitBeams } from "./RouteLight";
import { SkyTitle } from "./SkyTitle";
import { Terrain } from "./Terrain";
import { Vegetation } from "./Vegetation";

/** Per-frame values that several materials share. */
function Conductor() {
  const theme = useExperience((s) => s.theme);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const p = { v: atmosphere.uDay.value };
    const tween = gsap.to(p, { v: theme === "light" ? 1 : 0, duration: live.reducedMotion ? 0 : 1.8, ease: "power2.inOut", onUpdate: () => { setDay(p.v); invalidate(); } });
    return () => { tween.kill(); };
  }, [theme, invalidate]);

  useFrame((_, dt) => {
    if (!live.reducedMotion) atmosphere.uTime.value += Math.min(dt, 0.05);
    const { mode, focus, hover, stop } = useExperience.getState();
    const lit = mode === "journey" ? route.order[stop] : mode === "hero" || mode === "final" ? null : focus;
    const glow = highlight.uGlow.value;
    mountainSlugs.forEach((slug, i) => {
      const want = slug === lit ? (mode === "detail" ? 0.7 : 0.62) : slug === hover ? 1.05 : 0;
      glow[i + 1] = damp(glow[i + 1], want, 4, dt);
    });
    highlight.uDim.value = damp(highlight.uDim.value, lit ? 1 : hover ? 0.45 : 0, 3, dt);
    highlight.uContour.value = damp(highlight.uContour.value, mode === "map" ? 0.62 : mode === "mountains" ? 0.42 : 0.16, 2, dt);
  }, -1);
  return null;
}

function World({ quality, onCompiled }: { quality: Quality; onCompiled: () => void }) {
  const [terrain, setTerrain] = useState<TerrainData | null>(null);
  const profile = PROFILES[quality];
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    let alive = true;
    loadTerrain().then((t) => alive && setTerrain(t), () => alive && useExperience.getState().set({ status: "unsupported" }));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!terrain) return;
    let frame = 0;
    let alive = true;
    // The render loop is held back until the driver has compiled every program on its own threads.
    // Post-processing renders into a target, which needs different program variants than the screen.
    const target = useExperience.getState().quality === "low" ? null : new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    gl.setRenderTarget(target);
    const compiled = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    compiled.catch(() => undefined).then(() => {
      target?.dispose();
      if (!alive) return;
      onCompiled();
      let n = 0;
      const tick = () => { if (++n > 3) useExperience.getState().set({ status: "ready" }); else frame = requestAnimationFrame(tick); };
      frame = requestAnimationFrame(tick);
    });
    return () => { alive = false; cancelAnimationFrame(frame); };
  }, [terrain, gl, scene, camera, onCompiled]);

  if (!terrain) return null;
  return (
    <>
      <CameraDirector terrain={terrain} />
      <Conductor />
      <Sky />
      <SkyTitle text="Thất Sơn" />
      <Terrain terrain={terrain} profile={profile} />
      <Vegetation terrain={terrain} trees={profile.trees} palmCount={profile.palms} />
      <Mist terrain={terrain} layers={profile.mist} />
      <Clouds terrain={terrain} count={profile.clouds} />
      <RouteLight />
      <SummitBeams />
      <Fireflies terrain={terrain} count={profile.fireflies} />
      {profile.composer && <PostFx profile={profile} />}
    </>
  );
}

export default function Stage() {
  const quality = useExperience((s) => s.quality);
  const onStage = useExperience((s) => s.onStage);
  const profile = PROFILES[quality];
  const [scale, setScale] = useState(1);
  const [compiled, setCompiled] = useState(false);
  const onCompiled = useCallback(() => setCompiled(true), []);
  const dpr = Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, profile.dpr) * scale;

  return (
    <Canvas
      dpr={dpr}
      frameloop={onStage && compiled ? "always" : "never"}
      camera={{ fov: 38, near: 0.08, far: 400, position: [-19, 1.6, 5.4] }}
      gl={{ antialias: !profile.composer, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.domElement.addEventListener("webglcontextlost", () => useExperience.getState().set({ status: "unsupported" }), { once: true });
      }}
      aria-hidden="true"
    >
      {/* Drop resolution first, then the whole quality tier, when frames run late. */}
      <PerformanceMonitor
        flipflops={2}
        bounds={() => [42, 90]}
        onDecline={() => {
          if (scale > 0.75) return setScale((s) => Math.max(0.7, s - 0.15));
          const { quality: q, set } = useExperience.getState();
          if (q !== "low") { set({ quality: q === "high" ? "medium" : "low" }); setScale(1); }
        }}
      >
        <World quality={quality} onCompiled={onCompiled} />
      </PerformanceMonitor>
    </Canvas>
  );
}
