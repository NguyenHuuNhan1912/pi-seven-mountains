"use client";

import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { mountainSlugs, type MountainSlug } from "@/data/mountains";
import { live, useExperience } from "@/stores/experience";
import { bridge } from "../lib/bridge";
import { damp } from "../lib/math";
import type { TerrainData } from "../lib/terrain-data";
import { summits } from "../config";
import { makePose, modePose } from "./poses";

/**
 * Single owner of the camera. Every section describes a pose; changing section or mountain
 * flies between poses along an arc. On the map, once the flight lands, OrbitControls take over.
 */
export function CameraDirector({ terrain }: { terrain: TerrainData }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const pose = useMemo(() => ({ want: makePose(), from: makePose(), now: makePose() }), []);
  const flight = useRef({ t: 1, arc: 0 });
  const controls = useRef<OrbitControls | null>(null);
  const free = useRef(false);
  const started = useRef(false);
  const look = useRef({ x: 0, y: 0 });

  const mode = useExperience((s) => s.mode);
  const focus = useExperience((s) => s.focus);

  const [resets, setResets] = useState(0);
  useEffect(() => {
    bridge.reset = () => setResets((n) => n + 1);
    return () => { bridge.reset = null; };
  }, []);

  useEffect(() => {
    if (!started.current) return;
    free.current = false;
    if (controls.current) controls.current.enabled = false;
    pose.from.position.copy(pose.now.position);
    pose.from.target.copy(pose.now.target);
    pose.from.fov = pose.now.fov;
    modePose(pose.want, mode, focus, 0, size.width / size.height);
    const span = pose.from.position.distanceTo(pose.want.position);
    const f = flight.current;
    f.arc = Math.min(3.2, span * 0.13);
    f.t = 0;
    const tween = gsap.to(f, { t: 1, duration: live.reducedMotion ? 0.01 : gsap.utils.clamp(1.5, 3.4, 1.2 + span * 0.1), ease: "power2.inOut" });
    return () => { tween.kill(); };
    // Resizing must not restart a flight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, focus, pose, resets]);

  /* Map controls live on the map surface, so the rest of the page keeps its own gestures. */
  useEffect(() => {
    if (mode !== "map" || !bridge.surface) return;
    const surface = bridge.surface;
    const c = new OrbitControls(camera, surface);
    c.enabled = false;
    c.enableDamping = true;
    c.dampingFactor = 0.06;
    c.minDistance = 2.4;
    c.maxDistance = 42;
    c.maxPolarAngle = 1.38;
    c.minPolarAngle = 0.12;
    c.enableZoom = false;
    c.zoomSpeed = 0.8;
    c.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
    surface.style.touchAction = "pan-y";
    // Plain wheel scrolls the page. Ctrl or a trackpad pinch zooms the map.
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      dolly(e.deltaY > 0 ? 1.12 : 1 / 1.12);
    };
    const touches = (e: TouchEvent) => { c.enableZoom = e.touches.length > 1; };
    const dolly = (k: number) => {
      const d = camera.position.clone().sub(c.target);
      const target = THREE.MathUtils.clamp(d.length() * k, c.minDistance, c.maxDistance);
      d.setLength(target);
      gsap.to(camera.position, { x: c.target.x + d.x, y: c.target.y + d.y, z: c.target.z + d.z, duration: 0.35, ease: "power2.out", overwrite: true });
    };
    surface.addEventListener("wheel", wheel, { passive: false });
    surface.addEventListener("touchstart", touches, { passive: true });
    bridge.zoom = dolly;
    controls.current = c;
    return () => {
      surface.removeEventListener("wheel", wheel);
      surface.removeEventListener("touchstart", touches);
      bridge.zoom = null;
      controls.current = null;
      c.dispose();
      surface.style.touchAction = "";
    };
  }, [mode, camera]);

  /* What is under the pointer: march the ray over the height field. */
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const p = new THREE.Vector3();
    bridge.pick = (x, y) => {
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      const { origin, direction } = ray.ray;
      for (let t = 0.3; t < 60; t += 0.05 + t * 0.004) {
        p.copy(origin).addScaledVector(direction, t);
        if (p.y < 0) return null;
        if (p.y < 1.7 && p.y < terrain.heightAt(p.x, p.z)) return terrain.mountainAt(p.x, p.z);
      }
      return null;
    };
    return () => { bridge.pick = null; };
  }, [camera, terrain]);

  useFrame(({ clock }, dt) => {
    const time = clock.elapsedTime;
    const { mode: m, focus: slug } = useExperience.getState();
    const f = flight.current;
    const c = controls.current;

    if (free.current && c) {
      c.update();
      pose.now.position.copy(camera.position);
      pose.now.target.copy(c.target);
      pose.now.fov = camera.fov;
    } else {
      modePose(pose.want, m, slug, time, size.width / size.height);
      if (!started.current) {
        started.current = true;
        f.t = 1;
        pose.now.position.copy(pose.want.position);
        pose.now.target.copy(pose.want.target);
      }
      if (f.t < 1) {
        pose.now.position.lerpVectors(pose.from.position, pose.want.position, f.t);
        pose.now.position.y += Math.sin(f.t * Math.PI) * f.arc;
        pose.now.target.lerpVectors(pose.from.target, pose.want.target, f.t);
        pose.now.fov = THREE.MathUtils.lerp(pose.from.fov, pose.want.fov, f.t);
      } else {
        pose.now.position.x = damp(pose.now.position.x, pose.want.position.x, 5, dt);
        pose.now.position.y = damp(pose.now.position.y, pose.want.position.y, 5, dt);
        pose.now.position.z = damp(pose.now.position.z, pose.want.position.z, 5, dt);
        pose.now.target.lerp(pose.want.target, 1 - Math.exp(-5 * Math.min(dt, 0.1)));
        pose.now.fov = damp(pose.now.fov, pose.want.fov, 5, dt);
      }
      // Never below the ground.
      const floor = terrain.heightAt(pose.now.position.x, pose.now.position.z) + 0.28;
      if (pose.now.position.y < floor) pose.now.position.y = floor;

      camera.position.copy(pose.now.position);
      camera.lookAt(pose.now.target);
      // The view leans slightly towards the pointer.
      const lean = live.reducedMotion || m === "map" ? 0 : 1;
      look.current.x = damp(look.current.x, live.pointer.x * 0.016 * lean, 2.5, dt);
      look.current.y = damp(look.current.y, live.pointer.y * 0.01 * lean, 2.5, dt);
      camera.rotateY(-look.current.x);
      camera.rotateX(look.current.y);

      if (m === "map" && f.t >= 1 && c && !free.current) {
        c.target.copy(pose.now.target);
        camera.position.copy(pose.now.position);
        c.enabled = true;
        c.update();
        free.current = true;
      }
    }
    if (Math.abs(camera.fov - pose.now.fov) > 0.001 || camera.aspect !== size.width / size.height) {
      camera.fov = pose.now.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    pin(camera, size);
  });

  return null;
}

const v = new THREE.Vector3();
const placed: { x: number; y: number; w: number }[] = [];
const LABEL_H = 40;
/** Moves the DOM labels to their summits. Direct style writes: no React render per frame. */
function pin(camera: THREE.PerspectiveCamera, size: { width: number; height: number }) {
  placed.length = 0;
  // Nearest first: it keeps its spot, and labels behind it step up out of the way.
  const near = (s: MountainSlug) => Math.hypot(summits[s][0] - camera.position.x, summits[s][2] - camera.position.z);
  for (const slug of [...mountainSlugs].sort((a, b) => near(a) - near(b))) {
    const el = bridge.markers.get(slug);
    if (!el) continue;
    const [x, y, z] = summits[slug];
    v.set(x, y + 0.34, z);
    const d = v.distanceTo(camera.position);
    v.project(camera);
    const seen = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    const sx = ((v.x + 1) / 2) * size.width;
    let sy = ((1 - v.y) / 2) * size.height;
    if (seen) {
      const w = slug.length * 4 + 44;
      for (let pass = 0; pass < 3; pass++) for (const o of placed) if (Math.abs(o.x - sx) < (o.w + w) / 2 && Math.abs(o.y - sy) < LABEL_H) sy = o.y - LABEL_H;
      placed.push({ x: sx, y: sy, w });
    }
    el.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
    el.style.visibility = seen ? "visible" : "hidden";
    el.style.zIndex = String(1000 - Math.round(d * 10));
  }
  if (bridge.compass) {
    camera.getWorldDirection(v);
    bridge.compass.style.transform = `rotate(${(-Math.atan2(v.x, -v.z) * 180) / Math.PI}deg)`;
  }
}
