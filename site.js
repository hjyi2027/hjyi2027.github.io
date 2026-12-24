// hyunjun yi — the tank: water, light and fish behind every page. it is optional:
// the pages read the same with it switched off.
//
// every page is seen from inside a dark aquarium. it is a small lit world, not a
// picture: a lamp hangs over the water, the ripples on the surface gather its
// light into moving lines that fall on the sand and on the backs of the fish, and
// the water between the eye and a thing takes its colour away with distance. a
// fish is a solid body built from its outline (heights and widths from nose to
// tail, fins on top), bent by a wave that runs from head to tail as it swims,
// with a dark back, a pale belly and a flank that mirrors the water round it.
// webgl 2, no library and no images. it stops while the tab is hidden, with
// reduced motion it draws one still frame, and without webgl or script the page
// keeps the water's colours.
(function () {
  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var host = document.createElement('div'), cv = document.createElement('canvas'), gl = null;
  host.className = 'tank'; host.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
  try { gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); } catch (e) {}
  if (!gl) return;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ── the water and the light ──
  // the tank: where the lamp hangs, where the sand and the surface lie, how thick the water is
  var TANK = `
const vec3 LAMP = vec3(1.5, 3.3, 3.4);
const float FLOOR = -1.75, SURF = 2.3, FOG = 0.27;
`;
  // what the eye sees along one line of sight with no fish in it
  var WATER = `
uniform vec2 uRes; uniform float uF, uT; uniform vec3 uCam;
const vec3 DEEP = vec3(0.008, 0.026, 0.036), MID = vec3(0.026, 0.105, 0.135), HIGH = vec3(0.07, 0.235, 0.27), SUN = vec3(0.66, 0.9, 0.86);
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y);
}
// caustics: the ripples on the surface gather the lamp's light into a moving net
// of bright lines. the net is the borders between wandering cells, bent by two
// sizes of swell, thin along the borders and brightest where they meet.
vec2 hh(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float caust(vec2 p) {
  p += 0.55 * vec2(n2(p * 0.55 + uT * 0.07), n2(p * 0.55 + 5.0 - uT * 0.06)) + 0.16 * vec2(n2(p * 2.1 - uT * 0.11), n2(p * 2.1 + 3.0 + uT * 0.09));
  vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), o = 0.5 + 0.44 * sin(uT * 0.8 + 6.2832 * hh(i + g)), r = g + o - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  d1 = sqrt(d1);
  float line = 1.0 - smoothstep(0.0, 0.3, sqrt(d2) - d1);
  return 0.12 + line * line * (0.35 + 2.4 * smoothstep(0.35, 0.85, d1)) + 0.5 * smoothstep(0.3, 0.9, d1);
}
float haze(float d) { return 1.0 - exp(-max(d - 0.4, 0.0) * FOG); }
vec3 water(vec2 fc, out float lit) {
  vec2 q = (fc - 0.5 * uRes) / uF;
  vec3 d = normalize(vec3(q, 1.0));
  // the body of the water: dark below the eye, paler toward the surface
  vec3 col = mix(DEEP, MID, smoothstep(-0.5, 0.12, d.y));
  col = mix(col, HIGH, smoothstep(0.05, 0.72, d.y));
  // the lamp: its glow in the water and the shafts that come down from the ripples
  vec2 v = q - (LAMP.xy - uCam.xy) / LAMP.z;
  float r = length(v), a = atan(v.x, -v.y);
  float glow = exp(-r * 1.5);
  float sh = n1(a * 5.0 + uT * 0.03) * 0.45 + n1(a * 14.0 - uT * 0.05 + 4.0) * 0.35 + n1(a * 37.0 + uT * 0.08) * 0.2;
  sh = smoothstep(0.3, 0.8, sh); sh *= 0.35 + 0.65 * sh;
  sh *= exp(-r * 0.7) * smoothstep(1.35, 0.25, abs(a));
  lit = glow * 0.8 + sh;
  col += SUN * (glow * 0.17 + sh * 0.26);
  // the sand
  if (d.y < -0.03) {
    float t = (FLOOR - uCam.y) / d.y; vec3 p = uCam + d * t;
    float spot = exp(-length(p.xz - LAMP.xz) * 0.16);
    float gr = n2(p.xz * 9.0) * 0.5 + n2(p.xz * 37.0) * 0.5;
    float dune = 0.86 + 0.14 * sin(p.x * 5.0 + 1.6 * n2(p.xz * 1.3) * 6.0 + p.z * 1.4);
    vec3 sand = vec3(0.42, 0.4, 0.34) * (0.72 + 0.28 * gr) * dune;
    sand *= vec3(0.045, 0.1, 0.11) + SUN * spot * (0.1 + 0.75 * caust(p.xz * 5.0) * (0.35 + 0.9 * n2(p.xz * 0.45 + uT * 0.03)));
    sand *= exp(-t * vec3(0.2, 0.045, 0.035));
    col = mix(sand, col, haze(t));
  }
  // the surface, seen from below
  if (d.y > 0.03) {
    float t = (SURF - uCam.y) / d.y; vec3 p = uCam + d * t;
    float spot = exp(-length(p.xz - LAMP.xz) * 0.4);
    float rip = n2(p.xz * 1.4 + uT * 0.2) * n2(p.xz * 3.3 - uT * 0.16);
    col += SUN * spot * (0.1 + 1.5 * rip * rip + 0.5 * rip) * exp(-t * 0.32);
  }
  return col;
}
// the lens: darker toward its corners, and a little noise so the dark water does not band
vec3 grade(vec3 c, vec2 fc) {
  vec2 u = fc / uRes - 0.5;
  c *= 1.0 - 0.9 * dot(u, u);
  return c + (h2(fc + fract(uT) * 61.0) - 0.5) / 180.0;
}
`;
  var HEAD = '#version 300 es\nprecision highp float;\n';
  var VS_FULL = HEAD + 'void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }';
  var FS_WATER = HEAD + TANK + WATER + 'out vec4 o; void main() { float lit; o = vec4(grade(water(gl_FragCoord.xy, lit), gl_FragCoord.xy), 1.0); }';

  // a body. aP is a point on it in body lengths (nose at x = 0.5), aM says what it
  // is: on the body, how far round from belly (-1) to back (1) and how far along;
  // on a fin, how near the edge and which ray. each fish brings where it is, how it
  // is turned, and how it is swimming.
  var VS_FISH = HEAD + `
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aM;
layout(location = 3) in vec4 iPos; layout(location = 4) in vec4 iRot; layout(location = 5) in vec4 iSw;
uniform vec4 uProj; uniform vec3 uCam; uniform float uRay;
out vec3 vN, vW, vO, vM; out float vTone;
void main() {
  vec3 p = aP, n = aN;
  if (uRay > 0.5) {
    // a ray flies: the wings lift and fall in a wave that runs out to the tips
    float z = abs(p.z) / 0.72, th = iRot.w - 1.5 * z, e = pow(z, 1.5);
    p.y += iSw.x * e * sin(th);
    float gs = iSw.x * (1.5 * sqrt(z) * sin(th) - 1.5 * e * cos(th)) / 0.72 * sign(p.z);
    n = vec3(n.x, n.y, n.z - gs * n.y);
  } else {
    // a fish swims: a wave runs from head to tail and grows as it goes; in a turn the body leans into it
    float s = 0.5 - p.x, env = 0.1 + 0.9 * s * s, th = iRot.w - 6.2832 * iSw.y * s, b = s - 0.3;
    p.z += iSw.x * env * sin(th) + iSw.z * b * b;
    float ds = iSw.x * (1.8 * s * sin(th) - 6.2832 * iSw.y * env * cos(th)) + 2.0 * iSw.z * b;
    n = vec3(n.x + ds * n.z, n.y, n.z);
  }
  float cy = cos(iRot.x), sy = sin(iRot.x), cp = cos(iRot.y), sp = sin(iRot.y), cr = cos(iRot.z), sr = sin(iRot.z);
  p = vec3(p.x, p.y * cr - p.z * sr, p.y * sr + p.z * cr); n = vec3(n.x, n.y * cr - n.z * sr, n.y * sr + n.z * cr);
  p = vec3(p.x * cp - p.y * sp, p.x * sp + p.y * cp, p.z); n = vec3(n.x * cp - n.y * sp, n.x * sp + n.y * cp, n.z);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy); n = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy);
  vW = iPos.xyz + p * iPos.w; vN = n; vO = aP; vM = aM; vTone = iSw.w;
  vec3 e = vW - uCam;
  gl_Position = vec4(e.x * uProj.x, e.y * uProj.y, uProj.z * e.z + uProj.w, e.z);
}`;
  var FS_FISH = HEAD + TANK + WATER + `
in vec3 vN, vW, vO, vM; in float vTone;
uniform vec3 uBack, uFlank, uBelly, uFin, uIris; uniform vec4 uEye, uLook;
out vec4 o;
void main() {
  vec3 V = normalize(uCam - vW), N = normalize(vN);
  if (vM.y > 0.5 && dot(N, V) < 0.0) N = -N;      // a fin has two faces
  vec3 L = normalize(LAMP - vW);
  float dist = length(vW - uCam), lit;
  vec3 bg = water(gl_FragCoord.xy, lit);
  // the light that reaches it: less far from the lamp and less far down
  float spot = exp(-length(vW.xz - LAMP.xz) * 0.15) * exp(-(SURF - vW.y) * 0.22);
  float c = caust(vW.xz * 5.0);
  vec3 amb = mix(vec3(0.05, 0.1, 0.115), vec3(0.3, 0.52, 0.54), pow(N.y * 0.5 + 0.5, 1.3));
  vec3 sun = SUN * spot * (smoothstep(-0.2, 0.85, N.y) * (0.35 + 1.1 * c) + 1.1 * clamp(dot(N, L) * 0.55 + 0.45, 0.0, 1.0));
  vec3 col;
  if (vM.y > 0.5) {
    // a fin: a membrane on rays, thinner toward its edge, and the water shows through it
    col = uFin * (0.9 + 0.1 * sin(vM.z * 70.0) * (1.0 - smoothstep(0.01, 0.04, fwidth(vM.z)))) * (amb + sun * 0.7);
    col = mix(col, bg, 0.1 + 0.45 * vM.x);
  } else {
    float s = vM.z, v = vM.x;
    float fine = 1.0 - smoothstep(0.004, 0.014, fwidth(s));
    vec3 alb = mix(uBelly, uFlank, smoothstep(uLook.w - 0.3, uLook.w, v));
    alb = mix(alb, uBack, smoothstep(0.08, 0.7, v));
    if (uLook.y > 0.5 && uLook.y < 1.5) {
      // golden trevally: dark bars, broad and narrow by turns
      float k = s * 7.0 + 0.15, w = mod(floor(k), 2.0) < 0.5 ? 0.12 : 0.05;
      alb *= 1.0 - 0.8 * smoothstep(w, w - 0.04, abs(fract(k) - 0.5)) * smoothstep(-0.9, -0.3, v) * step(0.13, s) * step(s, 0.93);
    } else if (uLook.y > 1.5 && uLook.y < 2.5) {
      // batfish: one dark band through the eye and one behind the gill
      alb *= 1.0 - 0.7 * min(1.0, smoothstep(0.045, 0.012, abs(s - 0.1)) + smoothstep(0.06, 0.02, abs(s - 0.31)));
    } else if (uLook.y > 2.5 && uLook.y < 3.5) {
      // barracuda: chevrons along the upper flank
      alb *= 1.0 - 0.4 * smoothstep(0.22, 0.08, abs(fract(s * 20.0 - abs(v - 0.25) * 0.9) - 0.5)) * smoothstep(-0.15, 0.25, v) * step(0.2, s);
    } else if (uLook.y > 3.5) {
      // manta: pale marks on the shoulders, a darker rim under the wings
      alb = mix(alb, vec3(0.5), step(0.0, v) * smoothstep(0.13, 0.05, abs(s - 0.33)) * smoothstep(0.05, 0.12, abs(vO.z)) * smoothstep(0.36, 0.22, abs(vO.z)) * 0.8);
      alb *= 1.0 - 0.6 * step(v, 0.0) * smoothstep(0.45, 0.7, abs(vO.z));
    }
    // skin is never one even colour
    alb *= 0.9 + 0.2 * n2(vec2(s * 34.0, v * 7.0) + vO.z * 40.0);
    // scales: each one a slightly different mirror
    float cell = 0.5;
    if (uLook.z > 0.0) {
      vec2 g = vec2(s * uLook.z, (v * 0.5 + 0.5) * uLook.z * 0.3);
      g.x += 0.5 * mod(floor(g.y), 2.0);
      cell = mix(0.5, h2(floor(g)), fine);
      alb *= 1.0 - 0.07 * fine * smoothstep(0.25, 0.5, length(fract(g) - 0.5));
    }
    // the edge of the gill cover
    alb *= 1.0 - 0.3 * fine * smoothstep(0.012, 0.003, abs(s - uEye.w + 1.4 * vO.y * vO.y)) * step(abs(v), 0.9);
    col = alb * (amb + sun) * 1.2;
    // wet skin: the lamp slides along the back
    col += SUN * spot * 0.22 * pow(max(dot(N, normalize(L + V)), 0.0), 26.0);
    // silver: the flank shows the water round it, and the lamp when it leans
    vec3 R = reflect(-V, N);
    vec3 env = mix(DEEP, MID * 1.6, smoothstep(-0.7, 0.05, R.y));
    env = mix(env, HIGH * 2.2 + SUN * spot * (0.2 + 0.6 * c), smoothstep(0.05, 0.9, R.y));
    env += SUN * spot * 1.4 * pow(max(dot(R, L), 0.0), 14.0);
    float m = uLook.x * smoothstep(0.9, 0.15, v) * (0.8 + 0.4 * cell);
    col = mix(col, env * (0.55 + 0.6 * uFlank), clamp(m, 0.0, 1.0) * 0.5);
    if (uEye.z > 0.0) {
      vec2 e = (vO.xy - uEye.xy) / uEye.z; float de = length(e);
      if (de < 1.0) {
        vec3 ec = mix(vec3(0.004, 0.006, 0.008), uIris * (amb * 0.9 + sun * 0.3), smoothstep(0.56, 0.68, de));
        ec *= 1.0 - 0.75 * smoothstep(0.8, 1.0, de);
        ec += SUN * spot * 0.5 * smoothstep(0.16, 0.05, length(e - vec2(0.2, 0.3)));
        col = mix(col, ec, smoothstep(1.0, 0.9, de));
      }
    }
  }
  // the water in between: it takes the red first, then everything
  col *= vTone * exp(-dist * vec3(0.2, 0.045, 0.035));
  col = mix(col, bg, haze(dist));
  o = vec4(grade(col, gl_FragCoord.xy), 1.0);
}`;
  // what hangs in the water, and the thread of bubbles at the back. nothing is
  // kept for them: where each one is follows from the time alone.
  var VS_MOTE = HEAD + TANK + `
layout(location = 0) in vec4 aS; layout(location = 1) in float aK;
uniform vec4 uProj; uniform vec3 uCam; uniform float uT, uF;
out float vA, vK;
void main() {
  vec3 w; float rad;
  if (aK > 0.5) {
    float y = fract(aS.y + uT * (0.045 + 0.035 * aS.w));
    w = vec3(2.0 + 0.05 * sin(y * 38.0 + aS.x * 6.28) + 0.02 * sin(uT * 0.8 + aS.x * 20.0), FLOOR + y * (SURF - FLOOR), 3.8 + (aS.z - 0.5) * 0.3);
    rad = (0.005 + 0.009 * aS.w) * (0.6 + 0.7 * y); vA = 0.6;
  } else {
    vec3 b = fract(vec3(aS.x - uT * 0.0016 * (1.0 + aS.w), aS.y - uT * 0.0022 + 0.012 * sin(uT * 0.3 + aS.w * 40.0), aS.z));
    w = vec3((b.x - 0.5) * 8.0, FLOOR + b.y * (SURF - FLOOR), 0.3 + b.z * 4.8);
    rad = 0.0014 + 0.0022 * aS.w; vA = 0.45 + 0.55 * sin(uT * 0.6 + aS.w * 50.0);
  }
  vec3 e = w - uCam;
  gl_Position = vec4(e.x * uProj.x, e.y * uProj.y, uProj.z * e.z + uProj.w, e.z);
  float px = 2.0 * rad * uF / max(e.z, 0.05);
  // close to the lens a mote is out of focus: a wide, faint disc
  float soft = aK > 0.5 ? 0.0 : max(0.0, 1.2 - e.z) * 0.03 * uF;
  float sz = clamp(px + soft, 1.6, 72.0);
  gl_PointSize = sz;
  vA *= clamp(px * px / (sz * sz) * 5.0, 0.05, 1.0) * exp(-max(e.z - 0.4, 0.0) * FOG);
  vK = aK;
}`;
  var FS_MOTE = HEAD + TANK + WATER + `
in float vA, vK; out vec4 o;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0, lit, a;
  water(gl_FragCoord.xy, lit);
  if (vK > 0.5) a = smoothstep(1.0, 0.86, r) * (0.18 + 0.82 * smoothstep(0.5, 0.92, r)) + 0.7 * smoothstep(0.3, 0.1, length(gl_PointCoord - vec2(0.36, 0.34)) * 2.0);
  else a = smoothstep(1.0, 0.25, r);
  o = vec4(SUN * (0.2 + 1.7 * lit) * a * vA * (vK > 0.5 ? 0.5 : 0.3), 0.0);
}`;
  // what passes against the lens is drawn small on its own sheet and laid over, out of focus
  var FS_LENS = HEAD + `
uniform sampler2D uTex; uniform vec2 uRes, uPx; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; vec4 s = texture(uTex, uv) * 0.16;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472 + 0.3; vec2 d = vec2(cos(a), sin(a));
    s += texture(uTex, uv + d * uPx * 1.5) * 0.09 + texture(uTex, uv + vec2(-d.y, d.x) * uPx * 3.1) * 0.05;
  }
  o = s;
}`;

  function program(vs, fs) {
    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var p = gl.createProgram(), u = {}, i, n;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    for (i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { var info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p: p, u: u };
  }
  var P;
  try { P = { water: program(VS_FULL, FS_WATER), fish: program(VS_FISH, FS_FISH), mote: program(VS_MOTE, FS_MOTE), lens: program(VS_FULL, FS_LENS) }; }
  catch (e) { if (window.console) console.warn('tank: ' + e.message); return; }
  document.body.insertBefore(host, document.body.firstChild);

  // ── the fish ──
  // top and bot are the half-heights of the body at eleven stations from nose to
  // tail root, in body lengths; wide is its half-width. tail: upper lobe length and
  // rise, lower lobe length and drop, how far back the notch sits. fins: side (-1
  // back, 1 belly), from, to, where the tip stands, height. pect: station, length,
  // rest angle. wing: the same as a fin, but one on each flank. eye: station, how
  // high, size, and where the gill cover ends. look: how much of a mirror the flank
  // is, which markings, scales to a body length, where the belly's white stops.
  var KIND = {
    // a sardine, for the schools
    shiner: {
      len: 0.1, wide: 0.052, amp: 0.085, wave: 1.05, beat: 3.2, fine: 14,
      top: [0, 0.05, 0.075, 0.09, 0.095, 0.092, 0.082, 0.066, 0.048, 0.032, 0.022],
      bot: [0, 0.055, 0.09, 0.108, 0.112, 0.105, 0.09, 0.07, 0.05, 0.032, 0.022],
      tail: [0.25, 0.14, 0.25, 0.14, 0.4],
      fins: [[-1, 0.42, 0.58, 0.5, 0.07], [1, 0.64, 0.78, 0.7, 0.05]],
      pect: [0.27, 0.12, 0.7], eye: [0.085, 0.2, 0.026, 0.2],
      back: [0.05, 0.12, 0.16], flank: [0.7, 0.77, 0.8], belly: [0.86, 0.88, 0.88], fin: [0.3, 0.37, 0.4], iris: [0.8, 0.82, 0.8], look: [0.9, 0, 40, -0.3]
    },
    // a trevally: a deep silver body, sickle fins and a hard fork of a tail
    jack: {
      len: 0.3, wide: 0.06, amp: 0.06, wave: 0.9, beat: 1.7,
      top: [0, 0.085, 0.135, 0.165, 0.178, 0.172, 0.15, 0.115, 0.075, 0.04, 0.02],
      bot: [0, 0.06, 0.11, 0.142, 0.156, 0.152, 0.132, 0.1, 0.064, 0.034, 0.02],
      tail: [0.33, 0.22, 0.33, 0.22, 0.24],
      fins: [[-1, 0.3, 0.45, 0.38, 0.04], [-1, 0.47, 0.94, 0.55, 0.07], [1, 0.52, 0.94, 0.59, 0.06]],
      pect: [0.27, 0.2, 0.3], eye: [0.09, 0.3, 0.022, 0.21],
      back: [0.07, 0.11, 0.13], flank: [0.64, 0.7, 0.72], belly: [0.82, 0.84, 0.83], fin: [0.09, 0.12, 0.13], iris: [0.75, 0.74, 0.62], look: [0.8, 0, 90, -0.3]
    },
    // the one warm thing in the tank: a golden trevally
    gold: {
      len: 0.27, wide: 0.06, amp: 0.06, wave: 0.9, beat: 1.8, like: 'jack',
      back: [0.55, 0.3, 0.04], flank: [1.0, 0.68, 0.12], belly: [1.0, 0.82, 0.36], fin: [0.95, 0.6, 0.1], iris: [0.9, 0.8, 0.4], look: [0.3, 1, 90, -0.4]
    },
    // a batfish: a tall grey disc between two long fins
    bat: {
      len: 0.23, wide: 0.042, amp: 0.045, wave: 0.8, beat: 1.25, nose: 0.5,
      top: [0, 0.13, 0.215, 0.265, 0.29, 0.29, 0.265, 0.215, 0.145, 0.075, 0.034],
      bot: [0, 0.1, 0.19, 0.25, 0.285, 0.29, 0.265, 0.21, 0.14, 0.07, 0.034],
      tail: [0.24, 0.15, 0.24, 0.15, 0.78],
      fins: [[-1, 0.24, 0.93, 0.76, 0.2], [1, 0.44, 0.93, 0.8, 0.2], [1, 0.3, 0.38, 0.46, 0.13]],
      pect: [0.3, 0.13, 0.5], eye: [0.1, 0.36, 0.024, 0.24],
      back: [0.16, 0.17, 0.16], flank: [0.5, 0.51, 0.48], belly: [0.46, 0.47, 0.44], fin: [0.07, 0.08, 0.08], iris: [0.7, 0.66, 0.5], look: [0.3, 2, 110, -0.6]
    },
    // a barracuda: a long bar of silver
    cuda: {
      len: 0.5, wide: 0.05, amp: 0.055, wave: 1.25, beat: 1.2, nose: 0.9,
      top: [0, 0.026, 0.042, 0.052, 0.058, 0.06, 0.059, 0.055, 0.048, 0.037, 0.026],
      bot: [0, 0.032, 0.052, 0.063, 0.068, 0.069, 0.066, 0.06, 0.05, 0.037, 0.026],
      tail: [0.17, 0.1, 0.17, 0.1, 0.45],
      fins: [[-1, 0.36, 0.44, 0.43, 0.04], [-1, 0.72, 0.82, 0.8, 0.05], [1, 0.73, 0.83, 0.81, 0.046], [1, 0.44, 0.5, 0.5, 0.034]],
      pect: [0.2, 0.065, 0.8], eye: [0.1, 0.25, 0.012, 0.18],
      back: [0.07, 0.11, 0.12], flank: [0.68, 0.74, 0.76], belly: [0.86, 0.88, 0.87], fin: [0.1, 0.13, 0.14], iris: [0.8, 0.8, 0.7], look: [0.85, 3, 120, -0.3]
    },
    shark: {
      len: 1.5, wide: 0.085, amp: 0.07, wave: 0.8, beat: 0.5, fine: 0, nose: 0.5,
      top: [0, 0.048, 0.074, 0.09, 0.097, 0.095, 0.085, 0.07, 0.052, 0.034, 0.02],
      bot: [0, 0.03, 0.06, 0.082, 0.092, 0.09, 0.078, 0.062, 0.044, 0.03, 0.018],
      tail: [0.28, 0.23, 0.13, 0.085, 0.34],
      fins: [[-1, 0.3, 0.47, 0.455, 0.14], [-1, 0.74, 0.8, 0.8, 0.04], [1, 0.58, 0.66, 0.66, 0.05], [1, 0.76, 0.82, 0.82, 0.036]],
      wing: [0.24, 0.37, 0.45, 0.2], pect: null, eye: [0.07, 0.25, 0.007, 9],
      back: [0.2, 0.22, 0.23], flank: [0.3, 0.32, 0.33], belly: [0.8, 0.82, 0.8], fin: [0.17, 0.19, 0.2], iris: [0.3, 0.3, 0.28], look: [0.04, 0, 0, -0.25]
    },
    ray: { len: 1.0, amp: 0.3, wave: 0, beat: 0.3, ray: 1, eye: [0, 0, 0, 9],
      back: [0.035, 0.045, 0.055], flank: [0.05, 0.06, 0.07], belly: [0.8, 0.82, 0.8], fin: [0.04, 0.05, 0.06], iris: [0, 0, 0], look: [0.04, 4, 0, -0.2] }
  };
  Object.keys(KIND).forEach(function (k) {
    var K = KIND[k], Q = K.like && KIND[K.like];
    if (Q) ['top', 'bot', 'tail', 'fins', 'pect', 'eye'].forEach(function (f) { K[f] = Q[f]; });
  });

  // ── building a body ──
  // the profile at s, eased between its eleven stations
  function ease(a, s) {
    var u = clamp(s, 0, 1) * 10, i = Math.min(9, u | 0), t = u - i, p0 = a[Math.max(0, i - 1)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(10, i + 2)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  }
  function build(K) {
    var V = [], I = [];
    function vert(x, y, z, a, b, c) { V.push(x, y, z, 0, 0, 0, a, b, c); return V.length / 9 - 1; }
    // a ribbon of n pairs of points, each pair after the last
    function strip(base, n) { for (var j = 0; j < n; j++) { var a = base + j * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    var i, j;
    if (K.ray) {
      // a manta, from above: where its leading and trailing edges run out to the wingtip, and how thick it is between them
      var NV = 16, NC = 10, sh;
      var le = function (v) { return 0.4 - 0.53 * Math.pow(v, 1.45); }, te = function (v) { return -0.5 + 0.345 * Math.pow(v, 0.85); };
      for (sh = 1; sh >= -1; sh -= 2) {
        var base = V.length / 9;
        for (i = -NV; i <= NV; i++) {
          var v = Math.abs(i / NV), a = le(v), b = te(v);
          for (j = 0; j <= NC; j++) {
            var c = 0.5 - 0.5 * Math.cos(Math.PI * j / NC), x = a + (b - a) * c;
            var th = (0.085 * Math.exp(-v * v / 0.045) + 0.022 * (1 - v)) * Math.pow(4 * c * (1 - c), 0.6) * (1.2 - 0.45 * c);
            vert(x, sh > 0 ? th * 0.62 : -th * 0.38, i / NV * 0.72, sh, 0, 0.5 - x);
          }
        }
        for (i = 0; i < NV * 2; i++) for (j = 0; j < NC; j++) { var p = base + i * (NC + 1) + j; I.push(p, p + NC + 1, p + 1, p + 1, p + NC + 1, p + NC + 2); }
      }
      // the two lobes beside the mouth, and the tail
      [-1, 1].forEach(function (sd) {
        var x0 = le(0.18) - 0.02, z = sd * 0.1, b0 = vert(x0, 0.012, z, 0, 1, 0.2); vert(x0, -0.03, z, 0, 1, 0.8);
        vert(x0 + 0.06, 0.004, z * 0.92, 0.3, 1, 0.2); vert(x0 + 0.06, -0.03, z * 0.92, 0.3, 1, 0.8);
        vert(x0 + 0.115, -0.012, z * 0.8, 0.6, 1, 0.2); vert(x0 + 0.115, -0.03, z * 0.8, 0.6, 1, 0.8);
        strip(b0, 2);
      });
      var t0 = vert(-0.47, 0.006, 0, 0, 1, 0.5); vert(-0.47, -0.006, 0, 0, 1, 0.5);
      vert(-0.8, 0.003, 0, 0.2, 1, 0.5); vert(-0.8, -0.003, 0, 0.2, 1, 0.5); vert(-1.1, 0.001, 0, 0.5, 1, 0.5); vert(-1.1, -0.001, 0, 0.5, 1, 0.5);
      strip(t0, 2);
      K.eyeAt = K.eye;
    } else {
      var NS = K.fine || 30, NR = K.fine ? 8 : 16, nose = K.nose || 0.62, deep = 0;
      var hgt = function (a, s) { return s < 0.1 ? ease(a, 0.1) * Math.pow(s / 0.1, nose) : Math.max(0, ease(a, s)); };
      var top = function (s) { return hgt(K.top, s); }, bot = function (s) { return hgt(K.bot, s); };
      for (i = 0; i <= 10; i++) deep = Math.max(deep, K.top[i] + K.bot[i]);
      var wid = function (s) { return K.wide * Math.pow((top(s) + bot(s)) / deep, 0.8) * (1 - 0.3 * s * s); };
      for (i = 0; i <= NS; i++) {
        var s = i / NS; s = 0.6 * s + 0.4 * s * s * (3 - 2 * s);
        var ht = top(s), hb = bot(s), w = wid(s);
        for (j = 0; j < NR; j++) { var an = j / NR * 6.2832, sn = Math.sin(an); vert(0.5 - s, sn * (sn > 0 ? ht : hb), Math.cos(an) * w, sn, 0, s); }
      }
      for (i = 0; i < NS; i++) for (j = 0; j < NR; j++) { var p0 = i * NR + j, q0 = i * NR + (j + 1) % NR; I.push(p0, p0 + NR, q0, q0, p0 + NR, q0 + NR); }
      // a fin stands on a line along the body, rises fast to its tip and falls away behind it; the tip leans back
      var fin = function (from, to, tip, h, rooty, rootz, uy, uz) {
        var M = 9, base = V.length / 9, pk = Math.min(0.94, (tip - from) / (to - from)), k;
        for (k = 0; k <= M; k++) {
          var u = k / M, st = from + (to - from) * u, t = (u - pk) / (1 - pk);
          var e = h * (u < pk ? Math.pow(Math.sin(1.5708 * u / pk), 0.8) : 0.84 * Math.pow(1 - t, 1.7) + 0.16 * (1 - t));
          var ry = rooty(st), rz = rootz(st);
          vert(0.5 - st, ry, rz, 0, 1, u); vert(0.5 - st - e * 0.55, ry + uy * e, rz + uz * e, 1, 1, u);
        }
        strip(base, M);
      };
      var zero = function () { return 0; };
      K.fins.forEach(function (f) {
        if (f[0] < 0) fin(f[1], f[2], f[3], f[4], function (st) { return top(st) * 0.9; }, zero, 1, 0);
        else fin(f[1], f[2], f[3], f[4], function (st) { return -bot(st) * 0.9; }, zero, -1, 0);
      });
      if (K.wing) [-1, 1].forEach(function (sd) {
        fin(K.wing[0], K.wing[1], K.wing[2], K.wing[3], function (st) { return -bot(st) * 0.5; }, function (st) { return sd * wid(st) * 0.85; }, -0.32, sd * 0.95);
      });
      // the tail: out along the upper lobe, round its tip, into the notch, and back along the lower lobe
      var tl = K.tail, r0 = top(1), r1 = bot(1), C = vert(0.5 - 0.95, 0, 0, 0, 1, 0.5), prev = -1, M2 = 6, ns = 1 + Math.min(tl[0], tl[2]) * tl[4], q;
      var out = function (st, y) { var id = vert(0.5 - st, y, 0, 1, 1, Math.atan2(y, st - 0.9) / 3 + 0.5); if (prev >= 0) I.push(C, prev, id); prev = id; };
      for (i = 0; i <= M2; i++) { q = i / M2; out(1 + tl[0] * q, r0 + (tl[1] - r0) * Math.pow(q, 0.8)); }
      for (i = 1; i <= M2; i++) { q = i / M2; out(1 + tl[0] + (ns - 1 - tl[0]) * q, tl[1] * Math.pow(1 - q, 1.5)); }
      for (i = 1; i <= M2; i++) { q = i / M2; out(ns + (1 + tl[2] - ns) * q, -tl[3] * Math.pow(q, 1.5)); }
      for (i = 1; i <= M2; i++) { q = i / M2; out(1 + tl[2] * (1 - q), -(r1 + (tl[3] - r1) * Math.pow(1 - q, 0.8))); }
      // the fins behind the gills: a leaf on each flank, held back and a little out
      if (K.pect) [-1, 1].forEach(function (sd) {
        var st = K.pect[0], L = K.pect[1], ang = K.pect[2], base = V.length / 9, k;
        var dx = -Math.cos(ang), dy = -Math.sin(ang) * 0.85, dz = sd * 0.5, dl = Math.sqrt(dx * dx + dy * dy + dz * dz), wl = Math.sqrt(dx * dx + dy * dy);
        for (k = 0; k <= 5; k++) {
          var u = k / 5, hw = L * 0.2 * Math.sin(Math.PI * Math.pow(u, 0.7)) + 0.003;
          var cx = 0.5 - st + dx / dl * L * u, cy = -bot(st) * 0.25 + dy / dl * L * u, cz = sd * wid(st) * 0.9 + dz / dl * L * u;
          vert(cx - dy / wl * hw, cy + dx / wl * hw, cz, u, 1, 0.3); vert(cx + dy / wl * hw, cy - dx / wl * hw, cz, u, 1, 0.7);
        }
        strip(base, 5);
      });
      // where the eye sits, and where the gill cover ends, for the shader
      K.eyeAt = [0.5 - K.eye[0], top(K.eye[0]) * K.eye[1], K.eye[2], K.eye[3]];
    }
    // every point's normal is the mean of the faces round it, turned to face out
    var n = V.length / 9, a0, a1, a2;
    for (i = 0; i < I.length; i += 3) {
      a0 = I[i] * 9; a1 = I[i + 1] * 9; a2 = I[i + 2] * 9;
      var ux = V[a1] - V[a0], uy = V[a1 + 1] - V[a0 + 1], uz = V[a1 + 2] - V[a0 + 2], vx = V[a2] - V[a0], vy = V[a2 + 1] - V[a0 + 1], vz = V[a2 + 2] - V[a0 + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      [a0, a1, a2].forEach(function (o) { V[o + 3] += nx; V[o + 4] += ny; V[o + 5] += nz; });
    }
    for (i = 0; i < n; i++) {
      var o = i * 9, l = Math.sqrt(V[o + 3] * V[o + 3] + V[o + 4] * V[o + 4] + V[o + 5] * V[o + 5]) || 1;
      var flip = V[o + 7] < 0.5 && (K.ray ? V[o + 4] * V[o + 6] < 0 : V[o + 4] * V[o + 1] + V[o + 5] * V[o + 2] < 0) ? -1 : 1;
      V[o + 3] *= flip / l; V[o + 4] *= flip / l; V[o + 5] *= flip / l;
    }
    // the nose is one point: its normals open like a cone
    if (!K.ray) for (i = 0; i < (K.fine ? 8 : 16); i++) { var an2 = i / (K.fine ? 8 : 16) * 6.2832; V[i * 9 + 3] = 0.75; V[i * 9 + 4] = 0.66 * Math.sin(an2); V[i * 9 + 5] = 0.66 * Math.cos(an2); }
    K.vao = gl.createVertexArray(); gl.bindVertexArray(K.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    for (i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    K.cap = 0; K.n = 0; K.ni = I.length; K.ib = gl.createBuffer();
  }
  // room for every fish of a kind: where it is, how it is turned, how it swims
  function room(K, cap) {
    K.cap = cap; K.inst = new Float32Array(cap * 12);
    gl.bindVertexArray(K.vao); gl.bindBuffer(gl.ARRAY_BUFFER, K.ib); gl.bufferData(gl.ARRAY_BUFFER, K.inst.byteLength, gl.DYNAMIC_DRAW);
    for (var i = 0; i < 3; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(3 + i, 1); }
  }
  var kinds = Object.keys(KIND).map(function (k) { build(KIND[k]); return KIND[k]; });

  // ── the eye ──
  var W = 0, H = 0, F = 1, cw = 2, ch = 2, fw = 2, fh = 2, coarse = 1, camx = 0, camy = 0, ptx = 0, pty = 0, scrollSink = 0, T = 0;
  var sheet = gl.createFramebuffer(), sheetTex = gl.createTexture(), sheetDepth = gl.createRenderbuffer(), none = gl.createVertexArray();
  function size() {
    W = window.innerWidth; H = window.innerHeight; F = H * 0.95;
    // a pixel budget: a very large or very sharp screen is drawn a little coarser, not slower
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.6e6 / (W * H))) * coarse;
    cw = cv.width = Math.max(2, Math.round(W * dpr)); ch = cv.height = Math.max(2, Math.round(H * dpr));
    fw = Math.max(2, Math.round(W * 0.2)); fh = Math.max(2, Math.round(H * 0.2));
    gl.bindTexture(gl.TEXTURE_2D, sheetTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, sheetDepth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, fw, fh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheet);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheetTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, sheetDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // half the width of the view at depth z
  function half(z) { return W / 2 / F * z; }

  // ── who is in the tank ──
  // a swimmer steers toward a point, usually one beyond the far side of the view, so
  // it swims past, turns out of sight and comes back at another depth. its band is
  // the water it keeps to: nearest, farthest, and how low and high in the view.
  var swimmers = [], bodies = [], phone = Math.min(window.innerWidth, window.innerHeight) < 600;
  function swimmer(K, band, o) {
    var s = { K: K, band: band, len: K.len * rnd(0.86, 1.14), cruise: o.v, v: o.v, turn: o.turn || 0.7, out: o.out || 0.5,
      side: Math.random() < 0.5 ? -1 : 1, yaw: 0, yawv: 0, pitch: 0, phase: rnd(0, 6), seed: rnd(0, 6), clock: rnd(0, 20), wait: 0, bold: o.bold || 0, tone: (o.tone || 1) * rnd(0.88, 1.08) };
    s.z = rnd(band[0], band[1]); s.y = rnd(band[2], band[3]) * 0.5 * s.z; s.x = rnd(-1, 1) * half(s.z) * 1.2;
    s.yaw = s.side > 0 ? Math.PI : 0;
    aim(s); swimmers.push(s); return s;
  }
  function aim(s) {
    var b = s.band; s.tz = rnd(b[0], b[1]); s.ty = rnd(b[2], b[3]) * 0.5 * s.tz;
    var hw = half(s.tz);
    s.side = -s.side;
    s.tx = Math.random() < 0.22 ? rnd(-0.6, 0.6) * hw : s.side * (hw + s.out + rnd(0, 0.5));
    // now and then it comes for the eye and leaves past one shoulder
    if (s.bold && Math.random() < s.bold) { s.tz = rnd(0.85, 1.15); s.ty = rnd(-0.3, 0.15) * s.tz; s.tx = s.side * (half(s.tz) + s.out * 0.5 + 0.25); }
    s.wait = 45;
  }
  function swim(s, dt) {
    var dx = s.tx - s.x, dz = s.tz - s.z, d = Math.atan2(-dz, dx) - s.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    // to turn back the way it came it goes round the far side, not through the eye
    if (Math.abs(d) > 2.2) d = (Math.cos(s.yaw) > 0 ? -1 : 1) * Math.abs(d);
    s.yawv += (clamp(d * 1.3, -s.turn, s.turn) - s.yawv) * Math.min(1, dt * 2.2);
    s.yaw += s.yawv * dt;
    s.pitch += (clamp((s.ty - s.y) * 0.6, -0.2, 0.2) - s.pitch) * Math.min(1, dt * 1.1);
    s.clock += dt;
    // burst and coast
    s.v += (s.cruise * (1 + 0.28 * Math.sin(s.clock * 0.7 + s.seed)) - s.v) * Math.min(1, dt * 1.5);
    s.x += Math.cos(s.yaw) * s.v * dt; s.z -= Math.sin(s.yaw) * s.v * dt; s.y += s.pitch * s.v * dt;
    if (s.z < 0.8) s.z = 0.8;
    s.phase += dt * 6.2832 * (s.K.beat * (0.5 + 0.5 * s.v / s.cruise) + Math.abs(s.yawv) * 0.5);
    s.wait -= dt;
    if (dx * dx + dz * dz < 0.12 || s.wait < 0) aim(s);
  }
  // a school follows its leader's wake: each fish swims the path the leader swam, a
  // little behind and to one side, so a turn runs down the school like a wave
  var STEP = 0.03, HN = 96;
  function school(K, n, band, o) {
    var L = swimmer(K, band, o), i;
    L.hx = new Float32Array(HN); L.hy = new Float32Array(HN); L.hz = new Float32Array(HN); L.head = 0; L.frac = 0; L.kids = [];
    for (i = 0; i < HN * 3; i++) { swim(L, STEP / L.v); push(L); }
    for (i = 0; i < n; i++) {
      var k = { K: K, len: K.len * rnd(0.8, 1.15), lag: Math.pow(Math.random(), 0.8) * o.long, lat: rnd(-1, 1) * o.wide, up: rnd(-1, 1) * o.tall,
        seed: rnd(0, 6), phase: rnd(0, 6), tone: L.tone * rnd(0.82, 1.1), x: 0, y: 0, z: 1, yaw: 0, yawv: 0, pitch: 0 };
      L.kids.push(k); bodies.push(k);
    }
    return L;
  }
  function push(L) { L.head = (L.head + 1) % HN; L.hx[L.head] = L.x; L.hy[L.head] = L.y; L.hz[L.head] = L.z; }
  var sp = [0, 0, 0];
  function wake(L, d) {
    // the point d behind the leader along its own path
    var u = (d - L.frac) / STEP;
    if (u <= 0) { var a = L.head, t = L.frac > 1e-6 ? d / L.frac : 0; sp[0] = L.x + (L.hx[a] - L.x) * t; sp[1] = L.y + (L.hy[a] - L.y) * t; sp[2] = L.z + (L.hz[a] - L.z) * t; return; }
    if (u > HN - 2) u = HN - 2;
    var i = u | 0, r = u - i, p = (L.head - i + HN * 4) % HN, q = (p - 1 + HN) % HN;
    sp[0] = L.hx[p] + (L.hx[q] - L.hx[p]) * r; sp[1] = L.hy[p] + (L.hy[q] - L.hy[p]) * r; sp[2] = L.hz[p] + (L.hz[q] - L.hz[p]) * r;
  }
  function follow(L, dt) {
    var px = L.x, pz = L.z, py = L.y;
    swim(L, dt);
    L.frac += Math.sqrt((L.x - px) * (L.x - px) + (L.z - pz) * (L.z - pz) + (L.y - py) * (L.y - py));
    while (L.frac >= STEP) { L.frac -= STEP; push(L); }
    for (var i = 0; i < L.kids.length; i++) {
      var k = L.kids[i], lat = k.lat + Math.sin(T * 0.6 + k.seed) * 0.02;
      wake(L, k.lag + 0.05); var ax = sp[0], ay = sp[1], az = sp[2];
      wake(L, k.lag);
      var yaw = Math.atan2(-(sp[2] - az), sp[0] - ax), dd = Math.sqrt((sp[0] - ax) * (sp[0] - ax) + (sp[2] - az) * (sp[2] - az)) || 1e-6;
      k.x = sp[0] + Math.sin(yaw) * lat; k.z = Math.max(0.8, sp[2] + Math.cos(yaw) * lat); k.y = sp[1] + k.up + Math.sin(T * 0.45 + k.seed * 2) * 0.012;
      var dy = Math.atan2(Math.sin(yaw - k.yaw), Math.cos(yaw - k.yaw));
      k.yawv += (clamp(dy / Math.max(dt, 1e-3), -1.5, 1.5) - k.yawv) * Math.min(1, dt * 3);
      k.yaw = yaw; k.pitch = clamp((sp[1] - ay) / dd, -0.3, 0.3);
      k.phase += dt * 6.2832 * (k.K.beat * (0.5 + 0.5 * L.v / L.cruise) + Math.abs(L.yawv) * 0.6);
    }
  }
  // a pass: something crosses right in front of the eye, large, dim and out of focus
  var pass = { live: false, wait: rnd(3, 7), kids: [] };
  function startPass() {
    var kinds = [KIND.shiner, KIND.shiner, KIND.jack, KIND.bat, KIND.cuda], K = kinds[(Math.random() * kinds.length) | 0];
    var dir = Math.random() < 0.5 ? 1 : -1, z = rnd(0.42, 0.72), n = K === KIND.shiner ? 3 + ((Math.random() * 4) | 0) : 1, i;
    pass.kids.length = 0;
    for (i = 0; i < n; i++) {
      pass.kids.push({ K: K, len: K.len * rnd(0.9, 1.1), x: -dir * (half(z) + K.len * 1.3 + i * rnd(0.04, 0.1)), y: rnd(-0.26, 0.2) + (n > 1 ? rnd(-0.06, 0.06) : 0),
        z: z + rnd(-0.05, 0.08) * (n > 1 ? 1 : 0), yaw: (dir > 0 ? 0 : Math.PI) + rnd(-0.2, 0.2), pitch: rnd(-0.05, 0.05), phase: rnd(0, 6), seed: rnd(0, 6), tone: 0.5 });
    }
    pass.v = (K === KIND.shiner ? 0.3 : K === KIND.cuda ? 0.26 : 0.17) * rnd(0.85, 1.2); pass.dir = dir; pass.live = true;
  }
  function runPass(dt) {
    if (!pass.live) { pass.wait -= dt; if (pass.wait < 0) startPass(); return; }
    var out = true, i, k;
    for (i = 0; i < pass.kids.length; i++) {
      k = pass.kids[i];
      k.x += Math.cos(k.yaw) * pass.v * dt; k.z -= Math.sin(k.yaw) * pass.v * dt; k.y += k.pitch * pass.v * dt;
      k.phase += dt * 6.2832 * k.K.beat * 0.9;
      if (pass.dir * k.x < half(k.z) + k.len * 1.4 && k.z > 0.25) out = false;
    }
    if (out) { pass.live = false; pass.wait = rnd(6, 14); }
  }

  var schools = [], moteVao = null, moteN = 0;
  function populate() {
    var q = phone ? 0.55 : 1, i;
    schools.push(school(KIND.shiner, Math.round(58 * q), [1.7, 3.0, -0.6, 0.6], { v: 0.3, turn: 0.75, out: 1.1, long: 1.1, wide: 0.24, tall: 0.17, bold: 0.22 }));
    schools.push(school(KIND.shiner, Math.round(46 * q), [3.4, 5.0, -0.7, 0.75], { v: 0.34, turn: 0.6, out: 1.5, long: 1.5, wide: 0.4, tall: 0.3 }));
    schools.push(school(KIND.jack, phone ? 3 : 5, [1.5, 2.8, -0.55, 0.5], { v: 0.17, turn: 0.5, out: 0.9, long: 1.0, wide: 0.3, tall: 0.22, bold: 0.25 }));
    var solo = [
      [KIND.bat, [1.25, 2.4, -0.6, 0.4], { v: 0.085, turn: 0.5, out: 0.45, bold: 0.2 }],
      [KIND.bat, [1.8, 3.0, -0.65, 0.5], { v: 0.075, turn: 0.45, out: 0.45 }],
      [KIND.gold, [1.2, 2.2, -0.5, 0.45], { v: 0.14, turn: 0.6, out: 0.5, bold: 0.25 }],
      [KIND.cuda, [2.0, 3.0, -0.2, 0.65], { v: 0.19, turn: 0.35, out: 0.9, bold: 0.2 }],
      [KIND.bat, [3.3, 4.4, -0.7, 0.6], { v: 0.08, turn: 0.4, out: 0.5 }],
      [KIND.cuda, [3.3, 4.6, -0.3, 0.7], { v: 0.2, turn: 0.3, out: 1.0 }],
      [KIND.shark, [2.8, 4.4, -0.5, 0.6], { v: 0.3, turn: 0.2, out: 2.2 }],
      [KIND.ray, [3.2, 4.6, 0.4, 0.9], { v: 0.2, turn: 0.2, out: 1.6 }]
    ];
    solo.forEach(function (a, i) { if (phone && (i === 1 || i === 4 || i === 5)) return; bodies.push(swimmer(a[0], a[1], a[2])); });
    // room for every fish of each kind, and a few more for a pass against the lens
    kinds.forEach(function (K) { var n = 8; bodies.forEach(function (b) { if (b.K === K) n++; }); room(K, n); });
    // motes and bubbles: four random numbers each, and which of the two it is
    var nm = phone ? 110 : 220, nb = 26, d = new Float32Array((nm + nb) * 5);
    for (i = 0; i < nm + nb; i++) { d[i * 5] = Math.random(); d[i * 5 + 1] = Math.random(); d[i * 5 + 2] = Math.random(); d[i * 5 + 3] = Math.random(); d[i * 5 + 4] = i < nm ? 0 : 1; }
    moteN = nm + nb; moteVao = gl.createVertexArray(); gl.bindVertexArray(moteVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
  }

  // ── a frame ──
  // the eye and its lens, for one program and one sheet
  function view(p, w, h) {
    gl.useProgram(p.p);
    gl.uniform2f(p.u.uRes, w, h); gl.uniform1f(p.u.uF, 0.95 * h); gl.uniform1f(p.u.uT, T); gl.uniform3f(p.u.uCam, camx, camy, 0);
    gl.uniform4f(p.u.uProj, 1.9 * h / w, 1.9, 1.005, -0.2005);
  }
  function put(b) {
    var K = b.K; if (K.n >= K.cap) return;
    var a = K.inst, o = K.n++ * 12, yv = b.yawv || 0;
    a[o] = b.x; a[o + 1] = clamp(b.y, -1.65 + b.len * 0.12, 2.0); a[o + 2] = b.z; a[o + 3] = b.len;
    a[o + 4] = b.yaw; a[o + 5] = Math.atan(b.pitch || 0); a[o + 6] = K.ray ? clamp(yv * 1.6, -0.5, 0.5) : clamp(-yv * 0.3, -0.25, 0.25); a[o + 7] = b.phase;
    a[o + 8] = K.amp; a[o + 9] = K.wave; a[o + 10] = clamp(-yv * 0.2, -0.15, 0.15); a[o + 11] = b.tone || 1;
  }
  function fish(w, h) {
    var p = P.fish, u = p.u, i, K;
    view(p, w, h);
    for (i = 0; i < kinds.length; i++) {
      K = kinds[i]; if (!K.n) continue;
      gl.uniform3fv(u.uBack, K.back); gl.uniform3fv(u.uFlank, K.flank); gl.uniform3fv(u.uBelly, K.belly); gl.uniform3fv(u.uFin, K.fin); gl.uniform3fv(u.uIris, K.iris);
      gl.uniform4fv(u.uEye, K.eyeAt); gl.uniform4fv(u.uLook, K.look); gl.uniform1f(u.uRay, K.ray ? 1 : 0);
      gl.bindVertexArray(K.vao); gl.bindBuffer(gl.ARRAY_BUFFER, K.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, K.inst, 0, K.n * 12);
      gl.drawElementsInstanced(gl.TRIANGLES, K.ni, gl.UNSIGNED_SHORT, 0, K.n);
    }
  }
  function paint() {
    var i;
    for (i = 0; i < kinds.length; i++) kinds[i].n = 0;
    for (i = 0; i < bodies.length; i++) put(bodies[i]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    // the water, then the fish in it, then what hangs in the light
    view(P.water, cw, ch); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    fish(cw, ch);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    view(P.mote, cw, ch); gl.bindVertexArray(moteVao); gl.drawArrays(gl.POINTS, 0, moteN);
    gl.depthMask(true);
    // a pass against the lens: drawn small on its own sheet, laid over out of focus
    if (pass.live) {
      for (i = 0; i < kinds.length; i++) kinds[i].n = 0;
      for (i = 0; i < pass.kids.length; i++) put(pass.kids[i]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheet); gl.viewport(0, 0, fw, fh);
      gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      fish(fw, fh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch);
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(P.lens.p); gl.uniform2f(P.lens.u.uRes, cw, ch); gl.uniform2f(P.lens.u.uPx, 1 / fw, 1 / fh);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheetTex); gl.uniform1i(P.lens.u.uTex, 0);
      gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  function tick(dt) {
    T += dt;
    var i;
    for (i = 0; i < schools.length; i++) follow(schools[i], dt);
    for (i = 0; i < swimmers.length; i++) if (!swimmers[i].kids) swim(swimmers[i], dt);
    runPass(dt);
    // the eye drifts a little on its own, leans toward the pointer and sinks as the page goes down
    var k = Math.min(1, dt * 1.6);
    camx += (ptx * 0.11 + Math.sin(T * 0.11) * 0.02 - camx) * k;
    camy += (-pty * 0.07 + Math.sin(T * 0.073 + 1) * 0.012 - scrollSink - camy) * k;
  }

  var raf = 0, last = 0, shown = !document.hidden, lost = false, slow = 0;
  function frame(now) {
    raf = 0;
    var gap = last ? (now - last) / 1000 : 0.016, dt = Math.min(gap, 0.05); last = now;
    // a machine that cannot keep up gets a coarser sheet, a step at a time (a
    // gap of a tenth of a second or more is the browser resting, not the machine)
    if (gap > 0.024 && gap < 0.1) { if (++slow > 50 && coarse > 0.5) { coarse *= 0.8; slow = 0; size(); } }
    else if (slow > 0) slow--;
    tick(dt); paint();
    if (shown && !still && !lost) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && shown && !still && !lost) { last = 0; raf = requestAnimationFrame(frame); } }

  size(); populate();
  // let the water settle before the first look
  for (var w = 0; w < 240; w++) tick(0.05);
  paint();
  root.classList.add('tanked');
  kick();

  window.addEventListener('resize', function () { if (lost) return; size(); if (still) paint(); else kick(); });
  document.addEventListener('visibilitychange', function () { shown = !document.hidden; if (shown) kick(); });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    ptx = e.clientX / W - 0.5; pty = e.clientY / H - 0.5;
  }, { passive: true });
  window.addEventListener('scroll', function () {
    scrollSink = 0.3 * (1 - Math.exp(-window.scrollY / (H * 1.5)));
    if (still && !lost) { camy = -scrollSink; paint(); }
  }, { passive: true });
  // if the browser takes the drawing surface away, the page falls back to its water colours
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; root.classList.remove('tanked'); });
})();
