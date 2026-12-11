"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { HAZE, MIST } from "./materials";
import { CLOSING_Z, MOTION } from "@/lib/rail";
import { useSceneStore } from "@/store/useSceneStore";

/** Where the motes hang: [how many, x range, y range, z range]. */
const FIELDS: [number, [number, number], [number, number], [number, number]][] = [
  [36, [-3.6, 3.4], [-1.5, 2.2], [-2, 6]],
  [60, [-3.6, 3.6], [-1.5, 3.4], [-38, -6]],
  [24, [-5, 5], [-1.5, 3.6], [CLOSING_Z - 4, CLOSING_Z + 12]],
];

/** The same scatter on every visit, so the composition can be judged once. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Sunlit dust. Sharp specks where the lens is focused, wide faint discs close to it. One draw. */
export function Atmosphere() {
  const points = useRef<THREE.Points>(null!);
  const pointer = useRef(new THREE.Vector2());

  const geometry = useMemo(() => {
    const r = random(7);
    const position: number[] = [];
    const seed: number[] = [];
    const range: number[] = [];
    for (const [count, x, y, z] of FIELDS)
      for (let i = 0; i < count; i++) {
        position.push(x[0] + r() * (x[1] - x[0]), y[0] + r() * (y[1] - y[0]), z[0] + r() * (z[1] - z[0]));
        seed.push(r(), r(), r());
        range.push(y[0], y[1]);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seed, 3));
    g.setAttribute("aRange", new THREE.Float32BufferAttribute(range, 2));
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uPointer: { value: pointer.current },
          uPixels: { value: 900 },
          uQuiet: { value: 1 },
          uFog: { value: MIST },
          uFogNear: HAZE.near,
          uFogFar: HAZE.far,
          uLight: { value: new THREE.Color("#FFFFFF") },
          uShade: { value: new THREE.Color("#CBD5E1") },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aSeed; attribute vec2 aRange;
          uniform float uTime; uniform vec2 uPointer; uniform float uPixels; uniform float uQuiet;
          uniform float uFogNear; uniform float uFogFar;
          varying float vAlpha; varying float vSoft; varying float vTone;
          void main() {
            vec3 p = position;
            float span = aRange.y - aRange.x;
            float rise = fract((p.y - aRange.x) / span + uTime * (.006 + .01 * aSeed.x));
            p.y = aRange.x + rise * span;
            p.x += sin(uTime * (.16 + .14 * aSeed.y) + aSeed.z * 6.28) * .16;
            p.z += cos(uTime * (.12 + .1 * aSeed.x) + aSeed.y * 6.28) * .12;
            vec4 mv = modelViewMatrix * vec4(p, 1.);
            float depth = max(-mv.z, .01);
            mv.xy -= uPointer * .16 * smoothstep(9., 1., depth);
            gl_Position = projectionMatrix * mv;
            // Circle of confusion for a lens focused about seven units out.
            float coc = abs(1. / depth - 1. / 7.) * (.07 + .13 * aSeed.z);
            float speck = (.014 + .022 * aSeed.x) / depth;
            gl_PointSize = clamp((speck + coc) * uPixels * projectionMatrix[1][1] * .5, 2., uPixels * .13);
            vSoft = smoothstep(.002, .03, coc);
            vTone = aSeed.y;
            float ndc = gl_Position.x / gl_Position.w;
            // Step back from the hero words, which sit on the left.
            float words = mix(1., smoothstep(-.35, .15, ndc), uQuiet);
            vAlpha = mix(.55, .3, vSoft) * (.65 + .35 * aSeed.y) * words
              * smoothstep(0., .12, rise) * smoothstep(1., .88, rise)
              * smoothstep(.5, 1.6, depth) * (1. - smoothstep(uFogNear, uFogFar, depth));
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uLight; uniform vec3 uShade;
          varying float vAlpha; varying float vSoft; varying float vTone;
          void main() {
            float d = length(gl_PointCoord - .5);
            float disc = smoothstep(.5, mix(.1, .36, vSoft), d);
            // A faint darker edge is what lets a white disc show against a white room.
            float rim = smoothstep(.26, .42, d) * vSoft;
            vec3 col = mix(uLight, uShade, clamp(rim * .75 + step(.6, vTone) * .3, 0., 1.));
            gl_FragColor = vec4(col, disc * vAlpha);
            if (gl_FragColor.a < .003) discard;
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );

  useFrame((state, dt) => {
    const { rail } = useSceneStore.getState();
    const visible = rail.t < 3.6 || rail.t > 7.1;
    points.current.visible = visible;
    if (!visible) return;
    const u = material.uniforms;
    u.uTime.value += Math.min(dt, 0.05) * MOTION;
    const k = 1 - Math.exp(-dt * 2.2);
    pointer.current.x += (rail.px * MOTION - pointer.current.x) * k;
    pointer.current.y += (rail.py * MOTION - pointer.current.y) * k;
    u.uPixels.value = state.size.height * state.viewport.dpr;
    u.uQuiet.value = rail.t < 0.8 && state.size.width > state.size.height ? 1 : 0;
  });

  // Layer 1, like the prism: seen by the camera, skipped by the floor's mirror pass.
  return <points ref={points} geometry={geometry} material={material} layers={1} frustumCulled={false} renderOrder={7} />;
}
