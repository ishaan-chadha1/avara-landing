import * as THREE from "three";

/** Half-height and inradius of the monolith, including its bevel. Shared with the geometry. */
export const PRISM = { half: 1.41, inradius: 0.67, round: 0.085 };

/**
 * Glass, traced. Each pixel refracts a ray into an ideal triangular prism, follows it through up to
 * four internal reflections, and reads either the room behind or a studio of softboxes and black
 * cards where it leaves. Every wavelength bends by its own amount, which is all dispersion is.
 */
export function prismMaterial(high: boolean) {
  return new THREE.ShaderMaterial({
    transparent: true,
    defines: { SAMPLES: high ? 5 : 4 },
    uniforms: {
      uRoom: { value: null as THREE.Texture | null },
      uIor: { value: 1.45 },
      uSpread: { value: 0.04 },
      uBlur: { value: high ? 2.2 : 1.5 },
      uInverse: { value: new THREE.Matrix4() },
      uViewProjection: { value: new THREE.Matrix4() },
      uPixel: { value: 0.001 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vP;
      void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uRoom; uniform float uIor; uniform float uSpread; uniform float uBlur; uniform float uPixel; uniform float uOpacity;
      uniform mat4 uInverse; uniform mat4 uViewProjection; uniform mat4 modelMatrix;
      varying vec3 vP;
      const float H = ${PRISM.half.toFixed(3)}; const float R = ${PRISM.inradius.toFixed(3)}; const float B = ${PRISM.round.toFixed(3)};

      float tri(vec2 p, float r) {
        const float k = 1.7320508; float s = r * k;
        p.x = abs(p.x) - s; p.y = p.y + r;
        if (p.x + k * p.y > 0.) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.;
        p.x -= clamp(p.x, -2. * s, 0.);
        return -length(p) * sign(p.y);
      }
      float sdf(vec3 p) {
        vec2 w = vec2(tri(vec2(p.x, -p.z), R - B), abs(p.y) - (H - B));
        return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - B;
      }
      vec3 normalAt(vec3 p) {
        vec2 e = vec2(.004, 0.);
        return normalize(vec3(sdf(p + e.xyy) - sdf(p - e.xyy), sdf(p + e.yxy) - sdf(p - e.yxy), sdf(p + e.yyx) - sdf(p - e.yyx)));
      }
      vec3 plane(int i) {
        if (i == 0) return vec3(0., 0., 1.);
        if (i == 1) return vec3(.8660254, 0., -.5);
        if (i == 2) return vec3(-.8660254, 0., -.5);
        return vec3(0., i == 3 ? 1. : -1., 0.);
      }
      float band(float v, float c, float w, float s) { return smoothstep(w + s, w, abs(v - c)); }
      vec3 studio(vec3 d) {
        float az = atan(d.x, d.z);
        vec3 c = mix(vec3(.36, .42, .51), vec3(.80, .85, .91), smoothstep(-.5, .6, d.y));
        c = mix(c, vec3(1.25), band(az, 1.25, .26, .05) * band(d.y, .1, .7, .15));
        c = mix(c, vec3(1.12), band(az, -.95, .16, .04) * band(d.y, .1, .7, .15));
        c = mix(c, vec3(.045, .06, .095), band(az, .55, .13, .05) * .92);
        c = mix(c, vec3(.07, .09, .135), band(az, -1.65, .2, .07) * .85);
        c = mix(c, vec3(1.2), smoothstep(.72, .86, d.y));
        return c;
      }
      vec3 outside(vec3 p, vec3 d) {
        vec3 wp = (modelMatrix * vec4(p, 1.)).xyz;
        vec3 wd = normalize(mat3(modelMatrix) * d);
        vec3 s = studio(wd);
        vec4 c = uViewProjection * vec4(wp + wd * 7., 1.);
        if (c.w <= 0.) return s;
        vec2 uv = c.xy / c.w * .5 + .5;
        vec2 e = smoothstep(vec2(-.02), vec2(.14), uv) * smoothstep(vec2(1.02), vec2(.86), uv);
        return mix(s, textureLod(uRoom, clamp(uv, 0., 1.), uBlur).rgb, e.x * e.y * .9);
      }
      float fresnel(float c, float ior) { float f = (ior - 1.) / (ior + 1.); f *= f; return f + (1. - f) * pow(max(1. - c, 0.), 5.); }
      vec3 trace(vec3 p, vec3 d, float ior) {
        vec3 sum = vec3(0.); float power = 1.; float path = 0.;
        for (int b = 0; b < 4; b++) {
          float t = 1e3; vec3 n = vec3(0., 1., 0.);
          for (int i = 0; i < 5; i++) {
            vec3 pn = plane(i); float den = dot(d, pn);
            if (den > 1e-4) {
              float q = ((i < 3 ? R : H) - dot(p, pn)) / den;
              if (q < t) { t = q; n = pn; }
            }
          }
          p += d * max(t, 0.); path += max(t, 0.);
          vec3 o = refract(d, -n, ior);
          if (dot(o, o) > .5) {
            float f = fresnel(dot(o, n), ior);
            sum += power * (1. - f) * outside(p, o) * exp(-path * vec3(.075, .042, .022));
            power *= f;
            if (power < .03) break;
          }
          d = reflect(d, n);
          p -= n * 1e-3;
        }
        return sum + power * vec3(.55, .62, .71) * exp(-path * vec3(.075, .042, .022));
      }
      void main() {
        vec3 eye = (uInverse * vec4(cameraPosition, 1.)).xyz;
        vec3 d = normalize(vP - eye);
        // The mesh is only a bounding shell; march to the true rounded surface and soften its outline.
        vec3 p = vP; vec3 nearest = vP; float far = length(vP - eye); float closest = 1e3; float s = 0.;
        float hit = max(4e-4, far * uPixel * .3);
        for (int i = 0; i < 30; i++) {
          s = sdf(p);
          float c0 = s / (far * uPixel);
          if (c0 < closest) { closest = c0; nearest = p; }
          if (s < hit || s > 1.) break;
          p += d * s; far += s;
        }
        float alpha = s < hit ? 1. : 1. - smoothstep(0., 1.4, closest);
        if (alpha < .01) discard;
        if (s >= hit) p = nearest;
        vec3 n = normalAt(p);
        p -= n * max(sdf(p), 0.);
        float c = clamp(dot(-d, n), 0., 1.);
        vec3 sum = vec3(0.), weight = vec3(0.);
        for (int i = 0; i < SAMPLES; i++) {
          float u = (float(i) + .5) / float(SAMPLES);
          vec3 w = max(vec3(0.), 1. - abs(u - vec3(.17, .5, .83)) * 3.);
          w += vec3(.0001);
          float ior = uIor + (u - .5) * uSpread * 1.6;
          sum += w * trace(p - n * 2e-3, refract(d, n, 1. / ior), ior);
          weight += w;
        }
        vec3 r = normalize(mat3(modelMatrix) * reflect(d, n));
        vec3 col = mix(sum / weight, studio(r), fresnel(c, uIor));
        gl_FragColor = vec4(col, alpha * uOpacity);
        #include <colorspace_fragment>
      }`,
  });
}
