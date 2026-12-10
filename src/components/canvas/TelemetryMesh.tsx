"use client";

import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { glassMaterial, MIST, SIGNAL } from "./materials";
import { barHeight, MAKERS, MONTHS } from "@/lib/market";
import { MARKET_Z, smooth } from "@/lib/rail";
import { useSceneStore } from "@/store/useSceneStore";

const COLS = 12;
const ROWS = MAKERS.length;
const COUNT = COLS * ROWS;
const PITCH = 0.98;
const FLOOR = -1.62;
const dummy = new THREE.Object3D();
const PAST = new THREE.Color("#D5DEE9");
const NOW = new THREE.Color("#8C9DB5");
const QUIET = new THREE.Color("#E4EAF1");
const tint = new THREE.Color();

/** Month and maker names, lettered on the floor around the slab. One texture, one draw. */
function labels() {
  const S = 2048;
  const span = 20;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const px = (u: number) => (u / span + 0.5) * S;
  const texture = new THREE.CanvasTexture(c);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  const draw = () => {
    g.clearRect(0, 0, S, S);
    g.font = `500 36px ${getComputedStyle(document.documentElement).getPropertyValue("--font-jb") || "monospace"}`;
    g.fillStyle = "#3C475B";
    g.textBaseline = "middle";
    g.textAlign = "center";
    MONTHS.forEach((m, i) => g.fillText(m, px((i - (COLS - 1) / 2) * PITCH), px((ROWS / 2) * PITCH + 0.75)));
    g.textAlign = "left";
    MAKERS.forEach((m, i) => g.fillText(m.name, px((COLS / 2) * PITCH + 0.5), px((i - (ROWS - 1) / 2) * PITCH)));
    texture.needsUpdate = true;
  };
  draw();
  void document.fonts.ready.then(draw);
  return { texture, span };
}

/** Twelve makers by twelve months. The year builds up as the quarter advances. */
export function TelemetryMesh() {
  const root = useRef<THREE.Group>(null!);
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const heights = useRef(new Float32Array(COUNT));
  const geometry = useMemo(() => {
    const g = new THREE.BoxGeometry(0.62, 1, 0.62);
    g.translate(0, 0.5, 0);
    g.setAttribute("aTint", new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 3).fill(0.85), 3));
    g.setAttribute("aGlow", new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1));
    return g;
  }, []);
  const material = useMemo(() => {
    const m = glassMaterial({ instancedLook: true, edges: true, body: 0.72, ior: 1.32 });
    m.uniforms.uFogNear = { value: 34 };
    m.uniforms.uFogFar = { value: 70 };
    return m;
  }, []);
  const marker = useRef<THREE.Mesh>(null!);
  const markerInk = useRef<THREE.MeshBasicMaterial>(null);
  const letters = useRef<THREE.MeshBasicMaterial>(null);
  const lettering = useMemo(labels, []);
  const grid = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uFade: { value: 0 }, uColor: { value: new THREE.Color("#FAFBFD") }, uInk: { value: new THREE.Color("#1C2331") }, uMist: { value: MIST } },
        vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
        fragmentShader: /* glsl */ `
          varying vec2 vP; uniform float uFade; uniform vec3 uColor; uniform vec3 uInk;
          void main() {
            vec2 g = vP / ${PITCH.toFixed(2)};
            vec2 d = abs(fract(g) - .5) / fwidth(g);
            float line = 1. - smoothstep(.2, 1.2, min(d.x, d.y) );
            vec2 q = abs(vP) - vec2(${((COLS * PITCH) / 2).toFixed(2)}, ${((ROWS * PITCH) / 2).toFixed(2)});
            float outside = length(max(q, 0.));
            float fade = exp(-outside * .55);
            float slab = 1. - smoothstep(.0, .06, outside - .3);
            gl_FragColor = vec4(mix(uColor, uInk, line * .55), max(slab * .62, line * .3 * fade) * uFade);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );

  // Picking runs on every pointer move, even before the bars exist, so fix a generous bound now.
  useLayoutEffect(() => {
    mesh.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.5, 0), 12);
  }, []);

  useFrame((_, dt) => {
    const s = useSceneStore.getState();
    const { t } = s.rail;
    const visible = t > 5.28 && t < 7.7;
    root.current.visible = visible;
    if (!visible) return;

    const rise = smooth(5.4, 6.1, t);
    const fade = smooth(5.28, 5.6, t);
    material.uniforms.uFade.value = fade;
    grid.uniforms.uFade.value = fade;
    if (letters.current) letters.current.opacity = fade;
    const k = 1 - Math.exp(-dt * 5);
    const tints = geometry.getAttribute("aTint") as THREE.InstancedBufferAttribute;
    const glow = geometry.getAttribute("aGlow") as THREE.InstancedBufferAttribute;
    for (let i = 0; i < COUNT; i++) {
      const month = i % COLS;
      const maker = Math.floor(i / COLS);
      const q = Math.floor(month / 3);
      const shown = q <= s.quarter ? 1 : 0;
      const stagger = smooth(0, 1, rise * 1.9 - (month + maker) / 26);
      const want = shown * stagger * barHeight(s.segment, maker, month);
      heights.current[i] += (want - heights.current[i]) * k * (0.55 + 0.45 * (1 - month / COLS));
      const h = Math.max(0.0001, heights.current[i]);
      dummy.position.set((month - (COLS - 1) / 2) * PITCH, 0, (maker - (ROWS - 1) / 2) * PITCH);
      dummy.scale.set(1, h + 0.035 * shown, 1);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);

      const hot = !s.hoveredBar ? 0 : s.hoveredBar.maker !== maker ? -1 : s.hoveredBar.month === month ? 1 : 0;
      glow.setX(i, glow.getX(i) + (hot - glow.getX(i)) * (1 - Math.exp(-dt * 14)));
      // Focus one maker by quietening the rest. Heights are the data, so they never move for effect.
      const focus = s.hoveredBar ? (s.hoveredBar.maker === maker ? 1 : -1) : 0;
      tint.lerpColors(PAST, NOW, focus > 0 ? 1 : q === s.quarter ? 1 : 0);
      if (focus < 0) tint.lerp(QUIET, 0.85);
      tints.setXYZ(
        i,
        tints.getX(i) + (tint.r - tints.getX(i)) * k,
        tints.getY(i) + (tint.g - tints.getY(i)) * k,
        tints.getZ(i) + (tint.b - tints.getZ(i)) * k,
      );
    }
    const spot = marker.current;
    const on = s.hoveredBar ? 1 : 0;
    if (s.hoveredBar) {
      const x = (s.hoveredBar.month - (COLS - 1) / 2) * PITCH;
      const z = (s.hoveredBar.maker - (ROWS - 1) / 2) * PITCH;
      const g = markerInk.current!.opacity < 0.02 ? 1 : 1 - Math.exp(-dt * 16);
      spot.position.x += (x - spot.position.x) * g;
      spot.position.z += (z - spot.position.z) * g;
    }
    markerInk.current!.opacity += (on * 0.4 - markerInk.current!.opacity) * (1 - Math.exp(-dt * 12));
    spot.visible = markerInk.current!.opacity > 0.01;
    tints.needsUpdate = true;
    glow.needsUpdate = true;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  const pick = (e: ThreeEvent<PointerEvent>) => {
    const { rail, hoveredBar, quarter, set } = useSceneStore.getState();
    if (e.instanceId === undefined || rail.t < 5.75 || rail.t > 7.25) return;
    const month = e.instanceId % COLS;
    const maker = Math.floor(e.instanceId / COLS);
    if (Math.floor(month / 3) > quarter) return;
    e.stopPropagation();
    if (hoveredBar?.maker !== maker || hoveredBar?.month !== month) set({ hoveredBar: { maker, month } });
  };

  return (
    <group ref={root} position={[0, FLOOR + 0.05, MARKET_Z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={grid}>
        <planeGeometry args={[34, 34]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} renderOrder={1}>
        <planeGeometry args={[lettering.span, lettering.span]} />
        <meshBasicMaterial ref={letters} map={lettering.texture} transparent depthWrite={false} fog={false} />
      </mesh>
      <mesh ref={marker} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} renderOrder={1}>
        <planeGeometry args={[0.94, 0.94]} />
        <meshBasicMaterial ref={markerInk} color={SIGNAL} transparent opacity={0} depthWrite={false} fog={false} />
      </mesh>
      <instancedMesh
        ref={mesh}
        args={[geometry, material, COUNT]}
        frustumCulled={false}
        renderOrder={2}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerOut={() => useSceneStore.getState().hoveredBar && useSceneStore.getState().set({ hoveredBar: null })}
      />
    </group>
  );
}
