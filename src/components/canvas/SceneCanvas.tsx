"use client";

import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ChromaticAberration, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Atmosphere } from "./Atmosphere";
import { HeroPrism } from "./HeroPrism";
import { NoteBeams } from "./NoteBeams";
import { HAZE, MIST, skyMaterial } from "./materials";
import { OpticalRipple } from "./OpticalRipple";
import { TelemetryMesh } from "./TelemetryMesh";
import { VitrineCorridor } from "./VitrineCorridor";
import { exhibitPose, mix, type Pose, poseAt, smooth, snapT } from "@/lib/rail";
import { loading, STOPS } from "@/lib/loading";
import { useSceneStore } from "@/store/useSceneStore";

const FLOOR = -1.62;

function CameraRig({ reduced }: { reduced: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const pose = useRef<Pose>({ position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 35 });
  const eye = useRef(new THREE.Vector3(-1.75, 0.3, 12));
  const look = useRef(new THREE.Vector3(-1.75, 0.12, 0));
  const pointer = useRef({ x: 0, y: 0 });
  const away = useRef({ k: 0, pose: { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 35 } as Pose, last: 0 });

  useFrame((state, dt) => {
    const { rail, exhibit } = useSceneStore.getState();
    const aspect = size.width / size.height;
    poseAt(reduced ? snapT(rail.t) : rail.t, aspect, pose.current, reduced ? Number(rail.split > 0.08) : rail.split);

    // Flying into a case: blend from the rail to the exhibit, slower than the rail itself moves.
    const x = away.current;
    if (exhibit >= 0) x.last = exhibit;
    x.k = reduced ? (exhibit >= 0 ? 1 : 0) : x.k + ((exhibit >= 0 ? 1 : 0) - x.k) * (1 - Math.exp(-dt * 2.3));
    if (x.k > 0.0005) {
      exhibitPose(x.last, state.clock.elapsedTime, aspect, x.pose);
      const e = x.k * x.k * (3 - 2 * x.k);
      pose.current.position.lerp(x.pose.position, e);
      pose.current.target.lerp(x.pose.target, e);
      pose.current.fov = mix(pose.current.fov, x.pose.fov, e);
    }

    // The reveal starts further back and settles into the hero framing.
    const reveal = reduced ? 1 : Math.max(0, rail.reveal);
    pose.current.position.z += (1 - reveal) * 4.5;

    const k = reduced ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 9);
    const jump = loading.walking || eye.current.distanceTo(pose.current.position) > 60;
    eye.current.lerp(pose.current.position, jump ? 1 : k);
    look.current.lerp(pose.current.target, jump ? 1 : k);

    const p = pointer.current;
    const pk = 1 - Math.exp(-dt * 2.6);
    p.x += ((reduced ? 0 : rail.px) - p.x) * pk;
    p.y += ((reduced ? 0 : rail.py) - p.y) * pk;
    const reach = rail.t > 5 && rail.t < 7.2 ? 0.7 : 0.13;
    camera.position.set(eye.current.x + p.x * reach, eye.current.y + p.y * reach * 0.6, eye.current.z);
    camera.lookAt(look.current);
    // The lens opens a little with speed and settles when you stop.
    const fov = pose.current.fov + (reduced ? 0 : Math.min(Math.abs(rail.v) * 0.12, 3.2));
    if (Math.abs(camera.fov - fov) > 0.002) {
      camera.fov += (fov - camera.fov) * (jump ? 1 : k);
      camera.updateProjectionMatrix();
    }
    rail.cameraZ = camera.position.z;
  }, -1);
  return null;
}

function Daylight({ high }: { high: boolean }) {
  const sun = useRef<THREE.DirectionalLight>(null!);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    sun.current.target.position.set(0, 0, -20);
    sun.current.target.updateMatrixWorld();
    // Nothing that casts a shadow moves, so the sun is rendered once and kept.
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    const id = setTimeout(() => (gl.shadowMap.needsUpdate = true), 400);
    return () => clearTimeout(id);
  }, [gl]);
  return (
    <>
      <hemisphereLight args={["#FFFFFF", "#C9D2DE", 0.85]} />
      <directionalLight
        ref={sun}
        position={[15, 17, -11]}
        intensity={2.1}
        color="#FFFBF4"
        castShadow
        shadow-mapSize={high ? [4096, 4096] : [2048, 2048]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      <Environment resolution={256} frames={1} environmentIntensity={0.55}>
        <color attach="background" args={["#C6CFDB"]} />
        <Lightformer intensity={2.6} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[9, 9, 1]} />
        <Lightformer intensity={3.4} position={[6, 1.5, 3]} rotation-y={-Math.PI / 2.4} scale={[1.4, 7, 1]} />
        <Lightformer intensity={2.2} position={[-6, 2, -2]} rotation-y={Math.PI / 2} scale={[3, 6, 1]} />
        <Lightformer intensity={1.6} position={[0, 1, -7]} scale={[7, 2.4, 1]} />
        <Lightformer color="#1B2230" intensity={1} position={[3.4, 0.5, 5]} rotation-y={-2.6} scale={[0.7, 6, 1]} />
        <Lightformer color="#222B3A" intensity={1} position={[-4.4, 0, 4]} rotation-y={2.4} scale={[0.9, 6, 1]} />
      </Environment>
    </>
  );
}

function Ground({ high }: { high: boolean }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR, -55]} receiveShadow>
      <planeGeometry args={[180, 190]} />
      {high ? (
        <MeshReflectorMaterial
          color="#DCE0E6"
          roughness={0.85}
          metalness={0}
          mirror={0.35}
          mixStrength={0.3}
          mixBlur={1}
          blur={[380, 110]}
          resolution={512}
          depthScale={0.9}
          minDepthThreshold={0.3}
          maxDepthThreshold={1.3}
          envMapIntensity={0.4}
        />
      ) : (
        <meshStandardMaterial color="#BFC3C8" roughness={0.95} envMapIntensity={0.4} />
      )}
    </mesh>
  );
}

function Lens({ samples }: { samples: number }) {
  const ca = useRef<{ offset: THREE.Vector2 }>(null);
  const offset = useMemo(() => new THREE.Vector2(0.0002, 0.0002), []);
  const vignette = useRef<{ darkness: number }>(null);
  const ripple = useMemo(() => new OpticalRipple(), []);
  useEffect(() => () => ripple.dispose(), [ripple]);
  useFrame((_, dt) => {
    const { rail, drawer } = useSceneStore.getState();
    const { t } = rail;
    const rest = Math.exp(-dt * 5.5);
    rail.pvx = Math.abs(rail.pvx) < 0.001 ? 0 : rail.pvx * rest;
    rail.pvy = Math.abs(rail.pvy) < 0.001 ? 0 : rail.pvy * rest;
    ripple.follow(rail.px, rail.py, rail.pvx, rail.pvy, dt);
    // The room dims a little while the drawer is open.
    if (vignette.current) vignette.current.darkness += ((drawer ? 0.36 : 0.2) - vignette.current.darkness) * (1 - Math.exp(-dt * 6));
    const cross = Math.exp(-Math.pow((t - 1.05) / 0.1, 2));
    const v = 0.00025 + 0.005 * cross;
    ca.current?.offset.set(v, v * 0.6);
  });
  return (
    <EffectComposer multisampling={samples} enableNormalPass={false}>
      <ChromaticAberration ref={ca as never} offset={offset} radialModulation modulationOffset={0.25} />
      <primitive object={ripple} />
      <Vignette ref={vignette as never} offset={0.38} darkness={0.2} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.05} />
    </EffectComposer>
  );
}

/** Builds every shader, then draws every camera stop once behind the loader, so the first scroll meets
 *  nothing new. Reports its progress as it goes. */
function CompileGate() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let live = true;
    (async () => {
      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      const watch = setInterval(() => {
        const programs = (gl.info.programs ?? []) as unknown as { isReady: () => boolean }[];
        if (programs.length) loading.shaders = Math.max(loading.shaders, programs.filter((p) => p.isReady()).length / programs.length);
      }, 50);
      try {
        await gl.compileAsync(scene, camera);
      } catch {
        /* a driver without parallel compile: the walk below compiles instead */
      }
      clearInterval(watch);
      loading.shaders = 1;
      hidden.forEach((o) => (o.visible = false));

      const { rail } = useSceneStore.getState();
      const frame = () => new Promise((r) => requestAnimationFrame(r));
      loading.walking = true;
      for (const [i, [t, split]] of STOPS.entries()) {
        // The loader ran out of patience and the visitor is already on the page: leave the camera to them.
        if (!live || useSceneStore.getState().revealed) break;
        rail.t = t;
        rail.split = split;
        await frame();
        await frame();
        loading.stops = (i + 1) / STOPS.length;
      }
      if (!useSceneStore.getState().revealed) rail.t = rail.split = 0;
      await frame();
      await frame();
      loading.walking = false;
      if (live) useSceneStore.getState().set({ compiled: true });
    })();
    return () => {
      live = false;
    };
  }, [gl, scene, camera]);
  return null;
}

/**
 * Eases quality on machines that fall behind, and proves it helped. Battery savers cap every page at
 * 30 frames a second whatever it draws; there, easing gains nothing, so full quality comes back.
 */
function Governor({ setEased }: { setEased: (level: number) => void }) {
  const frames = useRef(0);
  useFrame(() => void frames.current++);
  useEffect(() => {
    let level = 0;
    let before = 0;
    let trial = false;
    let settle = 2;
    let slow = 0;
    let floor = 45;
    let last = performance.now();
    const set = (n: number) => {
      level = n;
      settle = 1;
      setEased(n);
    };
    const id = setInterval(() => {
      const now = performance.now();
      const fps = (frames.current * 1000) / (now - last);
      const stalled = now - last > 2500;
      last = now;
      frames.current = 0;
      // Skip loading, hidden tabs and the moment after a change, when shaders may be compiling.
      if (!useSceneStore.getState().revealed || document.hidden || stalled) return void (settle = 1);
      if (settle-- > 0) return;
      settle = 0;
      if (trial) {
        trial = false;
        if (fps < before * 1.12) {
          floor = before * 0.75;
          set(0);
        }
      } else if (fps >= floor || level === 3) {
        slow = 0;
      } else if (++slow > 1) {
        // Two slow spells running; a single hiccup is not a slow machine.
        slow = 0;
        before = fps;
        trial = level === 0;
        set(level === 0 ? 2 : 3);
      }
    }, 1500);
    return () => clearInterval(id);
  }, [setEased]);
  return null;
}

/** Draw calls and frame time, for `?debug` and automated checks. */
function Probe() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);
  const acc = useRef({ n: 0, t: 0, worst: 0 });
  useFrame((_, dt) => {
    const a = acc.current;
    a.n++;
    a.t += dt;
    a.worst = Math.max(a.worst, dt);
    const w = window as unknown as { __avara: object };
    const calls = gl.info.render.calls;
    const triangles = gl.info.render.triangles;
    gl.info.reset();
    if (a.n >= 30) {
      w.__avara = { calls, triangles, fps: Math.round(a.n / a.t), worstMs: Math.round(a.worst * 1000), t: useSceneStore.getState().rail.t, dpr: gl.getPixelRatio() };
      acc.current = { n: 0, t: 0, worst: 0 };
    }
  }, -2);
  return null;
}

export default function SceneCanvas() {
  const [env] = useState(() => {
    const touch = matchMedia("(pointer: coarse)").matches;
    return {
      high: !touch && window.innerWidth >= 900,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
      debug: process.env.NODE_ENV !== "production" || location.search.includes("debug"),
    };
  });
  // Each time a machine falls behind, give up the next thing the eye will miss least:
  // the floor's mirror pass first, then resolution, then the lens effects' multisampling.
  const [eased, setEased] = useState(0);
  const dpr = Math.min(window.devicePixelRatio, [1.5, 1.5, 1.25, 1][eased]);
  const sky = useMemo(skyMaterial, []);

  useEffect(() => {
    const { rail } = useSceneStore.getState();
    let last = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = 1 - (e.clientY / window.innerHeight) * 2;
      const dt = Math.max(8, e.timeStamp - last);
      last = e.timeStamp;
      // A pause before this move means a new gesture, not one enormous jump.
      if (dt < 120) {
        rail.pvx += (THREE.MathUtils.clamp(((x - rail.px) / dt) * 380, -1, 1) - rail.pvx) * 0.3;
        rail.pvy += (THREE.MathUtils.clamp(((y - rail.py) / dt) * 380, -1, 1) - rail.pvy) * 0.3;
      }
      rail.px = x;
      rail.py = y;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={dpr}
      camera={{ fov: 35, near: 0.1, far: 160, position: [-1.75, 0.3, 12] }}
      gl={{ antialias: !env.high, powerPreference: "high-performance", stencil: false }}
      eventSource={document.body}
      eventPrefix="client"
    >
      <color attach="background" args={[MIST]} />
      <fog attach="fog" args={[MIST, 6, 17]} />
      <FogByChapter />
      <Governor setEased={setEased} />
      <CameraRig reduced={env.reduced} />
      <mesh material={sky} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
      <Suspense fallback={null}>
        <Daylight high={env.high} />
        <Ground high={env.high && eased < 1} />
        <HeroPrism high={env.high} />
        <NoteBeams />
        <VitrineCorridor />
        <TelemetryMesh />
        <Atmosphere />
        <CompileGate />
      </Suspense>
      {env.high && !env.reduced && <Lens samples={eased > 2 ? 0 : 2} />}
      {env.debug && <Probe />}
    </Canvas>
  );
}

/** Thick haze behind the hero words, clear air in the corridor, long sight over the sculpture. */
function FogByChapter() {
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  useFrame((_, dt) => {
    const { rail, exhibit } = useSceneStore.getState();
    const { t } = rail;
    const fog = scene.fog as THREE.Fog;
    // Mist holds until the glass is behind the camera, then the hall opens up.
    const lift = smooth(0.5, 1.08, t);
    const clear = smooth(1.08, 1.6, t);
    const far = t > 4.6 && t < 7.3;
    const end = t >= 7.3;
    const k = 1 - Math.exp(-dt * 5);
    // A phone stands further back from the prism; move the mist back with it.
    const back = size.width < size.height ? 6 * (1 - smooth(0.6, 1, t)) : 0;
    fog.near += ((far ? 34 : end ? 15 : mix(mix(6, 7.5, lift), 14, clear) + back) - fog.near) * k;
    fog.far += ((far ? 72 : end ? 30 : mix(mix(16, 22, lift), 42, clear) + back) - fog.far) * k;
    // An open case stands in a pool of light; the hall falls back into the mist.
    if (exhibit >= 0) {
      fog.near += (3.6 - fog.near) * k;
      fog.far += (12 - fog.far) * k;
    }
    HAZE.near.value = fog.near;
    HAZE.far.value = fog.far;
  });
  return null;
}
