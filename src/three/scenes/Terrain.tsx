"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { SIZE, type QualityProfile } from "../config";
import type { TerrainData } from "../lib/terrain-data";
import { createTerrainMaterial } from "../materials/terrain-material";

/** The delta floor runs to the horizon; the relief mesh sits on top of it. */
export function Terrain({ terrain, profile }: { terrain: TerrainData; profile: QualityProfile }) {
  const [sx, sz] = profile.segments;
  const relief = useMemo(() => {
    const g = new THREE.PlaneGeometry(SIZE[0], SIZE[1], sx, sz).rotateX(-Math.PI / 2);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);
    return g;
  }, [sx, sz]);
  const floor = useMemo(() => new THREE.RingGeometry(0.01, 150, 64, 6).rotateX(-Math.PI / 2), []);
  const reliefMaterial = useMemo(() => createTerrainMaterial(terrain, true), [terrain]);
  const floorMaterial = useMemo(() => createTerrainMaterial(terrain, false), [terrain]);

  useEffect(() => () => relief.dispose(), [relief]);
  useEffect(() => () => { floor.dispose(); reliefMaterial.dispose(); floorMaterial.dispose(); }, [floor, reliefMaterial, floorMaterial]);

  return (
    <>
      <mesh geometry={floor} material={floorMaterial} position-y={-0.012} />
      <mesh geometry={relief} material={reliefMaterial} />
    </>
  );
}
