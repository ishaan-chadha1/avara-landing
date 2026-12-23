import * as THREE from "three";

export const MIST = new THREE.Color("#EEF1F5");
export const SIGNAL = new THREE.Color("#D96B27");

/** A daylight photo studio as a function of direction: overhead softbox, two strip lights and
 *  slate cards. Glass that refracts this reads as glass without rendering the scene again. */
const STUDIO = /* glsl */ `
  float band(float v, float c, float w, float s) { return smoothstep(w + s, w, abs(v - c)); }
  vec3 studio(vec3 d) {
    float h = d.y * .5 + .5;
    vec3 c = mix(vec3(.23, .285, .375), vec3(.80, .845, .90), smoothstep(.12, .8, h));
    float az = atan(d.x, d.z);
    c = mix(c, vec3(1.06), smoothstep(.62, .8, d.y));
    c = mix(c, vec3(1.08), band(az, 1.15, .2, .05) * band(d.y, .12, .5, .1));
    c = mix(c, vec3(1.02), band(az, -2.2, .34, .08) * band(d.y, .2, .42, .12));
    c = mix(c, vec3(.17, .205, .27), band(az, .62, .085, .04) * band(d.y, 0., .62, .1) * .8);
    c = mix(c, vec3(.24, .28, .35), band(az, -1.3, .12, .05) * band(d.y, -.05, .55, .1) * .65);
    return c;
  }
`;

const FOG = /* glsl */ `
  uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar; uniform float uFade;
  float fogK(float depth) { return smoothstep(uFogNear, uFogFar, depth); }
`;

/** Shared by every custom material in the corridor, so the haze moves as one. */
export const HAZE = { near: { value: 15 }, far: { value: 44 } };

const common = () => ({
  uFog: { value: MIST },
  uFogNear: HAZE.near as { value: number },
  uFogFar: HAZE.far as { value: number },
  uFade: { value: 1 },
  uTime: { value: 0 },
});

/** Refractive glass for instanced or single meshes. Instances may carry aTint and aGlow. */
export function glassMaterial({ instancedLook = false, edges = false, body = 0.42, ior = 1.4 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      ...common(),
      uTint: { value: new THREE.Color("#DDE5EF") },
      uSignal: { value: SIGNAL },
      uBody: { value: body },
      uIor: { value: ior },
    },
    vertexShader: /* glsl */ `
      ${instancedLook ? "attribute vec3 aTint; attribute float aGlow;" : ""}
      uniform vec3 uTint;
      varying vec3 vN; varying vec3 vW; varying vec3 vTint; varying float vGlow; varying float vDepth;
      varying vec2 vUv; varying vec3 vScale; varying vec3 vLocal;
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
        #endif
        vScale = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
        vec4 w = m * vec4(position, 1.);
        vW = w.xyz;
        vLocal = position;
        vN = normalize(mat3(m[0].xyz / dot(m[0].xyz, m[0].xyz), m[1].xyz / dot(m[1].xyz, m[1].xyz), m[2].xyz / dot(m[2].xyz, m[2].xyz)) * normal);
        vUv = uv;
        ${instancedLook ? "vTint = aTint; vGlow = aGlow;" : "vTint = uTint; vGlow = 0.;"}
        vec4 mv = viewMatrix * w;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${STUDIO} ${FOG}
      uniform vec3 uSignal; uniform float uBody; uniform float uIor;
      varying vec3 vN; varying vec3 vW; varying vec3 vTint; varying float vGlow; varying float vDepth;
      varying vec2 vUv; varying vec3 vScale; varying vec3 vLocal;
      void main() {
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
        vec3 v = normalize(vW - cameraPosition);
        float f = .05 + .95 * pow(max(1. - abs(dot(n, v)), 0.), 4.2);
        vec3 refr = vec3(
          studio(refract(v, n, 1. / (uIor - .035))).r,
          studio(refract(v, n, 1. / uIor)).g,
          studio(refract(v, n, 1. / (uIor + .035))).b);
        vec3 refl = studio(reflect(v, n));
        vec3 col = mix(refr * vTint, refl, clamp(f, 0., 1.));
        // Glass against a bright field is drawn by its dark edges, not its highlights.
        float graze = 1. - abs(dot(n, v));
        float rim = smoothstep(.42, .86, graze) * (1. - smoothstep(.93, 1., graze) * .6);
        col = mix(col, vec3(.13, .17, .245), rim * .72);
        vec3 h = normalize(normalize(vec3(.62, .7, .35)) - v);
        col += pow(max(dot(n, h), 0.), 90.) * .9;
        float a = mix(uBody, .96, clamp(max(f * 1.5, rim), 0., 1.));
        ${
          edges
            ? `vec2 e = min(vUv, 1. - vUv) / max(fwidth(vUv), vec2(1e-5));
               float line = 1. - smoothstep(.6, 1.7, min(e.x, e.y));
               col = mix(col, vec3(1.), line * .75); a = max(a, line * .85);`
            : ""
        }
        col = mix(col, uSignal * (1. + .25 * f), clamp(vGlow, 0., 1.));
        a = mix(a, .95, clamp(vGlow, 0., 1.));
        // Below zero is the opposite of a glow: the piece steps back.
        a *= 1. - .68 * clamp(-vGlow, 0., 1.);
        float k = fogK(vDepth);
        gl_FragColor = vec4(mix(col, uFog, k), a * (1. - k * .6) * uFade);
        #include <colorspace_fragment>
      }`,
  });
}

/** Frosted architectural panes: milky body, bright arrises, slightly denser towards the floor. */
export function frostMaterial(body = 0.2) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...common(), uBody: { value: body } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vDepth;
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
        #endif
        vec4 w = m * vec4(position, 1.);
        vW = w.xyz; vUv = uv;
        vN = normalize(mat3(m) * normal);
        vec4 mv = viewMatrix * w;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${STUDIO} ${FOG}
      uniform float uBody;
      varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vDepth;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 n = normalize(vN);
        vec3 v = normalize(vW - cameraPosition);
        float f = pow(max(1. - abs(dot(n, v)), 0.), 3.);
        vec2 e = min(vUv, 1. - vUv) / max(fwidth(vUv), vec2(1e-5));
        float line = 1. - smoothstep(.5, 1.6, min(e.x, e.y));
        vec3 col = mix(vec3(.955, .968, .982), studio(reflect(v, n)), .25 + .5 * f);
        float a = uBody * (1.25 - .5 * vUv.y) + f * .42;
        a += (hash(gl_FragCoord.xy) - .5) * .018;
        col = mix(col, vec3(1.), line);
        a = max(a, line * .72);
        // Panes dissolve as the camera passes them, so nothing ever slaps the lens.
        a *= smoothstep(.35, 1.9, vDepth);
        float k = fogK(vDepth);
        gl_FragColor = vec4(mix(col, uFog, k), a * (1. - k * .8) * uFade);
        #include <colorspace_fragment>
      }`,
  });
}

/** A shaft of light: soft on every edge, strongest near the roof, gone before it reaches the lens. */
export function shaftMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { ...common(), uOpacity: { value: 0.12 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vDepth;
      void main() { vUv = uv; vec4 mv = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      ${FOG}
      uniform float uOpacity; varying vec2 vUv; varying float vDepth;
      void main() {
        float across = pow(max(sin(3.14159 * vUv.x), 0.), 1.6);
        float down = smoothstep(0., .45, vUv.y) * smoothstep(1., .8, vUv.y);
        float a = across * down * uOpacity * smoothstep(1.5, 6., vDepth) * (1. - fogK(vDepth));
        gl_FragColor = vec4(vec3(1.), a);
      }`,
  });
}

/** Contour-lined terrain for the market artifact. Three sheets share this material. */
export function terrainMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...common(), uLayer: { value: 0 }, uEnergy: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uLayer; uniform float uEnergy;
      varying float vH; varying vec2 vUv; varying float vDepth; varying vec3 vN; varying vec3 vW;
      vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1. + 2. * fract(sin(p) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
        return mix(mix(dot(hash2(i), f), dot(hash2(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
                   mix(dot(hash2(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash2(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
      }
      float height(vec2 p) {
        float t = uTime * .11;
        float h = noise(p * 1.9 + vec2(t, -t * .7)) * 1.15 + noise(p * 3.7 - vec2(t * .8, t)) * .3;
        float rim = smoothstep(1., .35, length(p) / .98);
        return h * rim * (1. - uLayer * .16) * (1. + uEnergy * .45);
      }
      void main() {
        vec2 p = position.xy;
        float h = height(p);
        float e = .03;
        vec3 n = normalize(vec3(h - height(p + vec2(e, 0)), h - height(p + vec2(0, e)), e));
        vH = h; vUv = uv;
        vec4 w = modelMatrix * vec4(position.xy, h, 1.);
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * n);
        vec4 mv = viewMatrix * w;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${STUDIO} ${FOG}
      uniform float uLayer; uniform float uTime;
      varying float vH; varying vec2 vUv; varying float vDepth; varying vec3 vN; varying vec3 vW;
      void main() {
        float lines = vH * 24.;
        float d = abs(fract(lines - .5) - .5) / max(fwidth(lines), 1e-4);
        float major = step(.5, 1. - abs(mod(floor(lines + .5), 4.)));
        float line = (1. - smoothstep(.8, 1.9, d)) * mix(.62, 1., major);
        vec3 v = normalize(vW - cameraPosition);
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
        float f = pow(max(1. - abs(dot(n, v)), 0.), 3.);
        vec3 glass = mix(vec3(.88, .91, .945), studio(reflect(v, n)), .35 + .5 * f);
        vec3 ink = vec3(.02, .035, .07);
        glass *= mix(.62, 1.08, smoothstep(-.35, .4, vH));
        vec3 col = mix(glass, ink, line * (.82 - uLayer * .24));
        vec2 q = vUv * 2. - 1.;
        float disc = 1. - smoothstep(.93, .97, length(q));
        float a = (mix(.62, .26, uLayer * .5) + f * .25 + line * .75) * disc;
        float k = fogK(vDepth);
        gl_FragColor = vec4(mix(col, uFog, k), a * (1. - k * .8) * uFade);
        #include <colorspace_fragment>
      }`,
  });
}

/** Light gathered and scattered by the prism onto the floor, with its soft contact shadow. */
export function causticMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...common(), uStrength: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vP; varying float vDepth;
      void main() { vP = position.xy; vec4 mv = modelViewMatrix * vec4(position, 1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      ${FOG}
      uniform float uTime; uniform float uStrength;
      varying vec2 vP; varying float vDepth;
      float web(vec2 p, float t) {
        vec2 i = p; float c = 1.;
        for (int n = 0; n < 4; n++) {
          float s = t * (1. - 3.5 / float(n + 1));
          i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
          c += 1. / length(vec2(p.x / (sin(i.x + s) / .005), p.y / (cos(i.y + s) / .005)));
        }
        c = 1.17 - pow(c / 4., 1.4);
        return pow(abs(c), 8.);
      }
      void main() {
        float contact = exp(-dot(vP / vec2(1.05, .8), vP / vec2(1.05, .8)) * 1.15);
        vec2 q = vP - vec2(-1.7, .5);
        float beam = exp(-dot(q / vec2(2.3, 1.05), q / vec2(2.3, 1.05)) * 1.3);
        float c = clamp(web(vP * 2.4 - 250., uTime * .3), 0., 1.) * beam * uStrength;
        float shade = contact * .34 + beam * .07;
        vec3 col = mix(vec3(.35, .41, .51), vec3(1.), clamp(c * 2.4, 0., 1.));
        // The spectrum a prism throws, kept as faint as it is in daylight.
        vec2 o = vP - vec2(-.35, -.25); float len = length(o);
        float ang = (atan(o.y, -o.x) + .42) / .13;
        vec3 spec = clamp(vec3(1. - abs(ang + .75), 1. - abs(ang) * .95, 1. - abs(ang - .75)), 0., 1.);
        float fan = smoothstep(1.7, .6, abs(ang)) * smoothstep(.5, 1.5, len) * smoothstep(4.2, 1.6, len) * uStrength;
        col = mix(col, .62 + spec * .5, fan * .8);
        float a = max(max(shade, c * .8), fan * .5) * (1. - fogK(vDepth));
        gl_FragColor = vec4(col, a * uFade);
        #include <colorspace_fragment>
      }`,
  });
}

/** The sky: a still, overcast gradient whose horizon is exactly the page background. */
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: { uHorizon: { value: MIST }, uZenith: { value: new THREE.Color("#DCE3EC") } },
    vertexShader: /* glsl */ `
      varying vec3 vD;
      void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uHorizon; uniform vec3 uZenith; varying vec3 vD;
      void main() {
        float h = normalize(vD).y;
        vec3 c = mix(uHorizon, uZenith, smoothstep(.04, .75, h));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
}
