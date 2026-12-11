import { Effect } from "postprocessing";
import * as THREE from "three";

/** The most any pixel may move, as a fraction of the screen. */
const REACH = 0.0025;

/** Air disturbed by the pointer: a small refraction that follows a fast hand and dies when it stops. */
export class OpticalRipple extends Effect {
  constructor() {
    super(
      "OpticalRipple",
      /* glsl */ `
        uniform vec2 uPointer; uniform vec2 uVelocity; uniform float uPhase;
        void mainUv(inout vec2 uv) {
          float speed = length(uVelocity);
          if (speed < .002) return;
          vec2 d = (uv - uPointer) * vec2(aspect, 1.);
          float r = length(d);
          float near = exp(-r * r * 46.);
          vec2 ring = (d / max(r, 1e-4)) * sin(r * 46. - uPhase) * .6;
          vec2 push = uVelocity / speed * -.4;
          uv += (ring * smoothstep(0., .03, r) + push) * near * min(speed, 1.) * ${REACH};
        }`,
      {
        uniforms: new Map<string, THREE.Uniform>([
          ["uPointer", new THREE.Uniform(new THREE.Vector2(0.5, 0.5))],
          ["uVelocity", new THREE.Uniform(new THREE.Vector2())],
          ["uPhase", new THREE.Uniform(0)],
        ]),
      },
    );
  }

  follow(px: number, py: number, vx: number, vy: number, dt: number) {
    const at = this.uniforms.get("uPointer")!.value as THREE.Vector2;
    const k = 1 - Math.exp(-dt * 14);
    at.x += (px * 0.5 + 0.5 - at.x) * k;
    at.y += (py * 0.5 + 0.5 - at.y) * k;
    (this.uniforms.get("uVelocity")!.value as THREE.Vector2).set(vx, vy);
    this.uniforms.get("uPhase")!.value += dt * 11;
  }
}
