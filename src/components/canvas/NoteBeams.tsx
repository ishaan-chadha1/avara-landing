"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clamp01, mix, MOTION, smooth } from "@/lib/rail";
import { BEAMS, BEATS, beamFocus, beamLabels, splitLeave } from "@/lib/split";
import { useSceneStore } from "@/store/useSceneStore";

const FLOOR = -1.62;
/** Height of the light's path through the glass. */
const Y = 0.12;
const BARS = 74;
const GAP = 0.082;
/** Where the note disappears into the glass, and where the beams set out from inside it. */
const ENTRY = -0.4;
const ORIGIN = 0.02;
const WIDE = { length: 2.75, angles: [27, 0, -27] };
/** On a phone the answers are listed under the glass, so the beams fall towards them. */
const TALL = { length: 2.75, angles: [2, -20, -42] };

const dummy = new THREE.Object3D();
const end = new THREE.Vector3();

/** Loudness of the note at one moment: words, breaths, and the pause before the price. */
const loudness = (i: number) => {
  const words = Math.abs(Math.sin(i * 1.7) * 0.5 + Math.sin(i * 0.61 + 1) * 0.5);
  const breath = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(i * 0.115 + 0.4)), 0.7);
  return 0.05 + words * breath * 0.62;
};

/** A beam: pale light with the note still travelling in it, sorted by colour. */
function beamMaterial(color: string, seed: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uGrow: { value: 0 },
      uFade: { value: 1 },
      uFocus: { value: 0 },
      uSeed: { value: seed },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // Narrow where it leaves the glass, opening as it goes.
        vec3 p = position;
        p.y *= mix(.1, 1., pow(uv.x, .8));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uTime; uniform float uGrow; uniform float uFade; uniform float uFocus; uniform float uSeed;
      varying vec2 vUv;
      void main() {
        // Smoothed edges can read a hair outside 0-1, and past 1 the pow() below has no answer.
        float across = min(abs(vUv.y * 2. - 1.), 1.);
        float front = uGrow * 1.12;
        float drawn = smoothstep(front, front - .12, vUv.x);
        // The light itself: a bright spine in a soft body, thinning with distance.
        float body = pow(1. - across, 2.1) * mix(.95, .42, vUv.x);
        float spine = exp(-across * across * 60.) * .42 * (1. - vUv.x * .5);
        // The note, still inside it.
        float cells = vUv.x * 34. - uTime * 2.1;
        float id = floor(cells);
        float inCell = abs(fract(cells) - .5);
        float loud = abs(sin((id + uSeed) * 1.7) * .5 + sin((id + uSeed) * .61 + 1.) * .5);
        float tall = (.035 + loud * .29) * smoothstep(.1, .3, vUv.x);
        float aa = max(fwidth(cells), 1e-4);
        float bar = smoothstep(.17 + aa, .17, inCell) * smoothstep(tall + .03, tall, across) * smoothstep(.12, .3, vUv.x);
        float tip = smoothstep(1., .84, vUv.x);
        float a = (body + spine) * (1. + uFocus * .5) * smoothstep(1., .62, vUv.x) + bar * tip * (.8 + .2 * uFocus);
        vec3 col = mix(mix(uColor, vec3(1.), .3 - .18 * uFocus), uColor * .92, bar);
        gl_FragColor = vec4(col, clamp(a, 0., .96) * drawn * uFade);
        #include <colorspace_fragment>
      }`,
  });
}

/** What the beams leave on the floor: three pale streaks, softer the further they fall. */
function spillMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uColors: { value: BEAMS.map((b) => new THREE.Color(b.color)) }, uGrow: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColors[3]; uniform float uGrow; varying vec2 vP;
      void main() {
        vec2 p = vP - vec2(-2.6, .1); float len = length(p); float ang = atan(p.y, p.x);
        vec3 col = vec3(0.); float a = 0.;
        for (int i = 0; i < 3; i++) {
          float off = (ang - (float(1 - i) * .17 - .1)) / .062;
          float k = exp(-off * off);
          col += uColors[i] * k; a += k;
        }
        col /= max(a, 1e-3);
        a = min(a, 1.) * smoothstep(.5, 1.5, len) * smoothstep(5., 1.8, len) * smoothstep(0., 1., uGrow);
        gl_FragColor = vec4(mix(col, vec3(1.), .28), a * .5);
        #include <colorspace_fragment>
      }`,
  });
}

/**
 * The idea of the company, once: a voice note goes into the glass and comes out as three answers.
 * The glass itself refracts whatever stands behind it, so the light bends inside it for free.
 */
export function NoteBeams() {
  const root = useRef<THREE.Group>(null!);
  const wave = useRef<THREE.InstancedMesh>(null!);
  const beams = useRef<(THREE.Mesh | null)[]>([]);
  const materials = useMemo(() => BEAMS.map((b, i) => beamMaterial(b.color, i * 17 + 3)), []);
  const spill = useMemo(spillMaterial, []);
  const plane = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 24, 1);
    g.translate(0.5, 0, 0);
    return g;
  }, []);
  const time = useRef(0);

  useFrame((state, dt) => {
    const { rail } = useSceneStore.getState();
    const still = MOTION === 0;
    const s = still ? Number(rail.split > 0.08) : rail.split;
    const visible = s > 0.02 && rail.t < 0.5;
    root.current.visible = visible;
    if (!visible) return;
    time.current += Math.min(dt, 0.05) * MOTION;
    const leave = splitLeave(rail.t);
    const portrait = clamp01((1.15 - state.size.width / state.size.height) / 0.35);

    // The note arrives from the left and is swallowed by the glass.
    const reach = BARS * GAP;
    const front = mix(-reach, 0, smooth(BEATS.wave[0], BEATS.wave[1], s));
    const flow = time.current * 0.34;
    for (let i = 0; i < BARS; i++) {
      const slot = (i * GAP + flow) % reach;
      const back = slot - reach;
      // The bar keeps its own loudness for its whole journey.
      const turn = Math.floor((i * GAP + flow) / reach);
      const shown = smooth(front + 0.1, front - 0.5, back) * smooth(0, -0.24, back) * smooth(-reach, -reach + 0.9, back);
      // A hidden bar waits far below the floor at its real width. Squashed to zero width instead, its
      // lighting divides by zero, and the glass blurs that one bad pixel into a black block.
      dummy.position.set(ENTRY + back, shown > 0.01 ? Y : -60, 0);
      const h = Math.max(1e-3, loudness(i - turn * BARS) * mix(1, 0.72, portrait) * shown * (1 - leave));
      dummy.scale.set(0.026, h, 0.026);
      dummy.updateMatrix();
      wave.current.setMatrixAt(i, dummy.matrix);
    }
    wave.current.instanceMatrix.needsUpdate = true;

    const grow = smooth(BEATS.grow[0], BEATS.grow[1], s) * (1 - leave * 0.4);
    const length = mix(WIDE.length, TALL.length, portrait);
    spill.uniforms.uGrow.value = grow * (1 - leave);
    materials.forEach((m, i) => {
      const angle = THREE.MathUtils.degToRad(mix(WIDE.angles[i], TALL.angles[i], portrait));
      const mesh = beams.current[i]!;
      mesh.rotation.z = angle;
      mesh.scale.set(length, mix(1.3, 1.1, portrait), 1);
      const u = m.uniforms;
      u.uTime.value = time.current;
      u.uGrow.value = grow;
      u.uFade.value = 1 - leave;
      u.uFocus.value += ((beamFocus.index === i ? 1 : 0) - u.uFocus.value) * (1 - Math.exp(-dt * 7));

      const label = beamLabels[i];
      if (label && portrait < 0.5) {
        end.set(ORIGIN + Math.cos(angle) * length + 0.06, Y + Math.sin(angle) * length, 0).project(state.camera);
        label.style.setProperty("--x", `${((end.x * 0.5 + 0.5) * state.size.width).toFixed(1)}px`);
        label.style.setProperty("--y", `${((0.5 - end.y * 0.5) * state.size.height).toFixed(1)}px`);
      }
    });
  });

  return (
    <group ref={root} visible={false}>
      <instancedMesh ref={wave} args={[undefined, undefined, BARS]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#1A2130" roughness={0.38} metalness={0.25} fog={false} />
      </instancedMesh>
      {materials.map((m, i) => (
        <mesh key={i} ref={(el) => void (beams.current[i] = el)} geometry={plane} material={m} position={[ORIGIN, Y, 0.001 * i]} renderOrder={4} frustumCulled={false} />
      ))}
      <mesh material={spill} rotation={[-Math.PI / 2, 0, 0]} position={[2.6, FLOOR + 0.014, 0]}>
        <planeGeometry args={[6, 4]} />
      </mesh>
    </group>
  );
}
