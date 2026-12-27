// hyunjun yi — one script in two parts: the filter on the research page, then the
// tank behind every page. both are optional: the pages read the same without them.

// ── 1. research: the filter ─────────────────────────────────────────────────
// one line that narrows the list as you type. it is written in the page, hidden,
// and shown only once this runs, so a reader without script gets the whole list.
// should it ever fail, the error is put off until the tank below has started.
try { (function () {
  var main = document.getElementById('main'), box = document.querySelector('.filter');
  if (!main || !box) return;
  var input = box.querySelector('input'), note = box.querySelector('.f-n'), wipe = box.querySelector('.f-x');
  var items = Array.prototype.slice.call(main.querySelectorAll('.e[id]'));
  var groups = Array.prototype.slice.call(main.querySelectorAll('.grp'));
  if (!input || !note || !items.length) return;
  // letters are compared without case or accents, and a curled apostrophe is the same as a
  // straight one, so "erdos" finds Erdős and "chowla's" finds Chowla’s. the folded text
  // keeps the length of the original, so a match can be marked where it stands.
  function fold(s) {
    var out = '', c, f;
    for (var i = 0; i < s.length; i++) {
      c = s.charAt(i); if (c === '\u2018' || c === '\u2019') c = "'";
      f = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      out += f.length === 1 ? f : c;
    }
    return out;
  }
  // an entry answers to its own words and to the venue it is listed under: the first
  // words of its group's heading ("Mathematics", "AAAI 2027"), not the kind that follows
  function venue(g) { var h = g && g.querySelector('h2'), t = h && h.firstChild; return t && t.nodeType === 3 ? t : null; }
  items.forEach(function (it) {
    var v = venue(it.closest('.grp'));
    it._text = fold((v ? v.nodeValue + ' ' : '') + it.textContent);
  });
  // matched words are tinted where they stand, without touching the page's markup
  var paint = window.CSS && CSS.highlights && window.Highlight;
  function tint(words) {
    if (!paint) return;
    CSS.highlights.delete('find');
    if (!words.length) return;
    var mark = new Highlight();
    function seek(node) {
      var low = fold(node.nodeValue);
      words.forEach(function (w) {
        for (var p = low.indexOf(w); p > -1; p = low.indexOf(w, p + w.length)) {
          var r = new Range(); r.setStart(node, p); r.setEnd(node, p + w.length); mark.add(r);
        }
      });
    }
    items.forEach(function (it) {
      if (it.hidden) return;
      var walk = document.createTreeWalker(it, NodeFilter.SHOW_TEXT), node;
      while ((node = walk.nextNode())) seek(node);
    });
    groups.forEach(function (g) { var v = venue(g); if (v && !g.hidden) seek(v); });
    if (mark.size) CSS.highlights.set('find', mark);
  }
  function apply() {
    // what was typed is put in composed form first (some keyboards send a letter and its
    // accent apart), characters that cannot be seen are dropped, and a repeated word counts once
    var words = fold(input.value.normalize('NFC').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '')).split(/\s+/)
      .filter(function (w, i, all) { return w && all.indexOf(w) === i; }), on = !!words.length, n = 0;
    items.forEach(function (it) {
      var ok = words.every(function (w) { return it._text.indexOf(w) > -1; });
      it.hidden = !ok; if (ok) n++;
    });
    // a heading stays only while something under it does
    groups.forEach(function (g) { g.hidden = !g.querySelector('.e:not([hidden])'); });
    main.classList.toggle('filtering', on);
    // once the filter has been used, what it brings back does not rise in a second time
    if (on) main.classList.add('used');
    if (wipe) wipe.hidden = !input.value;
    // the count is written only when its words change, so it is read out once
    var said = on ? (n ? n + ' of ' + items.length : 'Nothing matches') : items.length + ' entries';
    if (note.textContent !== said) note.textContent = said;
    tint(words);
  }
  input.addEventListener('input', apply);
  // Escape empties the line, unless an input method is still putting a word together
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229 && input.value) { input.value = ''; apply(); }
  });
  if (wipe) wipe.addEventListener('click', function () { input.value = ''; apply(); input.focus(); });
  // a page brought back from history keeps what was typed
  window.addEventListener('pageshow', apply);
  box.hidden = false;
  apply();
})(); } catch (e) { setTimeout(function () { throw e; }); }

// ── 2. the tank: water, light and fish behind every page ────────────────────
// every page is filmed from inside a dark aquarium. the tank is a small lit world,
// not a picture. a lamp hangs over the water; the ripples on the surface bend its
// light into shafts that stand in the water and a net of bright lines on the sand,
// the stones and the backs of the fish; whatever swims under the lamp throws its
// shadow down through the shafts; and the water between the eye and a thing takes
// its colour away with distance. the eye is a camera: one distance is sharp, what
// is nearer or farther goes soft, bright things glow, the corners darken and the
// picture has a little grain. a fish is a solid body built from its outline
// (heights and widths from nose to tail, fins on top), bent by a wave that runs
// from head to tail as it swims.
// webgl 2, no library and no images. it stops while the tab is hidden, with
// reduced motion it draws one still frame, and without script, without webgl or
// on a machine that cannot hold bright light in a picture the page keeps the
// water's colours.
(function () {
  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var host = document.createElement('div'), cv = document.createElement('canvas'), gl = null;
  host.className = 'tank'; host.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
  try { gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) {}
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var phone = Math.min(window.innerWidth, window.innerHeight) < 600;
  // how finely each edge is drawn, how sharp the lamp's shadows are, how many looks along a shaft and round the lens
  var ms = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES), MS = ms && ms.length ? Math.min(4, ms[0]) : 0;
  var SHRES = phone ? 1024 : 2048, PAT = phone ? 512 : 1024, STEPS = phone ? 14 : 24, TAPS = phone ? 22 : 36;

  // ── the water and the light ──
  var HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;\n';
  // the tank as every part of the picture knows it: where the sand and the surface
  // lie, where the eye is and how its lens throws the world onto the sheet, and the
  // same for the lamp, which sees the tank from above
  var G = `
const float FLOOR = -1.75, SURF = 2.3;
uniform float uT, uPass;
uniform vec2 uRes, uShift;
uniform vec3 uCam, uL, uLx, uLy, uLz, uLc, uLens;
uniform vec4 uProj, uLamp, uMap;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y);
}
// the sand is not level: long low dunes
float dune(vec2 p) { return 0.22 * n2(p * 0.38 + 3.0) + 0.07 * n2(p * 1.2); }
vec4 place(vec3 w) {
  if (uPass > 0.5) { vec3 d = w - uLc; return vec4(dot(d, uLx), dot(d, uLy), -dot(d, uLz), 1.0); }
  vec3 e = w - uCam;
  return vec4(e.x * uProj.x + uShift.x * e.z, e.y * uProj.y + uShift.y * e.z, uProj.z * e.z + uProj.w, e.z);
}
vec3 eyeRay(vec2 fc) { return normalize(vec3((fc / uRes * 2.0 - 1.0 - uShift) / uProj.xy, 1.0)); }
float zOf(float d) { return uProj.w / (d * 2.0 - 1.0 - uProj.z); }
// how far out of focus a thing at depth z is: the width of its blur on the sheet, behind the sharp distance (+) or before it (-)
float blurOf(float z) { return clamp(uLens.y * (1.0 / uLens.x - 1.0 / z), -uLens.z, uLens.z); }
`;
  // the surface is a few swells and ripples (each: which way and how tightly it
  // runs, how high, how fast). a patch of surface that bows down is a lens: it
  // gathers the light that passes through it, so the light below is bright where
  // the surface curves one way and thin where it curves the other. that pattern
  // is the shafts in the water and the net on the sand. it is the same for every
  // point under one spot of the surface, so it is drawn once a frame on a sheet
  // of its own: how much light the spot sends down into the water, how much of
  // it lands on a thing below, and which way the surface slopes there.
  var FS_PAT = HEAD + G + `
const vec4 WAVE[9] = vec4[9](vec4(2.486, 0.76, 0.0296, 0.887), vec4(-0.765, 3.313, 0.019, 1.014), vec4(-3.761, 2.085, 0.013, 1.14),
  vec4(2.77, 5.209, 0.00776, 1.336), vec4(-4.556, 5.831, 0.0053, 1.496), vec4(9.011, -1.266, 0.00374, 1.659),
  vec4(1.233, 11.735, 0.00237, 1.889), vec4(12.161, 7.897, 0.00157, 2.094), vec4(11.082, -14.184, 0.000926, 2.333));
vec2 warp(vec2 p) {
  return p + 0.42 * vec2(n2(p * 0.37 + uT * 0.03), n2(p * 0.37 + 7.7 - uT * 0.025)) + 0.13 * vec2(n2(p * 1.25 + 3.3 - uT * 0.05), n2(p * 1.25 + 11.1 + uT * 0.04));
}
vec2 tilt(vec2 p) { vec2 g = vec2(0.0); for (int i = 0; i < 9; i++) { vec4 w = WAVE[i]; g += w.z * w.xy * cos(dot(w.xy, p) + w.w * uT); } return g; }
vec3 bow(vec2 p) { vec3 c = vec3(0.0); for (int i = 0; i < 9; i++) { vec4 w = WAVE[i]; c -= w.z * sin(dot(w.xy, p) + w.w * uT) * vec3(w.x * w.x, w.y * w.y, w.x * w.y); } return c; }
float gather(vec2 x) { vec3 h = FOCUS * bow(x); return 0.7 / (abs((1.0 + h.x) * (1.0 + h.y) - h.z * h.z) + 0.2); }
out vec4 o;
void main() {
  vec2 w = warp(uMap.xy + (gl_FragCoord.xy / uRes * 2.0 - 1.0) * uMap.z), t = tilt(w);
  o = vec4(gather(w), gather(w - FOCUS * t), t);
}`.replace(/FOCUS/g, '1.35');
  // the lamp
  var LIGHT = '#define SHE ' + (1.6 / SHRES).toFixed(6) + `
uniform sampler2DShadow uSh; uniform sampler2D uPat;
// the sheet above, read under a spot of the surface: r in the water, g on a thing, ba the slope. past its edge the light is even.
vec4 pattern(vec2 q) {
  vec2 uv = (q - uMap.xy) / uMap.z * 0.5 + 0.5, e = abs(uv - 0.5);
  return mix(vec4(0.8, 0.8, 0.0, 0.0), texture(uPat, uv), 1.0 - smoothstep(0.44, 0.5, max(e.x, e.y)));
}
// the lamp lights one patch of the surface, soft at its edge
float pool(vec2 q) { vec2 f = q - uLamp.xy; return exp(-(f.x * f.x * uLamp.z + f.y * f.y * uLamp.w)); }
// how much of the lamp's light is about at a point, and what reaches the point itself: found by following
// the light back up to where it came through the surface. the water takes some on the way down.
float glow(vec3 p) { float t = (SURF - p.y) / uL.y; return pool(p.xz + uL.xz * t) * exp(-0.14 * t); }
float sunAt(vec3 p) { float t = (SURF - p.y) / uL.y; vec2 q = p.xz + uL.xz * t; return (0.015 + pool(q)) * exp(-0.14 * t) * pattern(q).g; }
// is anything between the point and the lamp?
vec3 lampSide(vec3 p) { vec3 d = p - uLc; return vec3(dot(d, uLx), dot(d, uLy), -dot(d, uLz)) * 0.5 + 0.5; }
float shade(vec3 p) {
  vec3 s = lampSide(p);
  if (abs(s.x - 0.5) > 0.49 || abs(s.y - 0.5) > 0.49) return 1.0;
  s.z -= 0.0025;
  return 0.2 * (texture(uSh, s) + texture(uSh, s + vec3(SHE, SHE * 0.4, 0.0)) + texture(uSh, s + vec3(-SHE * 0.4, SHE, 0.0))
    + texture(uSh, s + vec3(-SHE, -SHE * 0.4, 0.0)) + texture(uSh, s + vec3(SHE * 0.4, -SHE, 0.0)));
}
`;
  // the water itself: its colour along a line of sight, what it does to a thing seen
  // through it, and the light that comes from everywhere at once
  var FOG = `
const vec3 DEEP = vec3(0.0005, 0.0026, 0.0042), MID = vec3(0.0020, 0.0110, 0.0165), HIGH = vec3(0.0058, 0.031, 0.040);
const vec3 SUNC = vec3(0.78, 1.25, 1.15), TAKE = vec3(0.16, 0.035, 0.028);
const float HAZE = 0.25;
vec3 fogCol(vec3 d) {
  vec3 c = mix(DEEP, MID, smoothstep(-0.55, 0.1, d.y)); c = mix(c, HIGH, smoothstep(0.02, 0.75, d.y));
  // the lamp's light spreads in the water round it
  return c + SUNC * 0.01 * pow(max(dot(d, normalize(vec3(uLamp.x, SURF, uLamp.y) - uCam)), 0.0), 6.0);
}
// the water in between takes the red first, then everything
vec3 through(vec3 c, vec3 p) { vec3 v = p - uCam; float d = length(v); return mix(fogCol(v / d), c * exp(-d * TAKE), exp(-max(d - 0.3, 0.0) * HAZE)); }
// light from everywhere: the water's own from above, what the shafts scatter round them, a soft lamp over
// the front glass that fills the side of things turned to the eye, and what the lit sand throws back up
const vec3 FILL = vec3(-0.25, 0.5, -0.83);
vec3 ambient(vec3 n, float g) {
  float k = n.y * 0.5 + 0.5;
  return mix(vec3(0.003, 0.009, 0.011), vec3(0.022, 0.08, 0.095), k * k) * (0.3 + 0.7 * g)
    + SUNC * g * (0.05 + 0.07 * k + 0.42 * max(dot(n, FILL), 0.0) + vec3(0.1, 0.092, 0.07) * (0.5 - 0.5 * n.y));
}
// what a mirror turned that way would show: the water, the lit water above, the sand below
vec3 mirror(vec3 r, float g) { return fogCol(r) * 2.5 + (vec3(0.09, 0.26, 0.27) * (0.3 + 0.7 * smoothstep(-0.3, 0.8, r.y)) + vec3(0.03, 0.04, 0.03) * smoothstep(0.2, 0.9, -r.y)) * g; }
`;
  var VS_FULL = HEAD + 'void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }';
  var FS_NONE = HEAD + 'void main() {}';

  // the open water, and the surface seen from below. past a certain slant the
  // surface is a mirror that shows the tank; steeper than that it is a window, and
  // the lamp shows through it.
  var FS_BACK = HEAD + G + LIGHT + FOG + `
out vec4 o;
void main() {
  vec3 d = eyeRay(gl_FragCoord.xy), col = fogCol(d);
  if (d.y > 0.02) {
    float t = (SURF - uCam.y) / d.y; vec3 p = uCam + d * t;
    vec2 g = pattern(p.xz).ba * 1.6;
    vec3 n = normalize(vec3(g.x, -1.0, g.y)), r = refract(d, n, 1.33), c;
    if (dot(r, r) < 0.5) {
      vec3 m = reflect(d, n); float t2 = (FLOOR - SURF) / min(m.y, -0.05);
      c = fogCol(m) + SUNC * 0.05 * pool((p + m * t2).xz + uL.xz * (SURF - FLOOR) / uL.y) * exp(-t2 * HAZE);
    } else c = SUNC * pool(p.xz) * (0.25 + 5.0 * pow(max(dot(r, uL), 0.0), 8.0)) + vec3(0.002, 0.004, 0.004);
    col = mix(col, c * exp(-t * TAKE), exp(-max(t - 0.3, 0.0) * HAZE) * smoothstep(0.02, 0.06, d.y));
  }
  o = vec4(col, 1.0);
}`;

  // the sand: dunes, ripple marks where the water has combed it, grain, bits of
  // shell, and a darker ring where a stone sits in it
  var VS_SAND = HEAD + G + 'layout(location = 0) in vec2 aP; out vec3 vW; void main() { vW = vec3(aP.x, FLOOR + dune(aP), aP.y); gl_Position = place(vW); }';
  var FS_SAND = HEAD + G + LIGHT + FOG + `
in vec3 vW; uniform vec4 uRock[12]; out vec4 o;
float lie(vec2 p, float d) {
  float r = sin(dot(p, vec2(26.0, 11.0)) + 4.0 * n2(p * 0.9) + 1.7 * sin(dot(p, vec2(-3.0, 7.0)))) * 0.5 + 0.5;
  r = r * r * (3.0 - 2.0 * r);
  return dune(p) + 0.012 * r * smoothstep(0.25, 0.7, n2(p * 0.33 + 4.0)) * (1.0 - smoothstep(3.5, 10.0, d)) + 0.004 * n2(p * 23.0) * (1.0 - smoothstep(1.5, 5.0, d));
}
void main() {
  vec2 p = vW.xz; float d = length(vW - uCam), e = 0.004 + d * 0.0015, h0 = lie(p, d);
  vec3 N = normalize(vec3(h0 - lie(p + vec2(e, 0.0), d), e, h0 - lie(p + vec2(0.0, e), d)));
  vec3 sand = vec3(0.34, 0.31, 0.24) * (0.72 + 0.56 * n2(p * 1.9 + 11.0)) * (0.9 + 0.2 * n2(p * 47.0));
  sand = mix(sand, vec3(0.55), step(0.992, h2(floor(p * 70.0))) * (1.0 - smoothstep(2.0, 7.0, d)) * 0.7);
  float ao = 1.0;
  for (int i = 0; i < 12; i++) { vec4 r = uRock[i]; ao *= 1.0 - 0.62 * (1.0 - smoothstep(r.z * 0.75, r.z * 1.35, length(p - r.xy))); }
  float sun = sunAt(vW) * shade(vW + vec3(0.0, 0.02, 0.0));
  vec3 col = sand * (ambient(N, glow(vW)) * ao + SUNC * sun * max(dot(N, uL), 0.0));
  o = vec4(through(col, vW), 1.0);
}`;

  // a stone: its shape is made once (below); here it gets its small roughness, the
  // silt that lies on what faces up, a film of algae, and the dark where it meets the sand
  var VS_ROCK = HEAD + G + `
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in float aO;
uniform vec3 uOff; out vec3 vW, vN; out float vO;
void main() { vW = aP + uOff; vN = aN; vO = aO; gl_Position = place(vW); }`;
  var FS_ROCK = HEAD + G + LIGHT + FOG + `
in vec3 vW, vN; in float vO; out vec4 o;
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float grit(vec3 p) { return 0.65 * n3(p) + 0.35 * n3(p * 2.7 + 4.0); }
void main() {
  vec3 N = normalize(vN); float b = 0.5;
  // the small roughness shows only on a stone near enough to see it
  if (vW.z < 6.6) {
    vec3 q = vW * 7.0; float e = 0.06; b = grit(q);
    vec3 gr = vec3(grit(q + vec3(e, 0.0, 0.0)), grit(q + vec3(0.0, e, 0.0)), grit(q + vec3(0.0, 0.0, e))) - b;
    N = normalize(N - 3.4 * (gr - N * dot(gr, N)));
  }
  vec3 alb = mix(vec3(0.13, 0.125, 0.115), vec3(0.4, 0.38, 0.33), n3(vW * 2.1 + 5.0)) * (0.6 + 0.8 * b);
  alb = mix(alb, vec3(0.46, 0.43, 0.35), smoothstep(0.5, 0.95, N.y) * 0.55);
  alb = mix(alb, vec3(0.05, 0.13, 0.05), smoothstep(0.45, 0.75, n3(vW * 1.7 + 9.0)) * 0.55);
  float sun = sunAt(vW) * shade(vW + N * 0.02);
  float ao = vO * smoothstep(-0.12, 0.5, vW.y - FLOOR - dune(vW.xz));
  vec3 col = alb * (ambient(N, glow(vW)) * ao + SUNC * sun * max(dot(N, uL), 0.0));
  o = vec4(through(col, vW), 1.0);
}`;

  // seagrass: each blade is a ribbon that stands on the sand, leans with the
  // current and sways; thin enough that the lamp shows through it from behind
  var VS_GRASS = HEAD + G + `
layout(location = 0) in vec2 aP; layout(location = 1) in vec4 iA; layout(location = 2) in vec4 iB;
out vec3 vW, vN, vB;
vec3 spine(float t) {
  float sw = 0.6 * sin(uT * 0.5 + iB.z + t * 2.4) + 0.4 * sin(uT * 0.83 + iB.z * 2.3 + t * 3.9);
  float lean = iB.y * t * t + 0.07 * sw * t * (0.4 + t), a = iB.x + 0.25 * sin(uT * 0.21 + iB.z);
  return vec3(cos(a) * lean, t - 0.3 * lean * lean, sin(a) * lean) * iA.z;
}
void main() {
  float t = aP.x, tw = iB.z * 3.0 + t * 2.2;
  vec3 c = spine(t), d = normalize(spine(t + 0.03) - c);
  vec3 w = normalize(cross(d, vec3(cos(tw), 0.0, sin(tw))));
  float wid = iA.w * (0.35 + 0.65 * smoothstep(0.0, 0.15, t)) * (1.0 - t * t * t * t);
  vW = vec3(iA.x, FLOOR + dune(iA.xy) - 0.03, iA.y) + c + w * aP.y * wid; vN = cross(d, w); vB = vec3(t, aP.y, iB.w);
  gl_Position = place(vW);
}`;
  var FS_GRASS = HEAD + G + LIGHT + FOG + `
in vec3 vW, vN, vB; out vec4 o;
void main() {
  vec3 V = normalize(uCam - vW), N = normalize(vN);
  if (dot(N, V) < 0.0) N = -N;
  float sun = sunAt(vW) * shade(vW + N * 0.015), nl = dot(N, uL);
  vec3 alb = mix(vec3(0.01, 0.022, 0.009), vec3(0.04, 0.105, 0.022), smoothstep(0.0, 0.8, vB.x)) * (0.7 + 0.6 * vB.z);
  alb = mix(alb, vec3(0.06, 0.05, 0.02), smoothstep(0.8, 1.0, vB.x) * 0.5);
  alb *= 0.72 + 0.28 * smoothstep(0.0, 0.3, abs(vB.y));
  vec3 col = alb * (ambient(N, glow(vW)) + SUNC * sun * (max(nl, 0.0) + max(-nl, 0.0) * vec3(1.1, 1.5, 0.5)));
  col += SUNC * sun * 0.12 * pow(max(dot(N, normalize(uL + V)), 0.0), 30.0);
  o = vec4(through(col, vW), 1.0);
}`;

  // a body. aP is a point on it in body lengths (nose at x = 0.5), aM says what it
  // is: on the body, how far round from belly (-1) to back (1) and how far along;
  // on a fin, how near the edge and which ray. each fish brings where it is, how it
  // is turned, how it is swimming, and a number of its own.
  var VS_FISH = HEAD + G + `
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in vec3 aM;
layout(location = 3) in vec4 iPos; layout(location = 4) in vec4 iRot; layout(location = 5) in vec4 iSw; layout(location = 6) in vec4 iEx;
uniform float uRay;
out vec3 vN, vW, vO, vM, vT; out vec2 vI;
void main() {
  vec3 p = aP, n = aN, t = vec3(1.0, 0.0, 0.0);
  if (uRay > 0.5) {
    // a ray flies: the wings lift and fall in a wave that runs out to the tips
    float z = abs(p.z) / 0.72, th = iRot.w - 1.5 * z, e = pow(z, 1.5);
    p.y += iSw.x * e * sin(th);
    float gs = iSw.x * (1.5 * sqrt(z) * sin(th) - 1.5 * e * cos(th)) / 0.72 * sign(p.z);
    n = vec3(n.x, n.y, n.z - gs * n.y);
  } else {
    // the fins behind the gills scull; the edge of every other fin trails and flutters
    if (aM.y > 1.5) p.z += sign(aP.z) * aM.x * (0.015 + 0.035 * (0.5 + 0.5 * sin(iRot.w * 0.5 + iEx.x)));
    else if (aM.y > 0.5) p.z += aM.x * 0.011 * sin(aM.z * 9.0 - iRot.w * 1.3 + iEx.x);
    // a fish swims: a wave runs from head to tail and grows as it goes; in a turn the body leans into it
    float s = 0.5 - p.x, env = 0.1 + 0.9 * s * s, th = iRot.w - 6.2832 * iSw.y * s, b = s - 0.3;
    p.z += iSw.x * env * sin(th) + iSw.z * b * b;
    float ds = iSw.x * (1.8 * s * sin(th) - 6.2832 * iSw.y * env * cos(th)) + 2.0 * iSw.z * b;
    n = vec3(n.x + ds * n.z, n.y, n.z); t = vec3(1.0, 0.0, -ds);
  }
  float cy = cos(iRot.x), sy = sin(iRot.x), cp = cos(iRot.y), sp = sin(iRot.y), cr = cos(iRot.z), sr = sin(iRot.z);
  p = vec3(p.x, p.y * cr - p.z * sr, p.y * sr + p.z * cr); n = vec3(n.x, n.y * cr - n.z * sr, n.y * sr + n.z * cr); t = vec3(t.x, t.y * cr - t.z * sr, t.y * sr + t.z * cr);
  p = vec3(p.x * cp - p.y * sp, p.x * sp + p.y * cp, p.z); n = vec3(n.x * cp - n.y * sp, n.x * sp + n.y * cp, n.z); t = vec3(t.x * cp - t.y * sp, t.x * sp + t.y * cp, t.z);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy); n = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy); t = vec3(t.x * cy + t.z * sy, t.y, -t.x * sy + t.z * cy);
  vW = iPos.xyz + p * iPos.w; vN = n; vT = t; vO = aP; vM = aM; vI = vec2(iSw.w, iEx.x);
  gl_Position = place(vW);
}`;
  var FS_FISH = HEAD + G + LIGHT + FOG + `
in vec3 vN, vW, vO, vM, vT; in vec2 vI;
uniform vec3 uBack, uFlank, uBelly, uFin, uIris; uniform vec4 uEye, uLook;
out vec4 o;
void main() {
  vec3 V = normalize(uCam - vW), N = normalize(vN);
  bool fin = vM.y > 0.5;
  if (fin && dot(N, V) < 0.0) N = -N;      // a fin has two faces
  float g = glow(vW), sun = sunAt(vW) * shade(vW + N * 0.012), a = 1.0;
  vec3 amb = ambient(N, g), col;
  if (fin) {
    // a fin: a membrane on rays. the lamp shows through it, the rays stand darker in it, its edge is thin and frayed
    float k = vM.z * 26.0, open = 1.0 - smoothstep(0.03, 0.12, fwidth(k));
    float ray = mix(0.45, 1.0 - smoothstep(0.05, 0.3, abs(fract(k) - 0.5)), open);
    float thru = pow(max(dot(-V, uL), 0.0), 2.0);
    col = uFin * (0.7 + 0.6 * ray) * (amb + SUNC * sun * (0.25 + 0.55 * abs(dot(N, uL)) + 1.4 * thru * (1.0 - 0.6 * ray)));
    a = mix(0.96, 0.42 + 0.45 * ray, smoothstep(0.04, 0.55, vM.x));
    a *= 1.0 - smoothstep(0.82, 1.0, vM.x + 0.16 * open * n2(vec2(k * 2.0, vI.y * 7.0)));
  } else {
    float s = vM.z, v = vM.x;
    float fine = 1.0 - smoothstep(0.004, 0.014, fwidth(s));
    vec3 T = normalize(vT - N * dot(vT, N)), B = cross(N, T);
    vec3 alb = mix(uBelly, uFlank, smoothstep(uLook.w - 0.3, uLook.w, v));
    alb = mix(alb, uBack, smoothstep(0.08, 0.7, v));
    if (uLook.y > 0.5 && uLook.y < 1.5) {
      // golden trevally: dark bars, broad and narrow by turns
      float k = s * 7.0 + 0.15, w = mod(floor(k), 2.0) < 0.5 ? 0.12 : 0.05;
      alb *= 1.0 - 0.8 * (1.0 - smoothstep(w - 0.04, w, abs(fract(k) - 0.5))) * smoothstep(-0.9, -0.3, v) * step(0.13, s) * step(s, 0.93);
    } else if (uLook.y > 1.5 && uLook.y < 2.5) {
      // batfish: one dark band through the eye and one behind the gill
      alb *= 1.0 - 0.7 * min(1.0, 2.0 - smoothstep(0.012, 0.045, abs(s - 0.1)) - smoothstep(0.02, 0.06, abs(s - 0.31)));
    } else if (uLook.y > 2.5 && uLook.y < 3.5) {
      // barracuda: chevrons along the upper flank
      alb *= 1.0 - 0.4 * (1.0 - smoothstep(0.08, 0.22, abs(fract(s * 20.0 - abs(v - 0.25) * 0.9) - 0.5))) * smoothstep(-0.15, 0.25, v) * step(0.2, s);
    } else if (uLook.y > 3.5 && uLook.y < 4.5) {
      // manta: pale marks on the shoulders, a darker rim under the wings
      alb = mix(alb, vec3(0.2), step(0.0, v) * (1.0 - smoothstep(0.05, 0.13, abs(s - 0.33))) * smoothstep(0.05, 0.12, abs(vO.z)) * (1.0 - smoothstep(0.22, 0.36, abs(vO.z))) * 0.8);
      alb *= 1.0 - 0.6 * step(v, 0.0) * smoothstep(0.45, 0.7, abs(vO.z));
    } else if (uLook.y > 4.5 && uLook.y < 5.5) {
      // shark: five gill slits
      float k = (s - 0.168) / 0.013;
      alb *= 1.0 - 0.55 * fine * (1.0 - smoothstep(0.1, 0.28, abs(fract(k) - 0.5))) * step(0.0, k) * step(k, 5.0) * smoothstep(-0.5, -0.25, v) * (1.0 - smoothstep(0.25, 0.5, v));
    } else if (uLook.y > 5.5) {
      // sardine: a band of blue-green along the shoulder, and a row of spots under it
      alb = mix(alb, vec3(0.02, 0.2, 0.24), 0.6 * smoothstep(0.1, 0.3, v) * (1.0 - smoothstep(0.42, 0.62, v)));
    }
    // skin is never one even colour
    alb *= 0.86 + 0.28 * n2(vec2(s * 34.0, v * 7.0) + vO.z * 40.0 + vI.y);
    // the line along the flank
    alb *= 1.0 - 0.2 * fine * (1.0 - smoothstep(0.0, 0.035, abs(v - 0.14 + 0.1 * s))) * step(0.22, s);
    // scales: each one a slightly different mirror, tilted a little its own way
    float cell = 0.5;
    if (uLook.z > 0.0) {
      vec2 q = vec2(s * uLook.z, (v * 0.5 + 0.5) * uLook.z * 0.3); q.x += 0.5 * mod(floor(q.y), 2.0);
      vec2 id = floor(q), f = fract(q) - 0.5;
      cell = mix(0.5, h2(id), fine);
      alb *= 1.0 - 0.1 * fine * smoothstep(0.2, 0.5, length(f));
      vec2 tl = fine * (0.45 * f + 0.2 * (vec2(h2(id + 3.1), h2(id + 7.7)) - 0.5));
      N = normalize(N + T * tl.x + B * tl.y);
    }
    // the edge of the gill cover, and the mouth
    alb *= 1.0 - 0.35 * fine * (1.0 - smoothstep(0.003, 0.012, abs(s - uEye.w + 1.4 * vO.y * vO.y))) * step(abs(v), 0.9);
    alb *= 1.0 - 0.5 * fine * (1.0 - smoothstep(0.0015, 0.006, abs(vO.y + 0.003 + 0.3 * (0.5 - vO.x)))) * step(0.5 - vO.x, 0.05);
    float nl = dot(N, uL);
    col = alb * (amb + SUNC * sun * (max(nl, 0.0) + 0.1 * max(nl + 0.6, 0.0)));
    // wet skin: the lamp slides along the back
    col += SUNC * sun * 0.45 * pow(max(dot(N, normalize(uL + V)), 0.0), 48.0);
    // silver: the flank is a mirror for the water round it, and for the lamp when it leans
    vec3 R = reflect(-V, N);
    vec3 env = mirror(R, g) + SUNC * sun * 3.0 * pow(max(dot(R, uL), 0.0), 22.0);
    float m = uLook.x * (1.0 - smoothstep(0.1, 0.95, v)) * (0.75 + 0.5 * cell) * (0.55 + 0.45 * pow(1.0 - max(dot(N, V), 0.0), 3.0));
    col = mix(col, env * (0.45 + 0.75 * uFlank), clamp(m, 0.0, 1.0));
    if (uEye.z > 0.0) {
      vec2 e = (vO.xy - uEye.xy) / uEye.z; float de = length(e);
      if (de < 1.0) {
        // the eye is a wet dome: a black pupil in a bright ring, dark at the rim, and the lit water above shows in it
        vec3 Ne = normalize(N + 0.7 * (T * e.x + normalize(vec3(0.0, 1.0, 0.0) - N * N.y) * e.y));
        vec3 ec = mix(vec3(0.0015, 0.002, 0.003), uIris * (amb * 1.3 + SUNC * sun * 0.3) * (0.75 + 0.5 * n2(vec2(atan(e.y, e.x) * 6.0, 2.0))), smoothstep(0.5, 0.62, de));
        ec *= 1.0 - 0.8 * smoothstep(0.82, 1.0, de);
        vec3 Re = reflect(-V, Ne);
        ec += mirror(Re, g) * 0.4 + SUNC * sun * 5.0 * pow(max(dot(Re, uL), 0.0), 80.0);
        col = mix(col, ec, 1.0 - smoothstep(0.9, 1.0, de));
      }
    }
  }
  o = vec4(through(col * vI.x, vW), a);
}`;

  // the shafts: along each line of sight, how much of the lamp's light is in the
  // water between the eye and whatever the line ends on. looking toward the lamp
  // the water throws more of it at the eye. a fish in the way leaves its shadow.
  var FS_BEAM = HEAD + '#define STEPS ' + STEPS + '\n' + G + LIGHT + FOG + `
uniform sampler2D uZ; uniform float uBeams; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; vec3 d = eyeRay(gl_FragCoord.xy);
  float z = zOf(texture(uZ, uv).r), far = min(z / d.z, 11.0);
  if (d.y > 0.0) far = min(far, (SURF - uCam.y) / d.y);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float ph = 0.64 / pow(1.36 - 1.2 * dot(d, uL), 1.5);
  float t0 = 0.25, lg = log(max(far, t0) / t0), s = 0.0;
  for (int i = 0; i < STEPS; i++) {
    float t = t0 * exp(lg * (float(i) + j) / float(STEPS));
    vec3 p = uCam + d * t;
    float tt = (SURF - p.y) / uL.y; vec2 q = p.xz + uL.xz * tt;
    float g = pool(q);
    if (g > 0.004) {
      vec3 sc = lampSide(p);
      float sh = abs(sc.x - 0.5) > 0.49 || abs(sc.y - 0.5) > 0.49 ? 1.0 : texture(uSh, vec3(sc.xy, sc.z - 0.0025));
      s += g * exp(-0.14 * tt - 0.3 * t) * pattern(q).r * sh * t;
    }
  }
  o = vec4(SUNC * (s * lg / float(STEPS) * uBeams * ph), min(z, 60.0));
}`;

  // the lens. first every point is given its blur; then each point gathers what
  // the points round it spread onto it (a thing out of focus is a disc, not a dot);
  // then the sharp picture, the soft one and the shafts are put together.
  var FS_COC = HEAD + G + 'uniform sampler2D uC, uZ; out vec4 o; void main() { vec2 uv = gl_FragCoord.xy / uRes; o = vec4(texture(uC, uv).rgb, blurOf(zOf(texture(uZ, uv).r))); }';
  // a thing before the sharp distance spreads past its own edge. so that the points round it know to look that
  // far, the widest such blur is found for each small square of the picture, then handed to the squares next to it.
  var FS_NEAR = HEAD + G + `
uniform sampler2D uC; out vec4 o;
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 4, top = textureSize(uC, 0) - 1; float m = 0.0;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) m = max(m, -texelFetch(uC, min(b + ivec2(x, y), top), 0).a);
  o = vec4(m);
}`;
  var FS_SPREAD = HEAD + G + `
uniform sampler2D uC; out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy), top = textureSize(uC, 0) - 1; float m = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) m = max(m, texelFetch(uC, clamp(c + ivec2(x, y), ivec2(0), top), 0).r);
  o = vec4(m);
}`;
  var FS_BLUR = HEAD + '#define TAPS ' + TAPS + '\n' + G + `
uniform sampler2D uC, uN; uniform vec2 uPx; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; vec4 c = texture(uC, uv);
  float r0 = abs(c.a), near = max(-c.a, 0.0), reach = min(max(r0, texture(uN, uv).r), uLens.z);
  if (reach < 0.5) { o = vec4(c.rgb, r0); return; }
  float a0 = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), n = 1.0, sp = r0;
  vec3 acc = c.rgb;
  for (int i = 1; i <= TAPS; i++) {
    float rad = sqrt(float(i) / float(TAPS)) * reach, a = a0 + float(i) * 2.39996;
    vec4 s = texture(uC, uv + vec2(cos(a), sin(a)) * rad * uPx);
    float rs = abs(s.a);
    if (s.a > c.a) rs = min(rs, r0 * 2.0);      // what lies behind must not smear over what is nearer and sharper
    float w = smoothstep(rad - 1.0, rad + 1.0, max(rs, near));      // a thing before the sharp distance thins out, and what is round it shows through
    acc += mix(acc / n, s.rgb, w); sp += mix(sp / n, rs, w); n += 1.0;
  }
  o = vec4(acc / n, sp / n);
}`;
  var FS_MIX = HEAD + G + `
uniform sampler2D uC, uB, uV, uZ; uniform vec2 uVr, uPx; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; float z = zOf(texture(uZ, uv).r);
  vec4 b = texture(uB, uv);
  float r = max(abs(blurOf(z)), b.a);
  vec3 c = texture(uC, uv).rgb;
  // a little out of focus: softened where it stands, at full size. far out of focus: taken from the small sheet.
  if (r > 0.4 && r < 4.5) {
    float rr = min(r, 3.0) * 0.8;
    for (int i = 0; i < 8; i++) { float a = 0.39 + float(i) * 0.7854; c += texture(uC, uv + vec2(cos(a), sin(a)) * (rr * (i % 2 == 0 ? 1.0 : 0.55)) * uPx).rgb; }
    c /= 9.0;
  }
  c = mix(c, b.rgb, smoothstep(2.5, 4.5, r));
  // the shafts were drawn small: each point takes them from the neighbours that lie at its own depth
  vec2 q = uv * uVr; ivec2 ic = ivec2(q), top = ivec2(uVr) - 1; vec3 s = vec3(0.0); float ws = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 t = clamp(ic + ivec2(x, y), ivec2(0), top); vec4 v = texelFetch(uV, t, 0);
    vec2 dp = vec2(t) + 0.5 - q; float w = exp(-dot(dp, dp) * 0.9) / (0.03 + abs(v.a - min(z, 60.0)) / z);
    s += v.rgb * w; ws += w;
  }
  o = vec4(c + s / ws, 1.0);
}`;
  // what passes right against the lens is drawn small on its own sheet and laid over, far out of focus
  var FS_LENS = HEAD + G + `
uniform sampler2D uTex; uniform vec2 uPx; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes; vec4 s = texture(uTex, uv) * 0.16;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.0472 + 0.3; vec2 d = vec2(cos(a), sin(a));
    s += texture(uTex, uv + d * uPx * 1.5) * 0.09 + texture(uTex, uv + vec2(-d.y, d.x) * uPx * 3.1) * 0.05;
  }
  o = s;
}`;
  // what hangs in the water, and the thread of bubbles at the back. nothing is
  // kept for them: where each one is follows from the time alone. a mote in a
  // shaft lights up; one near the lens is a wide faint disc.
  var VS_MOTE = HEAD + G + LIGHT + `
layout(location = 0) in vec4 aS; layout(location = 1) in float aK;
uniform vec2 uBub; out float vA; out vec2 vK;
void main() {
  vec3 w; float rad, a;
  if (aK > 0.5) {
    float y = fract(aS.y + uT * (0.045 + 0.035 * aS.w));
    w = vec3(uBub.x + 0.05 * sin(y * 38.0 + aS.x * 6.28) + 0.02 * sin(uT * 0.8 + aS.x * 20.0), FLOOR + 0.25 + y * (SURF - FLOOR - 0.25), uBub.y + (aS.z - 0.5) * 0.3);
    rad = (0.005 + 0.009 * aS.w) * (0.6 + 0.7 * y); a = 0.55;
  } else {
    vec3 b = fract(vec3(aS.x - uT * 0.0016 * (1.0 + aS.w), aS.y - uT * 0.0022 + 0.012 * sin(uT * 0.3 + aS.w * 40.0), aS.z));
    w = vec3((b.x - 0.5) * 9.0, FLOOR + b.y * (SURF - FLOOR), 0.25 + b.z * 5.2);
    rad = 0.0013 + 0.0024 * aS.w; a = 0.5 + 0.5 * sin(uT * 0.6 + aS.w * 50.0);
  }
  float ez = max(w.z - uCam.z, 0.05);
  gl_Position = place(w);
  float px = rad * uProj.y * uRes.y / ez, soft = 2.0 * min(abs(uLens.y * (1.0 / uLens.x - 1.0 / ez)), 3.0 * uLens.z), sz = clamp(px + soft, 1.5, 120.0);
  gl_PointSize = sz;
  vA = a * (0.05 + 2.4 * sunAt(w) * shade(w)) * min(1.0, px * px / (sz * sz) * 6.0) * exp(-max(ez - 0.3, 0.0) * 0.25);
  vK = vec2(aK, ez);
}`;
  var FS_MOTE = HEAD + G + FOG + `
in float vA; in vec2 vK; uniform sampler2D uZ; out vec4 o;
void main() {
  if (zOf(texture(uZ, gl_FragCoord.xy / uRes).r) < vK.y) discard;
  vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0, a;
  if (vK.x > 0.5) a = (1.0 - smoothstep(0.86, 1.0, r)) * (0.15 + 0.85 * smoothstep(0.45, 0.95, r)) + 0.9 * (1.0 - smoothstep(0.08, 0.32, length(c - vec2(-0.14, -0.16)) * 2.0));
  else a = (1.0 - smoothstep(0.7, 1.0, r)) * (0.8 + 0.2 * smoothstep(0.4, 0.95, r));
  o = vec4(SUNC * a * vA * (vK.x > 0.5 ? 0.35 : 0.22), 0.0);
}`;
  // glow: the brightest things, handed down through smaller and smaller sheets and added back
  var FS_DOWN = HEAD + G + `
uniform sampler2D uTex; uniform vec2 uPx; uniform float uCut; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = 0.25 * (texture(uTex, uv + uPx * vec2(-1.0, -1.0)).rgb + texture(uTex, uv + uPx * vec2(1.0, -1.0)).rgb + texture(uTex, uv + uPx * vec2(-1.0, 1.0)).rgb + texture(uTex, uv + uPx).rgb);
  if (uCut > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= max(l - uCut, 0.0) / max(l, 1e-5); }
  o = vec4(c, 1.0);
}`;
  var FS_UP = HEAD + G + `
uniform sampler2D uTex; uniform vec2 uPx; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, e = uPx * 0.75;
  o = vec4(0.25 * (texture(uTex, uv + vec2(-e.x, -e.y)).rgb + texture(uTex, uv + vec2(e.x, -e.y)).rgb + texture(uTex, uv + vec2(-e.x, e.y)).rgb + texture(uTex, uv + e).rgb), 1.0);
}`;
  // the film: the glass spreads the colours a little toward the corners and lets
  // less light through there; bright light rolls off instead of clipping; grain
  var FS_FILM = HEAD + G + `
uniform sampler2D uC, uB; out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, c = uv - 0.5; float r2 = dot(c, c);
  vec2 k = c * r2 * 0.005;
  vec3 col = vec3(texture(uC, uv + k).r, texture(uC, uv).g, texture(uC, uv - k).b) + texture(uB, uv).rgb * GLOW;
  col *= EXPOSE * (1.0 - 0.62 * smoothstep(0.08, 0.6, r2));
  col = clamp(col * (2.51 * col + 0.03) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
  col = pow(col, vec3(0.4545));
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col += (h2(gl_FragCoord.xy + fract(uT * 7.13) * 91.0) - 0.5) * (0.04 - 0.024 * l);
  o = vec4(col, 1.0);
}`.replace('GLOW', '0.55').replace('EXPOSE', '1.0');

  function program(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (a) { var s = gl.createShader(a[0]); gl.shaderSource(s, a[1]); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p);
    return { p: p, u: {} };
  }
  // asked only once the browser has finished building them, so the page is not held up
  function check(q) {
    var p = q.p, i, n, info;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      var log = gl.getProgramInfoLog(p) || '';
      gl.getAttachedShaders(p).forEach(function (s) { log += ' ' + (gl.getShaderInfoLog(s) || ''); });
      throw new Error(log);
    }
    for (i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { info = gl.getActiveUniform(p, i); q.u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
  }
  var P = {
    pat: program(VS_FULL, FS_PAT), back: program(VS_FULL, FS_BACK), sand: program(VS_SAND, FS_SAND), rock: program(VS_ROCK, FS_ROCK), rockD: program(VS_ROCK, FS_NONE),
    grass: program(VS_GRASS, FS_GRASS), grassD: program(VS_GRASS, FS_NONE), fish: program(VS_FISH, FS_FISH), fishD: program(VS_FISH, FS_NONE),
    beam: program(VS_FULL, FS_BEAM), coc: program(VS_FULL, FS_COC), near: program(VS_FULL, FS_NEAR), spread: program(VS_FULL, FS_SPREAD), blur: program(VS_FULL, FS_BLUR), mix: program(VS_FULL, FS_MIX),
    lens: program(VS_FULL, FS_LENS), mote: program(VS_MOTE, FS_MOTE), down: program(VS_FULL, FS_DOWN), up: program(VS_FULL, FS_UP), film: program(VS_FULL, FS_FILM)
  };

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
      len: 0.1, wide: 0.052, amp: 0.085, wave: 1.05, beat: 3.2, small: 1,
      top: [0, 0.05, 0.075, 0.09, 0.095, 0.092, 0.082, 0.066, 0.048, 0.032, 0.022],
      bot: [0, 0.055, 0.09, 0.108, 0.112, 0.105, 0.09, 0.07, 0.05, 0.032, 0.022],
      tail: [0.25, 0.14, 0.25, 0.14, 0.4],
      fins: [[-1, 0.42, 0.58, 0.5, 0.07], [1, 0.64, 0.78, 0.7, 0.05]],
      pect: [0.27, 0.12, 0.7], eye: [0.085, 0.2, 0.026, 0.2],
      back: [0.07, 0.19, 0.24], flank: [0.5, 0.6, 0.64], belly: [0.72, 0.76, 0.76], fin: [0.16, 0.22, 0.25], iris: [0.6, 0.64, 0.6], look: [0.9, 6, 40, -0.3]
    },
    // a trevally: a deep silver body, sickle fins and a hard fork of a tail
    jack: {
      len: 0.3, wide: 0.06, amp: 0.06, wave: 0.9, beat: 1.7,
      top: [0, 0.085, 0.135, 0.165, 0.178, 0.172, 0.15, 0.115, 0.075, 0.04, 0.02],
      bot: [0, 0.06, 0.11, 0.142, 0.156, 0.152, 0.132, 0.1, 0.064, 0.034, 0.02],
      tail: [0.33, 0.22, 0.33, 0.22, 0.24],
      fins: [[-1, 0.3, 0.45, 0.38, 0.04], [-1, 0.47, 0.94, 0.55, 0.07], [1, 0.52, 0.94, 0.59, 0.06]],
      pect: [0.27, 0.2, 0.3], eye: [0.09, 0.3, 0.022, 0.21],
      back: [0.13, 0.2, 0.22], flank: [0.42, 0.5, 0.53], belly: [0.64, 0.67, 0.66], fin: [0.06, 0.08, 0.085], iris: [0.52, 0.5, 0.35], look: [0.8, 0, 90, -0.3]
    },
    // the one warm thing in the tank: a golden trevally
    gold: {
      len: 0.27, wide: 0.06, amp: 0.06, wave: 0.9, beat: 1.8, like: 'jack',
      back: [0.42, 0.2, 0.02], flank: [1.0, 0.46, 0.03], belly: [1.0, 0.64, 0.11], fin: [0.9, 0.32, 0.01], iris: [0.8, 0.6, 0.13], look: [0.3, 1, 90, -0.4]
    },
    // a batfish: a tall grey disc between two long fins
    bat: {
      len: 0.23, wide: 0.042, amp: 0.045, wave: 0.8, beat: 1.25, nose: 0.5,
      top: [0, 0.13, 0.215, 0.265, 0.29, 0.29, 0.265, 0.215, 0.145, 0.075, 0.034],
      bot: [0, 0.1, 0.19, 0.25, 0.285, 0.29, 0.265, 0.21, 0.14, 0.07, 0.034],
      tail: [0.24, 0.15, 0.24, 0.15, 0.78],
      fins: [[-1, 0.24, 0.93, 0.76, 0.2], [1, 0.44, 0.93, 0.8, 0.2], [1, 0.3, 0.38, 0.46, 0.13]],
      pect: [0.3, 0.13, 0.5], eye: [0.1, 0.36, 0.024, 0.24],
      back: [0.07, 0.08, 0.075], flank: [0.3, 0.31, 0.28], belly: [0.26, 0.27, 0.23], fin: [0.02, 0.025, 0.025], iris: [0.45, 0.4, 0.21], look: [0.3, 2, 110, -0.6]
    },
    // a barracuda: a long bar of silver
    cuda: {
      len: 0.5, wide: 0.05, amp: 0.055, wave: 1.25, beat: 1.2, nose: 0.9, sect: 0.95,
      top: [0, 0.026, 0.042, 0.052, 0.058, 0.06, 0.059, 0.055, 0.048, 0.037, 0.026],
      bot: [0, 0.032, 0.052, 0.063, 0.068, 0.069, 0.066, 0.06, 0.05, 0.037, 0.026],
      tail: [0.17, 0.1, 0.17, 0.1, 0.45],
      fins: [[-1, 0.36, 0.44, 0.43, 0.04], [-1, 0.72, 0.82, 0.8, 0.05], [1, 0.73, 0.83, 0.81, 0.046], [1, 0.44, 0.5, 0.5, 0.034]],
      pect: [0.2, 0.065, 0.8], eye: [0.1, 0.25, 0.012, 0.18],
      back: [0.12, 0.185, 0.2], flank: [0.45, 0.54, 0.57], belly: [0.72, 0.76, 0.74], fin: [0.07, 0.09, 0.095], iris: [0.6, 0.6, 0.45], look: [0.85, 3, 120, -0.3]
    },
    shark: {
      len: 1.5, wide: 0.085, amp: 0.07, wave: 0.8, beat: 0.5, nose: 0.5, sect: 0.95,
      top: [0, 0.048, 0.074, 0.09, 0.097, 0.095, 0.085, 0.07, 0.052, 0.034, 0.02],
      bot: [0, 0.03, 0.06, 0.082, 0.092, 0.09, 0.078, 0.062, 0.044, 0.03, 0.018],
      tail: [0.28, 0.23, 0.13, 0.085, 0.34],
      fins: [[-1, 0.3, 0.47, 0.455, 0.14], [-1, 0.74, 0.8, 0.8, 0.04], [1, 0.58, 0.66, 0.66, 0.05], [1, 0.76, 0.82, 0.82, 0.036]],
      wing: [0.24, 0.37, 0.45, 0.2], pect: null, eye: [0.07, 0.25, 0.007, 9],
      back: [0.1, 0.115, 0.12], flank: [0.17, 0.19, 0.195], belly: [0.6, 0.64, 0.6], fin: [0.08, 0.095, 0.1], iris: [0.07, 0.07, 0.06], look: [0.04, 5, 0, -0.25]
    },
    ray: { len: 1.0, amp: 0.3, wave: 0, beat: 0.3, ray: 1, eye: [0, 0, 0, 9],
      back: [0.02, 0.024, 0.027], flank: [0.03, 0.035, 0.04], belly: [0.6, 0.64, 0.6], fin: [0.02, 0.024, 0.027], iris: [0, 0, 0], look: [0.04, 4, 0, -0.2] }
  };
  Object.keys(KIND).forEach(function (k) {
    var K = KIND[k], Q = K.like && KIND[K.like];
    if (Q) ['top', 'bot', 'tail', 'fins', 'pect', 'eye'].forEach(function (f) { K[f] = Q[f]; });
  });

  // ── building a body ──
  // every point's normal is the mean of the faces round it
  function normals(V, I, st) {
    var i, a0, a1, a2;
    for (i = 0; i < I.length; i += 3) {
      a0 = I[i] * st; a1 = I[i + 1] * st; a2 = I[i + 2] * st;
      var ux = V[a1] - V[a0], uy = V[a1 + 1] - V[a0 + 1], uz = V[a1 + 2] - V[a0 + 2], vx = V[a2] - V[a0], vy = V[a2 + 1] - V[a0 + 1], vz = V[a2 + 2] - V[a0 + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      V[a0 + 3] += nx; V[a0 + 4] += ny; V[a0 + 5] += nz; V[a1 + 3] += nx; V[a1 + 4] += ny; V[a1 + 5] += nz; V[a2 + 3] += nx; V[a2 + 4] += ny; V[a2 + 5] += nz;
    }
  }
  // the profile at s, eased between its eleven stations
  function ease(a, s) {
    var u = clamp(s, 0, 1) * 10, i = Math.min(9, u | 0), t = u - i, p0 = a[Math.max(0, i - 1)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(10, i + 2)];
    return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  }
  function build(K) {
    var V = [], I = [], NR = K.small ? 10 : 20;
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
      var NS = K.small ? 16 : 36, nose = K.nose || 0.62, deep = 0, sq = K.sect || 1.15;
      var hgt = function (a, s) { return s < 0.1 ? ease(a, 0.1) * Math.pow(s / 0.1, nose) : Math.max(0, ease(a, s)); };
      var top = function (s) { return hgt(K.top, s); }, bot = function (s) { return hgt(K.bot, s); };
      for (i = 0; i <= 10; i++) deep = Math.max(deep, K.top[i] + K.bot[i]);
      var wid = function (s) { return K.wide * Math.pow((top(s) + bot(s)) / deep, 0.8) * (1 - 0.3 * s * s); };
      // the body is not round: it narrows to a ridge along the back and a keel along the belly
      for (i = 0; i <= NS; i++) {
        var s = i / NS; s = 0.6 * s + 0.4 * s * s * (3 - 2 * s);
        var ht = top(s), hb = bot(s), w = wid(s);
        for (j = 0; j < NR; j++) { var an = j / NR * 6.2832, sn = Math.sin(an), cz = Math.cos(an); vert(0.5 - s, sn * (sn > 0 ? ht : hb), (cz < 0 ? -1 : 1) * Math.pow(Math.abs(cz), sq) * w, sn, 0, s); }
      }
      for (i = 0; i < NS; i++) for (j = 0; j < NR; j++) { var p0 = i * NR + j, q0 = i * NR + (j + 1) % NR; I.push(p0, p0 + NR, q0, q0, p0 + NR, q0 + NR); }
      // a fin stands on a line along the body, rises fast to its tip and falls away behind it; the tip leans back
      var fin = function (from, to, tip, h, rooty, rootz, uy, uz) {
        var M = 12, base = V.length / 9, pk = Math.min(0.94, (tip - from) / (to - from)), k;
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
          var cx = 0.5 - st + dx / dl * L * u, cy = -bot(st) * 0.25 + dy / dl * L * u, cz2 = sd * wid(st) * 0.9 + dz / dl * L * u;
          vert(cx - dy / wl * hw, cy + dx / wl * hw, cz2, u, 2, 0.3); vert(cx + dy / wl * hw, cy - dx / wl * hw, cz2, u, 2, 0.7);
        }
        strip(base, 5);
      });
      // where the eye sits, and where the gill cover ends, for the shader
      K.eyeAt = [0.5 - K.eye[0], top(K.eye[0]) * K.eye[1], K.eye[2], K.eye[3]];
    }
    normals(V, I, 9);
    var n = V.length / 9;
    for (i = 0; i < n; i++) {
      var o = i * 9, l = Math.sqrt(V[o + 3] * V[o + 3] + V[o + 4] * V[o + 4] + V[o + 5] * V[o + 5]) || 1;
      // turned to face out
      var flip = V[o + 7] < 0.5 && (K.ray ? V[o + 4] * V[o + 6] < 0 : V[o + 4] * V[o + 1] + V[o + 5] * V[o + 2] < 0) ? -1 : 1;
      V[o + 3] *= flip / l; V[o + 4] *= flip / l; V[o + 5] *= flip / l;
    }
    // the nose is one point: its normals open like a cone
    if (!K.ray) for (i = 0; i < NR; i++) { var an2 = i / NR * 6.2832; V[i * 9 + 3] = 0.75; V[i * 9 + 4] = 0.66 * Math.sin(an2); V[i * 9 + 5] = 0.66 * Math.cos(an2); }
    K.vao = gl.createVertexArray(); gl.bindVertexArray(K.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    for (i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    K.cap = 0; K.n = 0; K.ni = I.length; K.ib = gl.createBuffer();
  }
  // room for every fish of a kind: where it is, how it is turned, how it swims, its own number
  function room(K, cap) {
    K.cap = cap; K.inst = new Float32Array(cap * 16);
    gl.bindVertexArray(K.vao); gl.bindBuffer(gl.ARRAY_BUFFER, K.ib); gl.bufferData(gl.ARRAY_BUFFER, K.inst.byteLength, gl.DYNAMIC_DRAW);
    for (var i = 0; i < 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(3 + i, 1); }
  }
  var kinds = [];

  // ── the stones, the grass and the sand ──
  // a stone starts as a ball and is pushed in and out by a slow unevenness, with
  // ridges where two of its lumps meet. each is made once, when the page opens.
  function lump(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
    function h(a, b, c) { var n = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    var a = h(xi, yi, zi), b = h(xi + 1, yi, zi), c = h(xi, yi + 1, zi), d = h(xi + 1, yi + 1, zi), e = h(xi, yi, zi + 1), f = h(xi + 1, yi, zi + 1), g = h(xi, yi + 1, zi + 1), k = h(xi + 1, yi + 1, zi + 1);
    a += (b - a) * fx; c += (d - c) * fx; e += (f - e) * fx; g += (k - g) * fx; a += (c - a) * fy; e += (g - e) * fy;
    return a + (e - a) * fz;
  }
  // the same run of numbers every time, so a stone is the same stone on every visit
  function dice(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function ball(sub) {
    var t = (1 + Math.sqrt(5)) / 2, V = [-1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0, 0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1];
    var F = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
    var i, s, mid, F2;
    function unit(o) { var l = Math.sqrt(V[o] * V[o] + V[o + 1] * V[o + 1] + V[o + 2] * V[o + 2]); V[o] /= l; V[o + 1] /= l; V[o + 2] /= l; }
    function half(a, b) {
      var k = a < b ? a * 100000 + b : b * 100000 + a;
      if (mid[k] === undefined) { V.push(V[a * 3] + V[b * 3], V[a * 3 + 1] + V[b * 3 + 1], V[a * 3 + 2] + V[b * 3 + 2]); mid[k] = V.length / 3 - 1; unit(mid[k] * 3); }
      return mid[k];
    }
    for (i = 0; i < 36; i += 3) unit(i);
    for (s = 0; s < sub; s++) {
      mid = {}; F2 = [];
      for (i = 0; i < F.length; i += 3) { var a = F[i], b = F[i + 1], c = F[i + 2], ab = half(a, b), bc = half(b, c), ca = half(c, a); F2.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca); }
      F = F2;
    }
    return { V: V, F: F };
  }
  // where the stones stand, for a window 16 wide and 10 high: x, z, size, how tall for its width, which one, how finely made.
  // the tall ones stand behind everything that swims; the ones among the fish stay low.
  var STONES = [[-4.2, 7.6, 1.9, 1.25, 1, 4], [-2.0, 8.6, 1.3, 1.0, 2, 4], [3.7, 7.7, 1.7, 1.3, 3, 4], [1.0, 9.2, 1.2, 0.9, 4, 4], [5.7, 6.9, 1.3, 1.6, 5, 4], [-5.9, 6.8, 1.25, 1.7, 6, 4],
    [-2.4, 4.7, 0.5, 0.62, 7, 4], [2.3, 4.2, 0.4, 0.6, 8, 4], [0.5, 5.9, 0.46, 0.6, 9, 4], [-0.95, 3.75, 0.2, 0.6, 10, 3], [3.5, 5.3, 0.55, 0.62, 11, 4]];
  var stones = [], stoneVao = null, stoneAt = new Float32Array(48);
  function quarry() {
    var V = [], I = [];
    STONES.forEach(function (S) {
      var B = ball(phone ? Math.min(S[5], 4) : S[5]), base = V.length / 7, sd = S[4] * 17.3, i, k, st = { x: S[0], z: S[1], r: S[2], y: -1.75 + S[2] * S[3] * 0.3, first: I.length, n: B.F.length };
      // the flat faces: which way each one looks, and how deep it cuts
      var rn = dice(S[4] * 7919), cuts = [];
      var big = S[2] > 1, nc = big ? 28 : 15;      // a big formation gets many shallow chips, so it stays a crag and not a slab
      for (k = 0; k < nc; k++) { var cy = rn() * 2 - 1, ca = rn() * 6.2832, cr = Math.sqrt(1 - cy * cy); cuts.push([cr * Math.cos(ca), cy, cr * Math.sin(ca), big ? 0.92 + 0.22 * rn() : 0.72 + 0.34 * rn()]); }
      for (i = 0; i < B.V.length; i += 3) {
        var x = B.V[i], y = B.V[i + 1], z = B.V[i + 2], a = lump(x * 1.5 + sd, y * 1.5, z * 1.5), b = lump(x * 3.1, y * 3.1 + sd, z * 3.1), c = lump(x * 0.8, y * 0.8, z * 0.8 + sd);
        var r = 0.62 + 0.5 * c + 0.36 * (1 - Math.abs(2 * a - 1)) + 0.16 * (1 - Math.abs(2 * b - 1)), spread = 1 + 0.3 * Math.max(0, -y), full = r;
        for (k = 0; k < nc; k++) { var dn = x * cuts[k][0] + y * cuts[k][1] + z * cuts[k][2]; if (dn > 0.05) r = Math.min(r, cuts[k][3] / dn * (0.94 + 0.12 * b)); }
        V.push(x * r * S[2] * spread, y * r * S[2] * S[3], z * r * S[2] * spread, 0, 0, 0, 0.5 + 0.5 * clamp(1.6 * r / full - 0.6, 0, 1));
      }
      // every face is wound the same way, as seen from outside
      for (i = 0; i < B.F.length; i += 3) {
        var p0 = (B.F[i] + base) * 7, p1 = (B.F[i + 1] + base) * 7, p2 = (B.F[i + 2] + base) * 7;
        var ux = V[p1] - V[p0], uy = V[p1 + 1] - V[p0 + 1], uz = V[p1 + 2] - V[p0 + 2], vx = V[p2] - V[p0], vy = V[p2 + 1] - V[p0 + 1], vz = V[p2 + 2] - V[p0 + 2];
        var out = (uy * vz - uz * vy) * V[p0] + (uz * vx - ux * vz) * V[p0 + 1] + (ux * vy - uy * vx) * V[p0 + 2] > 0;
        I.push(B.F[i] + base, B.F[i + (out ? 1 : 2)] + base, B.F[i + (out ? 2 : 1)] + base);
      }
      stones.push(st);
    });
    normals(V, I, 7);
    for (var i = 0; i < V.length; i += 7) {
      var l = Math.sqrt(V[i + 3] * V[i + 3] + V[i + 4] * V[i + 4] + V[i + 5] * V[i + 5]) || 1;
      if (V[i + 3] * V[i] + V[i + 4] * V[i + 1] + V[i + 5] * V[i + 2] < 0) l = -l;      // turned to face out
      V[i + 3] /= l; V[i + 4] /= l; V[i + 5] /= l;
    }
    stoneVao = gl.createVertexArray(); gl.bindVertexArray(stoneVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW);
  }
  // the grass grows in clumps: x, z, how many blades, shortest, tallest, how far the clump spreads.
  // two clumps stand right before the lens, out of focus, one at each side of the picture.
  var CLUMPS = [[-1.0, 0.9, 14, 1.25, 1.75, 0.14, -1], [1.02, 1.0, 11, 1.2, 1.65, 0.14, 1], [-2.9, 4.5, 34, 0.5, 1.1, 0.5], [2.95, 4.6, 30, 0.5, 1.2, 0.5],
    [-3.4, 6.0, 40, 0.8, 1.6, 0.7], [4.4, 6.1, 36, 0.8, 1.7, 0.7], [0.7, 6.5, 26, 0.4, 0.9, 0.5], [-0.9, 3.8, 10, 0.25, 0.55, 0.22]];
  var blades = [], grassVao = null, grassBuf = null, grassNi = 0;
  function meadow() {
    var NSEG = 12, V = [], I = [], i;
    for (i = 0; i <= NSEG; i++) V.push(i / NSEG, -1, i / NSEG, 1);
    for (i = 0; i < NSEG; i++) { var a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    CLUMPS.forEach(function (C) {
      for (var k = 0; k < (phone ? Math.ceil(C[2] * 0.6) : C[2]); k++) {
        var r = Math.sqrt(Math.random()) * C[5], an = rnd(0, 6.2832), h = rnd(C[3], C[4]);
        blades.push({ near: C[6], x: C[0], dx: Math.cos(an) * r, z: C[1] + Math.sin(an) * r * (C[6] ? 0.4 : 1), h: h, w: (C[6] ? 0.022 : 0.026 + h * 0.012) * rnd(0.7, 1.3),
          dir: C[6] ? (C[6] < 0 ? Math.PI : 0) + rnd(-0.4, 0.4) : rnd(-0.6, 0.6) + 0.3, lean: C[6] ? rnd(0.1, 0.3) : rnd(0.2, 0.6), ph: rnd(0, 6.2832), tone: Math.random() });
      }
    });
    grassVao = gl.createVertexArray(); gl.bindVertexArray(grassVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    grassBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, grassBuf); gl.bufferData(gl.ARRAY_BUFFER, blades.length * 32, gl.DYNAMIC_DRAW);
    for (i = 0; i < 2; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    grassNi = I.length;
  }
  var sandVao = null, sandNi = 0;
  function beach() {
    var NX = 72, NZ = 64, V = new Float32Array((NX + 1) * (NZ + 1) * 2), I = new Uint16Array(NX * NZ * 6), i, j, k = 0;
    for (j = 0; j <= NZ; j++) { var z = 0.3 + 13.7 * Math.pow(j / NZ, 1.5); for (i = 0; i <= NX; i++) { V[k++] = (i / NX - 0.5) * 2 * (4 + z * 1.5); V[k++] = z; } }
    for (k = 0, j = 0; j < NZ; j++) for (i = 0; i < NX; i++) { var p = j * (NX + 1) + i; I[k++] = p; I[k++] = p + NX + 1; I[k++] = p + 1; I[k++] = p + 1; I[k++] = p + NX + 1; I[k++] = p + NX + 2; }
    sandVao = gl.createVertexArray(); gl.bindVertexArray(sandVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    sandNi = I.length;
  }

  // ── the eye, and the sheets the picture is made on ──
  var W = 0, H = 0, F = 1, cw = 2, ch = 2, hw = 2, hh = 2, bw = 2, bh = 2, fw = 2, fh = 2, coarse = 1, camx = 0, camy = 0, ptx = 0, pty = 0, scrollSink = 0, T = 0, shx = 0, shy = 0, focus = 2.5;
  var none = gl.createVertexArray(), made = [], sceneFb, resFb, resC, resZ, beamFb, beamT, cocFb, cocT, nearA, nearB, blurFb, blurT, outFb, outT, sheetFb, sheetT, glows = [], lampFb, lampT, patFb, patT;
  var LD = [0.14296, 0.95307, 0.26686], LX = [0, 0, 0], LY = [0, 0, 0], LZ = [0, 0, 0], LC = [0, 0.2, 4.2], lamp4 = [0, 0, 1, 1], map4 = [0, 0, 7.5, 0], bub = [0, 0], ax = 1, beams = 0.04;
  function sheetOf(w, h, fmt, lin) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function frameOf(col, dep) {
    var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (col) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, col, 0);
    if (dep) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dep, 0);
    return f;
  }
  function keep(kind, x) { made.push([kind, x]); return x; }
  function own(w, h, lin) { var t = keep('t', sheetOf(w, h, gl.RGBA16F, lin !== false)); return { t: t, f: keep('f', frameOf(t)), w: w, h: h }; }
  function hold(fmt, w, h, n) { var r = keep('r', gl.createRenderbuffer()); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (n) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h); return r; }
  function size() {
    W = window.innerWidth; H = window.innerHeight; F = H * 0.95;
    // a pixel budget: a very large or very sharp screen is drawn a little coarser, not slower
    var dpr = Math.min(window.devicePixelRatio || 1, phone ? 2 : 1.5, Math.sqrt((phone ? 0.9e6 : 2.1e6) / (W * H))) * coarse, s, i;
    cw = cv.width = Math.max(2, Math.round(W * dpr)); ch = cv.height = Math.max(2, Math.round(H * dpr));
    hw = (cw + 1) >> 1; hh = (ch + 1) >> 1; bw = Math.max(2, Math.round(cw / (phone ? 3 : 2))); bh = Math.max(2, Math.round(ch / (phone ? 3 : 2)));
    fw = Math.max(2, Math.round(cw * 0.2)); fh = Math.max(2, Math.round(ch * 0.2));
    made.forEach(function (m) { if (m[0] === 't') gl.deleteTexture(m[1]); else if (m[0] === 'f') gl.deleteFramebuffer(m[1]); else gl.deleteRenderbuffer(m[1]); });
    made.length = 0;
    // the scene is drawn with every edge taken several times over, then settled into one sheet and its depths
    resC = keep('t', sheetOf(cw, ch, gl.RGBA16F, true)); resZ = keep('t', sheetOf(cw, ch, gl.DEPTH_COMPONENT24, false)); resFb = keep('f', frameOf(resC, resZ));
    if (MS) {
      sceneFb = keep('f', gl.createFramebuffer()); gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFb);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, hold(gl.RGBA16F, cw, ch, MS));
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, hold(gl.DEPTH_COMPONENT24, cw, ch, MS));
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { MS = 0; sceneFb = resFb; }
    } else sceneFb = resFb;
    s = own(bw, bh, false); beamFb = s.f; beamT = s.t;
    s = own(hw, hh); cocFb = s.f; cocT = s.t; s = own(hw, hh); blurFb = s.f; blurT = s.t;
    nearA = own((hw + 3) >> 2, (hh + 3) >> 2); nearB = own(nearA.w, nearA.h);
    s = own(cw, ch); outFb = s.f; outT = s.t;
    s = own(fw, fh); sheetFb = s.f; sheetT = s.t;
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, hold(gl.DEPTH_COMPONENT16, fw, fh, 0));
    glows.length = 0;
    for (i = 0, s = { w: cw, h: ch }; i < 5 && Math.min(s.w, s.h) > 24; i++) { s = own((s.w + 1) >> 1, (s.h + 1) >> 1); glows.push(s); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    layout();
  }
  // half the width of the view at depth z
  function half(z) { return W / 2 / F * z; }
  // a narrow window sees a narrow tank: the stones, the grass and the lamp move in with its sides
  function layout() {
    var i, d;
    ax = clamp(W / H / 1.6, 0.42, 1.3);
    beams = 0.04 * clamp(0.3 + 0.7 * ax, 0.55, 1);
    var sx = 2.3 * clamp(ax, 0.55, 1.2), sz = 3.0, rx = 5.4 * ax + 1.2, ry = 5.3, rz = 5.1, l = Math.sqrt(LD[1] * LD[1] + LD[0] * LD[0]);
    lamp4 = [1.8 * ax, 4.0, 1 / (2 * sx * sx), 1 / (2 * sz * sz)]; map4 = [lamp4[0], lamp4[1] + 1.0, 7.5, 0]; bub = [3.0 * ax, 5.0];
    // the lamp's own view of the tank: across, along, and down its light
    var R = [-LD[1] / l, LD[0] / l, 0], U = [LD[1] * R[2] - LD[2] * R[1], LD[2] * R[0] - LD[0] * R[2], LD[0] * R[1] - LD[1] * R[0]];
    for (i = 0; i < 3; i++) { LX[i] = R[i] / rx; LY[i] = U[i] / ry; LZ[i] = LD[i] / rz; }
    for (i = 0; i < 12; i++) {
      var st = stones[i];
      if (st) { st.at = [st.x * ax, st.y, st.z]; stoneAt[i * 4] = st.x * ax; stoneAt[i * 4 + 1] = st.z; stoneAt[i * 4 + 2] = st.r; }
      else { stoneAt[i * 4] = 1e3; stoneAt[i * 4 + 1] = 1e3; stoneAt[i * 4 + 2] = 0.01; }
    }
    d = new Float32Array(blades.length * 8);
    for (i = 0; i < blades.length; i++) {
      var b = blades[i];
      d[i * 8] = (b.near ? b.x * half(b.z) : b.x * ax) + b.dx; d[i * 8 + 1] = b.z; d[i * 8 + 2] = b.h; d[i * 8 + 3] = b.w;
      d[i * 8 + 4] = b.dir; d[i * 8 + 5] = b.lean; d[i * 8 + 6] = b.ph; d[i * 8 + 7] = b.tone;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, grassBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
  }

  // ── who is in the tank ──
  // a swimmer steers toward a point, usually one beyond the far side of the view, so
  // it swims past, turns out of sight and comes back at another depth. its band is
  // the water it keeps to: nearest, farthest, and how low and high in the view.
  var swimmers = [], bodies = [];
  function swimmer(K, band, o) {
    var s = { K: K, band: band, len: K.len * rnd(0.86, 1.14), cruise: o.v, v: o.v, turn: o.turn || 0.7, out: o.out || 0.5,
      side: Math.random() < 0.5 ? -1 : 1, yaw: 0, yawv: 0, pitch: 0, phase: rnd(0, 6), seed: rnd(0, 6), clock: rnd(0, 20), wait: 0, bold: o.bold || 0, tone: (o.tone || 1) * rnd(0.88, 1.08), glide: 1 };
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
    // burst and coast: a few strong beats, then the body is held nearly still and it slides
    var want = s.cruise * (1 + 0.28 * Math.sin(s.clock * 0.7 + s.seed) + 0.1 * Math.sin(s.clock * 1.9 + s.seed * 3));
    s.glide += (clamp(0.75 + 2.2 * (want - s.v) / s.cruise, 0.3, 1.35) - s.glide) * Math.min(1, dt * 3);
    s.v += (want - s.v) * Math.min(1, dt * 1.5);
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
        seed: rnd(0, 6), phase: rnd(0, 6), tone: L.tone * rnd(0.82, 1.1), x: 0, y: 0, z: 1, yaw: 0, yawv: 0, pitch: 0, glide: 1, own: rnd(0.8, 1.2) };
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
      // no fish holds its place exactly: each drifts in the school at its own slow pace
      var k = L.kids[i], lat = k.lat + Math.sin(T * 0.6 * k.own + k.seed) * 0.03 + Math.sin(T * 0.17 + k.seed * 4) * 0.03;
      wake(L, k.lag + 0.05); var ax0 = sp[0], ay = sp[1], az = sp[2];
      wake(L, k.lag + Math.sin(T * 0.23 * k.own + k.seed * 2) * 0.03);
      var yaw = Math.atan2(-(sp[2] - az), sp[0] - ax0), dd = Math.sqrt((sp[0] - ax0) * (sp[0] - ax0) + (sp[2] - az) * (sp[2] - az)) || 1e-6;
      k.x = sp[0] + Math.sin(yaw) * lat; k.z = Math.max(0.8, sp[2] + Math.cos(yaw) * lat); k.y = sp[1] + k.up + Math.sin(T * 0.45 * k.own + k.seed * 2) * 0.02;
      var dy = Math.atan2(Math.sin(yaw - k.yaw), Math.cos(yaw - k.yaw));
      k.yawv += (clamp(dy / Math.max(dt, 1e-3), -1.5, 1.5) - k.yawv) * Math.min(1, dt * 3);
      k.yaw = yaw; k.pitch = clamp((sp[1] - ay) / dd, -0.3, 0.3);
      k.glide = L.glide * (0.85 + 0.3 * Math.sin(T * 0.9 * k.own + k.seed * 5) * 0.5);
      k.phase += dt * 6.2832 * k.own * (k.K.beat * (0.5 + 0.5 * L.v / L.cruise) + Math.abs(L.yawv) * 0.6);
    }
  }
  // a pass: something crosses right in front of the eye, large, dim and out of focus
  var pass = { live: false, wait: rnd(3, 7), kids: [] };
  function startPass() {
    var pick = [KIND.shiner, KIND.shiner, KIND.jack, KIND.bat, KIND.cuda], K = pick[(Math.random() * pick.length) | 0];
    var dir = Math.random() < 0.5 ? 1 : -1, z = rnd(0.42, 0.72), n = K === KIND.shiner ? 3 + ((Math.random() * 4) | 0) : 1, i;
    pass.kids.length = 0;
    for (i = 0; i < n; i++) {
      pass.kids.push({ K: K, len: K.len * rnd(0.9, 1.1), x: -dir * (half(z) + K.len * 1.3 + i * rnd(0.04, 0.1)), y: rnd(-0.26, 0.2) + (n > 1 ? rnd(-0.06, 0.06) : 0),
        z: z + rnd(-0.05, 0.08) * (n > 1 ? 1 : 0), yaw: (dir > 0 ? 0 : Math.PI) + rnd(-0.2, 0.2), pitch: rnd(-0.05, 0.05), phase: rnd(0, 6), seed: rnd(0, 6), tone: 0.8 });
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
    schools.push(school(KIND.shiner, Math.round(90 * q), [1.7, 3.0, -0.6, 0.6], { v: 0.3, turn: 0.75, out: 1.1, long: 1.3, wide: 0.26, tall: 0.18, bold: 0.22 }));
    schools.push(school(KIND.shiner, Math.round(80 * q), [3.4, 5.0, -0.45, 0.75], { v: 0.34, turn: 0.6, out: 1.5, long: 1.7, wide: 0.42, tall: 0.3 }));
    schools.push(school(KIND.jack, phone ? 3 : 5, [1.5, 2.8, -0.55, 0.5], { v: 0.17, turn: 0.5, out: 0.9, long: 1.0, wide: 0.3, tall: 0.22, bold: 0.25 }));
    var solo = [
      [KIND.bat, [1.25, 2.4, -0.6, 0.4], { v: 0.085, turn: 0.5, out: 0.45, bold: 0.2 }],
      [KIND.bat, [1.8, 3.0, -0.65, 0.5], { v: 0.075, turn: 0.45, out: 0.45 }],
      [KIND.gold, [1.2, 2.2, -0.5, 0.45], { v: 0.14, turn: 0.6, out: 0.5, bold: 0.25 }],
      [KIND.cuda, [2.0, 3.0, -0.2, 0.65], { v: 0.19, turn: 0.35, out: 0.9, bold: 0.2 }],
      [KIND.bat, [3.3, 4.4, -0.5, 0.6], { v: 0.08, turn: 0.4, out: 0.5 }],
      [KIND.cuda, [3.3, 4.6, -0.3, 0.7], { v: 0.2, turn: 0.3, out: 1.0 }],
      [KIND.shark, [2.8, 4.4, -0.4, 0.6], { v: 0.3, turn: 0.2, out: 2.2 }],
      [KIND.ray, [3.2, 4.6, 0.4, 0.9], { v: 0.2, turn: 0.2, out: 1.6 }]
    ];
    solo.forEach(function (a, i) { if (phone && (i === 1 || i === 4 || i === 5)) return; bodies.push(swimmer(a[0], a[1], a[2])); });
    // room for every fish of each kind, and a few more for a pass against the lens
    kinds.forEach(function (K) { var n = 8; bodies.forEach(function (b) { if (b.K === K) n++; }); room(K, n); });
    // motes and bubbles: four random numbers each, and which of the two it is
    var nm = phone ? 130 : 260, nb = 26, d = new Float32Array((nm + nb) * 5);
    for (i = 0; i < nm + nb; i++) { d[i * 5] = Math.random(); d[i * 5 + 1] = Math.random(); d[i * 5 + 2] = Math.random(); d[i * 5 + 3] = Math.random(); d[i * 5 + 4] = i < nm ? 0 : 1; }
    moteN = nm + nb; moteVao = gl.createVertexArray(); gl.bindVertexArray(moteVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
  }

  // ── a frame ──
  // one program, told where the eye and the lamp are; lamp: drawn as the lamp sees it
  function use(p, w, h, lamp) {
    var u = p.u; gl.useProgram(p.p);
    gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uT, T); gl.uniform3f(u.uCam, camx, camy, 0); gl.uniform1f(u.uPass, lamp ? 1 : 0);
    gl.uniform4f(u.uProj, 1.9 * h / w, 1.9, 1.005, -0.2005); gl.uniform2f(u.uShift, shx, shy);
    gl.uniform3fv(u.uL, LD); gl.uniform3fv(u.uLx, LX); gl.uniform3fv(u.uLy, LY); gl.uniform3fv(u.uLz, LZ); gl.uniform3fv(u.uLc, LC); gl.uniform4fv(u.uLamp, lamp4);
    // the lens: the distance that is sharp, how fast things go soft away from it, and the widest blur it draws
    gl.uniform3f(u.uLens, focus, 0.014 * ch, 0.02 * ch);
    gl.uniform4fv(u.uMap, map4);
    if (u.uSh) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, lampT); gl.uniform1i(u.uSh, 7); }
    if (u.uPat) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, patT); gl.uniform1i(u.uPat, 6); }
    return u;
  }
  function onto(p, f, w, h) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); return use(p, w, h); }
  function bind(unit, t, loc) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); }
  function tri() { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function put(b) {
    var K = b.K; if (K.n >= K.cap) return;
    var a = K.inst, o = K.n++ * 16, yv = b.yawv || 0;
    a[o] = b.x; a[o + 1] = clamp(b.y, -1.2 + b.len * 0.1, 2.0); a[o + 2] = b.z; a[o + 3] = b.len;
    a[o + 4] = b.yaw; a[o + 5] = Math.atan(b.pitch || 0); a[o + 6] = K.ray ? clamp(yv * 1.6, -0.5, 0.5) : clamp(-yv * 0.3, -0.25, 0.25); a[o + 7] = b.phase;
    a[o + 8] = K.amp * (K.ray ? 1 : b.glide || 1); a[o + 9] = K.wave; a[o + 10] = clamp(-yv * 0.2, -0.15, 0.15); a[o + 11] = b.tone || 1;
    a[o + 12] = b.seed || 0;
  }
  function gatherFish(list) {
    var i, K;
    for (i = 0; i < kinds.length; i++) kinds[i].n = 0;
    for (i = 0; i < list.length; i++) put(list[i]);
    for (i = 0; i < kinds.length; i++) { K = kinds[i]; if (K.n) { gl.bindBuffer(gl.ARRAY_BUFFER, K.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, K.inst, 0, K.n * 16); } }
  }
  function fish(p, w, h, lamp) {
    var u = use(p, w, h, lamp), i, K;
    for (i = 0; i < kinds.length; i++) {
      K = kinds[i]; if (!K.n) continue;
      gl.uniform3fv(u.uBack, K.back); gl.uniform3fv(u.uFlank, K.flank); gl.uniform3fv(u.uBelly, K.belly); gl.uniform3fv(u.uFin, K.fin); gl.uniform3fv(u.uIris, K.iris);
      gl.uniform4fv(u.uEye, K.eyeAt); gl.uniform4fv(u.uLook, K.look); gl.uniform1f(u.uRay, K.ray ? 1 : 0);
      gl.bindVertexArray(K.vao); gl.drawElementsInstanced(gl.TRIANGLES, K.ni, gl.UNSIGNED_SHORT, 0, K.n);
    }
  }
  // everything solid: the stones, the grass and the fish
  function solids(lamp, w, h) {
    var u = use(lamp ? P.rockD : P.rock, w, h, lamp), i;
    gl.bindVertexArray(stoneVao);
    // the eye never sees the far side of a stone (z runs into the picture here, so the near side winds clockwise)
    if (!lamp) { gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); }
    for (i = 0; i < stones.length; i++) { gl.uniform3fv(u.uOff, stones[i].at); gl.drawElements(gl.TRIANGLES, stones[i].n, gl.UNSIGNED_INT, stones[i].first * 4); }
    gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW);
    use(lamp ? P.grassD : P.grass, w, h, lamp);
    gl.bindVertexArray(grassVao); gl.drawElementsInstanced(gl.TRIANGLES, grassNi, gl.UNSIGNED_SHORT, 0, blades.length);
    // a fin is part glass: where edges are taken several times over, it is drawn on only some of them
    if (!lamp && MS) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    fish(lamp ? P.fishD : P.fish, w, h, lamp);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
  function paint() {
    var i, u, s, d;
    gatherFish(bodies);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // the light under the surface at this moment
    onto(P.pat, patFb, PAT, PAT); tri();
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    // what the lamp sees: the nearest thing along each of its rays. the rest is in shadow.
    gl.bindFramebuffer(gl.FRAMEBUFFER, lampFb); gl.viewport(0, 0, SHRES, SHRES); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 4);
    solids(true, SHRES, SHRES);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // what the eye sees: the water, the sand, and everything solid
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFb); gl.viewport(0, 0, cw, ch); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    use(P.back, cw, ch); tri();
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    u = use(P.sand, cw, ch); gl.uniform4fv(u.uRock, stoneAt); gl.bindVertexArray(sandVao); gl.drawElements(gl.TRIANGLES, sandNi, gl.UNSIGNED_SHORT, 0);
    solids(false, cw, ch);
    if (MS) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sceneFb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resFb);
      gl.blitFramebuffer(0, 0, cw, ch, 0, 0, cw, ch, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    }
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    // the shafts, then the lens
    u = onto(P.beam, beamFb, bw, bh); bind(0, resZ, u.uZ); gl.uniform1f(u.uBeams, beams); tri();
    u = onto(P.coc, cocFb, hw, hh); bind(0, resC, u.uC); bind(1, resZ, u.uZ); tri();
    u = onto(P.near, nearA.f, nearA.w, nearA.h); bind(0, cocT, u.uC); tri();
    u = onto(P.spread, nearB.f, nearB.w, nearB.h); bind(0, nearA.t, u.uC); tri();
    u = onto(P.blur, blurFb, hw, hh); bind(0, cocT, u.uC); bind(1, nearB.t, u.uN); gl.uniform2f(u.uPx, 1 / cw, 1 / ch); tri();
    u = onto(P.mix, outFb, cw, ch); bind(0, resC, u.uC); bind(1, blurT, u.uB); bind(2, beamT, u.uV); bind(3, resZ, u.uZ); gl.uniform2f(u.uVr, bw, bh); gl.uniform2f(u.uPx, 1 / cw, 1 / ch); tri();
    // a pass against the lens: drawn small on its own sheet, laid over out of focus
    if (pass.live) {
      gatherFish(pass.kids);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheetFb); gl.viewport(0, 0, fw, fh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      fish(P.fish, fw, fh);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      u = onto(P.lens, outFb, cw, ch); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      bind(0, sheetT, u.uTex); gl.uniform2f(u.uPx, 1 / fw, 1 / fh); tri();
    }
    // what hangs in the light
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    u = onto(P.mote, outFb, cw, ch); bind(0, resZ, u.uZ); gl.uniform2fv(u.uBub, bub); gl.bindVertexArray(moteVao); gl.drawArrays(gl.POINTS, 0, moteN);
    gl.disable(gl.BLEND);
    // glow: down through smaller sheets, then back up, each added to the one above
    for (i = 0, s = { t: outT, w: cw, h: ch }; i < glows.length; i++) {
      d = glows[i]; u = onto(P.down, d.f, d.w, d.h); bind(0, s.t, u.uTex); gl.uniform2f(u.uPx, 1 / s.w, 1 / s.h); gl.uniform1f(u.uCut, i ? 0 : 0.3); tri(); s = d;
    }
    gl.enable(gl.BLEND);
    for (i = glows.length - 1; i > 0; i--) { s = glows[i]; d = glows[i - 1]; u = onto(P.up, d.f, d.w, d.h); bind(0, s.t, u.uTex); gl.uniform2f(u.uPx, 1 / s.w, 1 / s.h); tri(); }
    gl.disable(gl.BLEND);
    // the film
    u = onto(P.film, null, cw, ch); bind(0, outT, u.uC); bind(1, glows[0].t, u.uB); tri();
  }
  function tick(dt) {
    T += dt;
    var i;
    for (i = 0; i < schools.length; i++) follow(schools[i], dt);
    for (i = 0; i < swimmers.length; i++) if (!swimmers[i].kids) swim(swimmers[i], dt);
    runPass(dt);
    // the eye is held, not fixed: it drifts and turns a little on its own, leans toward the pointer and sinks as the page goes down
    var k = Math.min(1, dt * 1.6);
    camx += (ptx * 0.11 + Math.sin(T * 0.11) * 0.02 - camx) * k;
    camy += (-pty * 0.07 + Math.sin(T * 0.073 + 1) * 0.012 - scrollSink - camy) * k;
    shx = 0.005 * Math.sin(T * 0.13 + 2) + 0.002 * Math.sin(T * 0.41); shy = 0.004 * Math.sin(T * 0.097) + 0.002 * Math.sin(T * 0.33 + 1);
    focus = 2.6 + 0.3 * Math.sin(T * 0.05);
  }

  var raf = 0, last = 0, shown = !document.hidden, lost = false, slow = 0;
  function frame(now) {
    raf = 0;
    // a screen that asks for more than sixty pictures a second gets every other one
    if (last && now - last < 12) { raf = requestAnimationFrame(frame); return; }
    var gap = last ? (now - last) / 1000 : 0.016, dt = Math.min(gap, 0.05); last = now;
    // a machine that cannot keep up gets a coarser sheet, a step at a time (a
    // gap of a tenth of a second or more is the browser resting, not the machine)
    if (gap > 0.024 && gap < 0.1) { if (++slow > 50 && coarse > 0.5) { coarse *= 0.8; slow = 0; size(); } }
    else if (slow > 0) slow--;
    tick(dt); paint();
    if (shown && !still && !lost) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && shown && !still && !lost) { last = 0; raf = requestAnimationFrame(frame); } }

  function start() {
    try {
      Object.keys(P).forEach(function (k) { check(P[k]); });
      Object.keys(KIND).forEach(function (k) { build(KIND[k]); kinds.push(KIND[k]); });
      quarry(); meadow(); beach();
      lampT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, lampT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHRES, SHRES);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      lampFb = frameOf(null, lampT); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      patT = sheetOf(PAT, PAT, gl.RGBA16F, true); patFb = frameOf(patT);
      size(); populate();
      // let the water settle before the first look
      for (var w = 0; w < 240; w++) tick(0.05);
      document.body.insertBefore(host, document.body.firstChild);
      paint();
    } catch (e) { if (window.console) console.error('tank: ' + e.message); return; }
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
  }
  // the programs are built off to one side; the page waits for them without stopping
  var par = gl.getExtension('KHR_parallel_shader_compile');
  (function wait() {
    if (par) for (var k in P) if (!gl.getProgramParameter(P[k].p, par.COMPLETION_STATUS_KHR)) { setTimeout(wait, 40); return; }
    start();
  })();
})();
