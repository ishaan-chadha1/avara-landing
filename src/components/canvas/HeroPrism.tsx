"use client";

import { useFBO } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { causticMaterial, HAZE } from "./materials";
import { PRISM, prismMaterial } from "./prismMaterial";
import { CLOSING_Z, MOTION, smooth } from "@/lib/rail";
import { splitLeave } from "@/lib/split";
import { useSceneStore } from "@/store/useSceneStore";

const FLOOR = -1.62;
/** One arris towards the camera, so two faces catch different light. */
const REST = Math.PI - 0.06;
const TILT = THREE.MathUtils.degToRad(8);

/** The shell the shader marches inside: a plain triangular cylinder, a hair larger than the glass. */
function shell() {
  const g = new THREE.CylinderGeometry((PRISM.inradius + 0.015) * 2, (PRISM.inradius + 0.015) * 2, (PRISM.half + 0.015) * 2, 3);
  g.rotateY(Math.PI);
  return g;
}

export function HeroPrism({ high }: { high: boolean }) {
  const root = useRef<THREE.Group>(null!);
  const prism = useRef<THREE.Mesh>(null!);
  const glass = useMemo(() => prismMaterial(high), [high]);
  const room = useFBO(high ? 1024 : 512, high ? 640 : 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const geometry = useMemo(shell, []);
  const cache = useRef({ t: -1, fov: 0, width: 0, height: 0, age: 0, position: new THREE.Vector3(), quaternion: new THREE.Quaternion() });
  const caustic = useMemo(causticMaterial, []);

  useFrame((state, dt) => {
    const { rail } = useSceneStore.getState();
    const closing = rail.t > 4;
    const visible = rail.t < 1.32 || rail.t > 7.05;
    root.current.visible = visible;
    if (!visible) return;
    root.current.position.z = closing ? CLOSING_Z : 0;

    // The glass dissolves just before the lens would touch it. Measured from the camera itself, which
    // trails the scroll, so it holds at any speed and in both directions.
    const opacity = closing ? smooth(7.05, 7.35, rail.t) : smooth(1.6, 2.3, state.camera.position.z);
    glass.uniforms.uOpacity.value = opacity;
    prism.current.visible = opacity > 0.002;

    // Layer 1 keeps the prism out of the floor's mirror pass, which cannot refract.
    state.camera.layers.enable(1);

    const time = state.clock.elapsedTime * MOTION;
    const still = closing ? smooth(7.4, 8, rail.t) : 0;
    const d = 1 - Math.exp(-dt * 3.2);
    const m = prism.current;
    const drift = Math.sin(time * 0.16) * 0.1 * (1 - still * 0.6);
    const rx = -rail.py * TILT * MOTION;
    // A phone sees it head on, so turn it until one face catches the spectrum.
    const ry = REST + (state.size.width < state.size.height ? 0.3 * (1 - smooth(0.35, 0.8, closing ? 0 : rail.t)) : 0) + rail.px * TILT * MOTION + drift;
    m.rotation.x += (rx - m.rotation.x) * d;
    m.rotation.y += (ry - m.rotation.y) * d;
    m.position.y = 0.12 + Math.sin(time * 0.42) * 0.028;

    // Crossing the glass: the colours pull apart, then settle.
    // Splitting the note pulls them apart too, for as long as the beams are out.
    const lit = closing ? 0 : smooth(0.34, 0.6, rail.split) * (1 - splitLeave(rail.t));
    glass.uniforms.uSpread.value = 0.04 + 0.05 * lit + 0.14 * Math.exp(-Math.pow((rail.t - 1.0) / 0.12, 2));
    caustic.uniforms.uTime.value = time * (1 - still * 0.55);
    caustic.uniforms.uStrength.value = closing ? 1 - still * 0.35 : (1 - smooth(0.7, 1.05, rail.t)) * (1 - 0.8 * smooth(0.05, 0.3, rail.split));

    if (!m.visible) return;

    // Redrawing the room is the dearest thing on this screen. At rest it barely changes, so refresh it
    // now and then; the moment the camera, the scroll or the window moves, go back to every frame.
    const c = cache.current;
    const resting =
      c.t === rail.t &&
      Math.abs(c.fov - (state.camera as THREE.PerspectiveCamera).fov) < 0.01 &&
      c.width === state.size.width &&
      c.height === state.size.height &&
      c.position.distanceToSquared(state.camera.position) < 1e-8 &&
      1 - Math.abs(c.quaternion.dot(state.camera.quaternion)) < 1e-9;
    c.age = resting ? c.age + 1 : 0;
    // The beams move on their own, and the glass must show them moving.
    const beams = !closing && rail.split > 0.08 && rail.t < 0.4;
    const redraw = c.age < 3 || c.age % (beams ? 2 : 10) === 0;
    c.t = rail.t;
    c.fov = (state.camera as THREE.PerspectiveCamera).fov;
    c.width = state.size.width;
    c.height = state.size.height;
    c.position.copy(state.camera.position);
    c.quaternion.copy(state.camera.quaternion);

    // What the prism sees behind it: the room without the prism.
    const { gl, scene, camera } = state;
    m.updateWorldMatrix(true, false);
    camera.updateMatrixWorld();
    glass.uniforms.uInverse.value.copy(m.matrixWorld).invert();
    glass.uniforms.uViewProjection.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    glass.uniforms.uPixel.value = (2 * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2))) / (state.size.height * state.viewport.dpr);
    glass.uniforms.uRoom.value = room.texture;
    if (!redraw) return;
    // The room is hazy to the eye and clear through the glass.
    const fog = scene.fog as THREE.Fog;
    const { near, far } = fog;
    HAZE.near.value = fog.near = closing ? 24 : 13;
    HAZE.far.value = fog.far = closing ? 58 : 44;
    m.visible = false;
    gl.setRenderTarget(room);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    m.visible = true;
    HAZE.near.value = fog.near = near;
    HAZE.far.value = fog.far = far;
  });

  return (
    <group ref={root}>
      <mesh ref={prism} geometry={geometry} material={glass} layers={1} renderOrder={5} rotation={[0, REST, 0]} />
      <mesh material={caustic} rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR + 0.012, 0]}>
        <planeGeometry args={[9, 6]} />
      </mesh>
    </group>
  );
}
