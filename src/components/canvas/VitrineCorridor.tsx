"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { frostMaterial, glassMaterial, shaftMaterial, terrainMaterial } from "./materials";
import { openVitrine } from "@/components/dom/Corridor";
import { tick } from "@/lib/audio";
import { CLOSING_Z, MOTION, VITRINES } from "@/lib/rail";
import { useSceneStore } from "@/store/useSceneStore";

const FLOOR = -1.62;
const CASE = { w: 2.05, h: 2.3, d: 2.05, y: -0.02 };
const dummy = new THREE.Object3D();

function place(mesh: THREE.InstancedMesh, items: { p: [number, number, number]; s: [number, number, number]; ry?: number }[]) {
  items.forEach(({ p, s, ry = 0 }, i) => {
    dummy.position.set(...p);
    dummy.scale.set(...s);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

/** Aluminium blades and frosted panes: the rhythm that makes forward motion legible. */
function Colonnade() {
  const blades = useRef<THREE.InstancedMesh>(null!);
  const panes = useRef<THREE.InstancedMesh>(null!);
  const beams = useRef<THREE.InstancedMesh>(null!);
  const frost = useMemo(() => frostMaterial(0.13), []);
  const bays = useMemo(() => Array.from({ length: 19 }, (_, i) => -7.7 - i * 1.75), []);

  useLayoutEffect(() => {
    place(blades.current, bays.flatMap((z) => [-1, 1].map((s) => ({ p: [s * 4.1, 1.35, z] as [number, number, number], s: [0.1, 5.95, 0.62] as [number, number, number] }))));
    place(panes.current, bays.flatMap((z) => [-1, 1].map((s) => ({ p: [s * 4.1, 0.62, z - 0.875] as [number, number, number], s: [0.03, 4.4, 1.06] as [number, number, number] }))));
    place(beams.current, bays.map((z) => ({ p: [0, 4.38, z], s: [8.3, 0.12, 0.3] })));
  }, [bays]);

  return (
    <>
      <instancedMesh ref={blades} args={[undefined, undefined, bays.length * 2]} castShadow receiveShadow>
        <boxGeometry />
        <meshStandardMaterial color="#C3CBD7" roughness={0.42} metalness={0.55} envMapIntensity={1.1} />
      </instancedMesh>
      <instancedMesh ref={beams} args={[undefined, undefined, bays.length]} castShadow>
        <boxGeometry />
        <meshStandardMaterial color="#D6DDE7" roughness={0.6} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={panes} args={[undefined, undefined, bays.length * 2]} material={frost} renderOrder={1}>
        <boxGeometry />
      </instancedMesh>
    </>
  );
}

/** Daylight falling between the beams: four soft shafts, one draw. */
function Shafts() {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const material = useMemo(shaftMaterial, []);
  useLayoutEffect(() => {
    [-11, -19, -27, -35].forEach((z, i) => {
      dummy.position.set(0.6, 1.3, z);
      dummy.rotation.set(0, 0.5 + (i % 2) * 0.12, -0.72);
      dummy.scale.set(2.5, 9.5, 1);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 4]} material={material} frustumCulled={false} renderOrder={6}>
      <planeGeometry />
    </instancedMesh>
  );
}

function Cases() {
  const plinths = useRef<THREE.InstancedMesh>(null!);
  const glass = useRef<THREE.InstancedMesh>(null!);
  const frame = useRef<THREE.InstancedMesh>(null!);
  const frost = useMemo(() => frostMaterial(0.03), []);
  const plinth = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 3, 0.018), []);

  useLayoutEffect(() => {
    const { w, h, d, y } = CASE;
    const top = y - h / 2;
    place(plinths.current, VITRINES.map((v) => ({ p: [v.x, (FLOOR + top) / 2, v.z], s: [w + 0.16, top - FLOOR, d + 0.16] })));
    place(glass.current, VITRINES.map((v) => ({ p: [v.x, y + 0.01, v.z], s: [w, h - 0.02, d] })));
    const t = 0.009;
    place(
      frame.current,
      VITRINES.flatMap((v) => {
        const bars: { p: [number, number, number]; s: [number, number, number] }[] = [];
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) bars.push({ p: [v.x + (sx * w) / 2, y, v.z + (sz * d) / 2], s: [t, h, t] });
          bars.push({ p: [v.x + (sx * w) / 2, y + h / 2, v.z], s: [t, t, d + t] });
        }
        for (const sz of [-1, 1]) bars.push({ p: [v.x, y + h / 2, v.z + (sz * d) / 2], s: [w + t, t, t] });
        return bars;
      }),
    );
  }, []);

  return (
    <>
      <instancedMesh ref={plinths} args={[plinth, undefined, 3]} castShadow receiveShadow>
        <meshStandardMaterial color="#8E99AA" roughness={0.36} metalness={0.78} envMapIntensity={1.15} />
      </instancedMesh>
      <instancedMesh ref={frame} args={[undefined, undefined, 24]} castShadow>
        <boxGeometry />
        <meshStandardMaterial color="#9AA5B6" roughness={0.22} metalness={0.9} />
      </instancedMesh>
      <instancedMesh ref={glass} args={[undefined, undefined, 3]}
        material={frost}
        renderOrder={4}
        onPointerMove={(e) => {
          const s = useSceneStore.getState();
          if (e.instanceId === undefined || e.instanceId !== s.vitrine || s.exhibit >= 0 || s.hoveredVitrine === e.instanceId) return;
          tick(1 + e.instanceId * 0.06);
          s.set({ hoveredVitrine: e.instanceId });
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
          useSceneStore.getState().set({ hoveredVitrine: -1 });
        }}
        onClick={(e) => {
          const s = useSceneStore.getState();
          const onControl = (e.nativeEvent.target as Element).closest("button, a, dialog, .vitrine-card");
          if (!onControl && e.instanceId !== undefined && e.instanceId === s.vitrine && !s.drawer && s.exhibit < 0) openVitrine(e.instanceId);
        }}
      >
        <boxGeometry />
      </instancedMesh>
    </>
  );
}

/** How awake an artifact is: resting camera or a hover brings it up. */
function useEnergy(index: number) {
  const e = useRef(0);
  return (dt: number) => {
    const s = useSceneStore.getState();
    const want = s.exhibit === index ? 1 : s.exhibit >= 0 ? 0 : s.hoveredVitrine === index ? 1 : s.vitrine === index ? 0.35 : 0;
    e.current += (want - e.current) * (1 - Math.exp(-dt * 4));
    return e.current;
  };
}

/** Fast scrolling leans the exhibits into the move, as if they had weight. */
const bank = () => MOTION * THREE.MathUtils.clamp(useSceneStore.getState().rail.v * 0.0011, -0.04, 0.04);

const near = (index: number) => {
  const { t, cameraZ } = useSceneStore.getState().rail;
  const z = t > 7.05 ? cameraZ - CLOSING_Z - 14 : cameraZ;
  return z < VITRINES[index].z + 24 && z > VITRINES[index].z - 2;
};

/** 01. A voice note, as glass: rings along an axis, each the loudness of one moment. */
function VoiceRings() {
  const COUNT = 30;
  const group = useRef<THREE.Group>(null!);
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const energy = useEnergy(0);
  const phase = useRef(0);
  const material = useMemo(() => glassMaterial({ body: 0.66, ior: 1.46 }), []);
  const envelope = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => {
        const u = i / (COUNT - 1);
        const words = 0.55 + 0.45 * Math.sin(u * 19 + 0.6) * Math.sin(u * 7.3 + 1.1);
        return Math.pow(Math.sin(Math.PI * u), 0.62) * Math.max(0.16, words);
      }),
    [],
  );

  useFrame((_, dt) => {
    group.current.visible = near(0);
    if (!group.current.visible) return;
    const e = energy(dt) * MOTION;
    phase.current += dt * MOTION * (0.9 + e * 2.4);
    group.current.rotation.z = 0.05 + bank();
    group.current.rotation.y += dt * MOTION * (0.12 + e * 0.34);
    for (let i = 0; i < COUNT; i++) {
      const u = i / (COUNT - 1);
      const pulse = 1 + 0.17 * (0.6 + e) * Math.sin(phase.current * 1.9 - u * 11);
      const r = 0.1 + envelope[i] * 0.66 * pulse;
      dummy.position.set((u - 0.5) * 1.62, 0, 0);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.set(r, r, 0.62);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group} position={[VITRINES[0].x, CASE.y, VITRINES[0].z]} rotation={[0.16, 0.5, 0.05, "ZXY"]}>
      <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} material={material} frustumCulled={false} renderOrder={2}>
        <torusGeometry args={[1, 0.042, 14, 72]} />
      </instancedMesh>
    </group>
  );
}

/** 02. Stock on hand: 4 x 4 x 2 tiles. Every few seconds one runs short, lifts and lights. */
function StockMatrix() {
  const COUNT = 32;
  const group = useRef<THREE.Group>(null!);
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const energy = useEnergy(1);
  const lift = useRef(new Float32Array(COUNT));
  const clock = useRef(1.8);
  const geometry = useMemo(() => {
    const g = new RoundedBoxGeometry(0.36, 0.13, 0.36, 3, 0.03);
    const tint = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const c = new THREE.Color().lerpColors(new THREE.Color("#8FA0B8"), new THREE.Color("#E9EEF5"), ((i * 37) % 11) / 10);
      tint.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 3));
    g.setAttribute("aGlow", new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1));
    return g;
  }, []);
  const material = useMemo(() => glassMaterial({ instancedLook: true, body: 0.8, ior: 1.38 }), []);

  useFrame((_, dt) => {
    group.current.visible = near(1);
    if (!group.current.visible) return;
    const e = energy(dt) * MOTION;
    clock.current += dt * MOTION * (1 + e * 0.5);
    group.current.rotation.z = 0 + bank();
    group.current.rotation.y += dt * MOTION * (0.09 + e * 0.3);
    const order = [21, 26, 18, 29, 23, 16];
    const beat = clock.current / 3.6;
    const active = order[Math.floor(beat) % order.length];
    const into = beat % 1;
    const glow = geometry.getAttribute("aGlow") as THREE.InstancedBufferAttribute;
    for (let i = 0; i < COUNT; i++) {
      const on = i === active && into > 0.12 && into < 0.82 ? 1 : 0;
      lift.current[i] += (on - lift.current[i]) * (1 - Math.exp(-dt * 5));
      const layer = Math.floor(i / 16);
      const x = (i % 4) - 1.5;
      const z = (Math.floor(i / 4) % 4) - 1.5;
      dummy.position.set(x * 0.415, (layer - 0.5) * 0.42 + lift.current[i] * 0.3, z * 0.415);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
      glow.setX(i, lift.current[i] * (0.82 + 0.18 * Math.sin(clock.current * 5)));
    }
    glow.needsUpdate = true;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={group} position={[VITRINES[1].x, CASE.y - 0.06, VITRINES[1].z]} rotation={[0.2, 0.6, 0, "ZXY"]}>
      <instancedMesh ref={mesh} args={[geometry, material, COUNT]} frustumCulled={false} renderOrder={2} />
    </group>
  );
}

/** 03. The market as terrain: three sheets of contour-lined glass, always moving. */
function MarketTerrain() {
  const group = useRef<THREE.Group>(null!);
  const energy = useEnergy(2);
  const time = useRef(0);
  const sheets = useMemo(
    () =>
      [0, 1, 2].map((layer) => {
        const m = terrainMaterial();
        m.uniforms.uLayer.value = layer;
        return m;
      }),
    [],
  );
  const plane = useMemo(() => new THREE.PlaneGeometry(1.86, 1.86, 96, 96), []);

  useFrame((_, dt) => {
    group.current.visible = near(2);
    if (!group.current.visible) return;
    const e = energy(dt) * MOTION;
    time.current += dt * MOTION * (1 + e * 3.4);
    group.current.rotation.z = 0 + bank();
    group.current.rotation.y += dt * MOTION * (0.07 + e * 0.26);
    for (const m of sheets) {
      m.uniforms.uTime.value = time.current;
      m.uniforms.uEnergy.value = e;
    }
  });

  return (
    <group ref={group} position={[VITRINES[2].x, CASE.y - 0.1, VITRINES[2].z]} rotation={[0.24, 0.4, 0, "ZXY"]}>
      {sheets.map((m, i) => (
        <mesh key={i} geometry={plane} material={m} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3 - i * 0.34, 0]} renderOrder={3 - i} />
      ))}
    </group>
  );
}

export function VitrineCorridor() {
  const root = useRef<THREE.Group>(null!);
  useFrame(() => {
    const { t } = useSceneStore.getState().rail;
    // The same hall stands behind the prism again at the end.
    const end = t > 7.05;
    root.current.visible = t < 4.35 || end;
    root.current.position.z = end ? CLOSING_Z : 0;
  });
  return (
    <group ref={root}>
      <Colonnade />
      <Cases />
      <Shafts />
      <VoiceRings />
      <StockMatrix />
      <MarketTerrain />
    </group>
  );
}
