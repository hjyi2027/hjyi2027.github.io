// hyunjun yi — one script for every page. every part is optional:
// the pages read the same with it switched off.
//   1. shared: the bar
//   2. the tank: water, light and fish behind every page

// ── 1. shared ────────────────────────────────────────────────────────────
(function () {
  // the bar draws in to a capsule once the page has moved.
  var root = document.documentElement, moved = false;
  function onScroll() { var y = window.scrollY > 24; if (y !== moved) { moved = y; root.classList.toggle('scrolled', y); } }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
})();

// ── 2. the tank ──────────────────────────────────────────────────────────
// every page is seen from inside a dark aquarium: a lamp over the water, its
// shafts of light, motes that show where the light falls, a thread of bubbles at
// the back, and fish crossing at every depth. nothing here is a picture. a fish
// is a spine that bends the way a swimming fish bends (a wave that runs from head
// to tail, sideways, so from the side it shows as the tail closing and opening and
// the body shortening as it turns), wrapped in a profile and seen through one
// perspective lens, with fog. the far fish are out of focus because they are
// drawn small and stretched; whatever passes against the lens is blurred. plain
// canvas, no library. it stops while the tab is hidden, with reduced motion it
// draws one still frame, and without script the page keeps the water's colours.
(function () {
  var root = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var host = document.createElement('div'), G = {}, C = {};
  host.className = 'tank'; host.setAttribute('aria-hidden', 'true');
  // each sheet's sharpness, in canvas pixels per screen pixel: 0 means the screen's own
  var LAYER = [['water', 0.25], ['far', 0.6], ['mid', 0], ['near', 0.3]];
  LAYER.forEach(function (l) {
    var c = document.createElement('canvas'); c.className = 't-' + l[0];
    host.appendChild(c); C[l[0]] = c; G[l[0]] = c.getContext && c.getContext('2d');
  });
  if (!G.mid) return;
  document.body.insertBefore(host, document.body.firstChild);

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // the water: its colour from the surface down, the lamp over the tank, and how
  // much water lies in front of a thing
  var WAT = [[17, 58, 68], [8, 31, 39], [5, 16, 21], [3, 9, 12]], LAMP = [34, 66, 62], LX = 0.7, LY = -0.16, LR = 1.2;
  var wc = [0, 0, 0], wk = 0;
  // the water colour behind the point x, y on screen; wk is how much lamp reaches it
  function water(x, y) {
    var v = clamp(y / H, 0, 0.999) * 3, i = v | 0, u = v - i, a = WAT[i], b = WAT[i + 1];
    var dx = x / H - LX * W / H, dy = y / H - LY, d = Math.sqrt(dx * dx + dy * dy) / LR;
    wk = d < 1 ? (1 - d) * (1 - d) : 0;
    wc[0] = a[0] + (b[0] - a[0]) * u + LAMP[0] * wk; wc[1] = a[1] + (b[1] - a[1]) * u + LAMP[1] * wk; wc[2] = a[2] + (b[2] - a[2]) * u + LAMP[2] * wk;
  }
  function fog(z) { return 1 - Math.exp(-Math.max(0, z - 0.4) * 0.26); }
  // a colour seen through the water colour last read, at fog f and brightness m
  function ink(c, f, m) {
    return 'rgb(' + ((c[0] * m + (wc[0] - c[0] * m) * f) | 0) + ',' + ((c[1] * m + (wc[1] - c[1] * m) * f) | 0) + ',' + ((c[2] * m + (wc[2] - c[2] * m) * f) | 0) + ')';
  }
  var mx3 = [0, 0, 0];
  function mix(a, b, t) { mx3[0] = a[0] + (b[0] - a[0]) * t; mx3[1] = a[1] + (b[1] - a[1]) * t; mx3[2] = a[2] + (b[2] - a[2]) * t; return mx3; }

  // the fish. top and bot are the half-heights of the body at eleven stations from
  // nose to tail root, in body lengths. tail: upper lobe length and rise, lower lobe
  // length and drop, how far back the notch sits. fins: side (-1 back, 1 belly),
  // from, to, where the tip stands, height. pect: station, length, rest angle.
  // colours are the fish in plain light; the water and the lamp do the rest.
  var KIND = {
    // a sardine, for the schools
    shiner: {
      len: 0.1, wide: 0.09, amp: 0.085, wave: 1.05, beat: 3.2,
      top: [0, 0.05, 0.075, 0.09, 0.095, 0.092, 0.082, 0.066, 0.048, 0.032, 0.022],
      bot: [0, 0.055, 0.09, 0.108, 0.112, 0.105, 0.09, 0.07, 0.05, 0.032, 0.022],
      tail: [0.25, 0.14, 0.25, 0.14, 0.4],
      fins: [[-1, 0.42, 0.58, 0.5, 0.07], [1, 0.64, 0.78, 0.7, 0.05]],
      pect: [0.27, 0.12, 0.7], eye: [0.085, 0.3, 0.015],
      back: [30, 48, 58], flank: [100, 134, 146], belly: [148, 176, 182], fin: [62, 88, 100], lit: [176, 210, 214],
      stripe: [214, 240, 244, 0.55], sw: 0.022
    },
    // a trevally: a deep silver body, sickle fins and a hard fork of a tail
    jack: {
      len: 0.3, wide: 0.1, amp: 0.06, wave: 0.9, beat: 1.7,
      top: [0, 0.085, 0.135, 0.165, 0.178, 0.172, 0.15, 0.115, 0.075, 0.04, 0.02],
      bot: [0, 0.06, 0.11, 0.142, 0.156, 0.152, 0.132, 0.1, 0.064, 0.034, 0.02],
      tail: [0.33, 0.22, 0.33, 0.22, 0.24],
      fins: [[-1, 0.3, 0.45, 0.38, 0.04], [-1, 0.47, 0.94, 0.55, 0.07], [1, 0.52, 0.94, 0.59, 0.06]],
      pect: [0.27, 0.2, 0.3], eye: [0.09, 0.3, 0.016],
      back: [28, 44, 54], flank: [92, 122, 134], belly: [142, 166, 172], fin: [40, 60, 72], lit: [168, 204, 208],
      stripe: [204, 232, 238, 0.22], sw: 0.024
    },
    // the one warm thing in the tank: a golden trevally
    gold: {
      len: 0.27, wide: 0.1, amp: 0.06, wave: 0.9, beat: 1.8, like: 'jack',
      back: [120, 66, 24], flank: [206, 138, 62], belly: [226, 180, 116], fin: [150, 92, 40], lit: [255, 222, 168],
      stripe: [255, 226, 176, 0.22], sw: 0.024
    },
    // a batfish: a dark disc between two tall fins
    bat: {
      len: 0.23, wide: 0.07, amp: 0.045, wave: 0.8, beat: 1.25,
      top: [0, 0.13, 0.215, 0.265, 0.29, 0.29, 0.265, 0.215, 0.145, 0.075, 0.034],
      bot: [0, 0.1, 0.19, 0.25, 0.285, 0.29, 0.265, 0.21, 0.14, 0.07, 0.034],
      tail: [0.24, 0.15, 0.24, 0.15, 0.78],
      fins: [[-1, 0.24, 0.93, 0.76, 0.2], [1, 0.44, 0.93, 0.8, 0.2], [1, 0.3, 0.38, 0.46, 0.13]],
      pect: [0.3, 0.13, 0.5], eye: [0.1, 0.36, 0.017],
      back: [20, 32, 40], flank: [40, 58, 68], belly: [26, 40, 50], fin: [18, 30, 38], lit: [130, 170, 176],
      stripe: [150, 186, 192, 0.12], sw: 0.06
    },
    // a barracuda: a long bar of silver
    cuda: {
      len: 0.5, wide: 0.055, amp: 0.055, wave: 1.25, beat: 1.2,
      top: [0, 0.026, 0.042, 0.052, 0.058, 0.06, 0.059, 0.055, 0.048, 0.037, 0.026],
      bot: [0, 0.032, 0.052, 0.063, 0.068, 0.069, 0.066, 0.06, 0.05, 0.037, 0.026],
      tail: [0.17, 0.1, 0.17, 0.1, 0.45],
      fins: [[-1, 0.36, 0.44, 0.43, 0.04], [-1, 0.72, 0.82, 0.8, 0.05], [1, 0.73, 0.83, 0.81, 0.046], [1, 0.44, 0.5, 0.5, 0.034]],
      pect: [0.2, 0.065, 0.8], eye: [0.065, 0.2, 0.011],
      back: [30, 46, 56], flank: [104, 132, 142], belly: [152, 174, 180], fin: [48, 68, 80], lit: [170, 204, 208],
      stripe: [200, 226, 232, 0.34], sw: 0.014
    },
    shark: {
      len: 1.5, wide: 0.12, amp: 0.07, wave: 0.8, beat: 0.5,
      top: [0, 0.048, 0.074, 0.09, 0.097, 0.095, 0.085, 0.07, 0.052, 0.034, 0.02],
      bot: [0, 0.03, 0.06, 0.082, 0.092, 0.09, 0.078, 0.062, 0.044, 0.03, 0.018],
      tail: [0.28, 0.23, 0.13, 0.085, 0.34],
      fins: [[-1, 0.3, 0.47, 0.455, 0.14], [-1, 0.74, 0.8, 0.8, 0.04], [1, 0.58, 0.66, 0.66, 0.05], [1, 0.76, 0.82, 0.82, 0.036], [1, 0.24, 0.37, 0.45, 0.15]],
      pect: null, eye: [0.07, 0.2, 0.006],
      back: [26, 40, 50], flank: [46, 64, 74], belly: [112, 132, 140], fin: [24, 38, 48], lit: [128, 166, 172],
      stripe: null, sw: 0
    },
    ray: { len: 1.0, beat: 0.3, ray: 1, back: [16, 28, 36], lit: [120, 160, 166] }
  };
  Object.keys(KIND).forEach(function (k) {
    var K = KIND[k], P = K.like && KIND[K.like];
    if (P) ['top', 'bot', 'tail', 'fins', 'pect', 'eye'].forEach(function (f) { K[f] = P[f]; });
  });

  // ── the eye ──
  var W = 0, H = 0, F = 1, camx = 0, camy = 0, ptx = 0, pty = 0, scrollSink = 0, T = 0;
  function size() {
    W = window.innerWidth; H = window.innerHeight; F = H * 0.95;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    // a pixel budget: a very large window is drawn a little coarser, not slower
    dpr = Math.min(dpr, Math.sqrt(4.2e6 / (W * H)));
    LAYER.forEach(function (l) {
      var s = l[1] || dpr, c = C[l[0]];
      c.width = Math.max(2, Math.round(W * s)); c.height = Math.max(2, Math.round(H * s));
      G[l[0]].setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
    });
  }
  // half the width of the view at depth z
  function half(z) { return W / 2 / F * z; }

  // ── drawing one fish ──
  var N = 10, PX = new Float32Array(N + 1), PY = new Float32Array(N + 1), HT = new Float32Array(N + 1), HB = new Float32Array(N + 1), WV = new Float32Array(N + 1);
  function prof(a, s) { var u = s * 10, i = u | 0; return i >= 10 ? a[10] : a[i] + (a[i + 1] - a[i]) * (u - i); }
  function at(A, s, n) { var u = s * n, i = u | 0; return i >= n ? A[n] : A[i] + (A[i + 1] - A[i]) * (u - i); }

  function drawFish(g, b) {
    var K = b.K;
    if (K.ray) { drawRay(g, b); return; }
    var len = b.len, cy = Math.cos(b.yaw), sy = Math.sin(b.yaw);
    // head on, a fish is its own cross-section (below) with a little of its length behind it
    var c = Math.abs(cy) < 0.18 ? (cy < 0 ? -0.18 : 0.18) : cy;
    var z0 = b.z; if (z0 < 0.2) return;
    var s0 = F / z0, px = len * s0 * Math.abs(c);
    if (px < 3) return;
    var small = px < 24, n = small ? 5 : N, i, s, w, zi, sc, kk = K.wave * 6.2832, lo = 1e9, hi = -1e9;
    for (i = 0; i <= n; i++) {
      s = i / n;
      w = K.amp * (0.1 + 0.9 * s * s) * Math.sin(b.phase - kk * s) * len;
      zi = z0 + s * len * sy + w * cy; if (zi < 0.16) zi = 0.16;
      sc = F / zi;
      PX[i] = W * 0.5 + (b.x - s * len * c + w * sy - camx) * sc;
      PY[i] = H * 0.5 - (b.y - s * len * b.pitch - camy) * sc;
      HT[i] = prof(K.top, s) * len * sc; HB[i] = prof(K.bot, s) * len * sc; WV[i] = w;
      if (PX[i] < lo) lo = PX[i]; if (PX[i] > hi) hi = PX[i];
    }
    var pad = len * s0 * 0.5;
    if (hi < -pad || lo > W + pad || PY[0] < -len * s0 || PY[0] > H + len * s0) return;

    var mi = (n * 0.4) | 0, f = fog(z0);
    water(PX[mi], PY[mi]);
    // the lamp: a fish under it is brighter, and its back catches the light
    var m = b.tone * (0.72 + 0.7 * wk), rim = clamp(0.2 + 0.9 * wk, 0, 0.8);
    var scn = F / Math.max(0.16, z0 + len * sy), xn = PX[n], yn = PY[n], L = len * scn;

    // tail: it follows the last bend of the spine, so it sweeps toward and away from the eye
    var slope = (WV[n] - WV[n - 1]) * n / len * 1.5, nrm = Math.sqrt(1 + slope * slope), tl = K.tail;
    var dx = (-c + slope * sy) / nrm, py = b.pitch * L;
    var ux = xn + tl[0] * L * dx, uy = yn - tl[1] * L + py * tl[0], lx = xn + tl[2] * L * dx, ly = yn + tl[3] * L + py * tl[2];
    var qx = xn + (tl[0] + tl[2]) * 0.5 * L * dx * tl[4], qy = yn + py * tl[0] * tl[4] + (tl[3] - tl[1]) * L * 0.5 * tl[4];
    g.fillStyle = ink(K.fin, f, m);
    g.globalAlpha = small ? 0.9 : 0.8;
    g.beginPath();
    g.moveTo(xn, yn - HT[n]);
    g.quadraticCurveTo(xn + (ux - xn) * 0.45, yn - HT[n] - tl[1] * L * 0.22, ux, uy);
    g.quadraticCurveTo(qx + (ux - qx) * 0.3, qy + (uy - qy) * 0.18, qx, qy);
    g.quadraticCurveTo(qx + (lx - qx) * 0.3, qy + (ly - qy) * 0.18, lx, ly);
    g.quadraticCurveTo(xn + (lx - xn) * 0.45, yn + HB[n] + tl[3] * L * 0.22, xn, yn + HB[n]);
    g.closePath(); g.fill();

    // the fins along the back and the belly
    if (!small) {
      for (i = 0; i < K.fins.length; i++) {
        var fn = K.fins[i], sd = fn[0], A = sd < 0 ? HT : HB;
        var xa = at(PX, fn[1], n), ya = at(PY, fn[1], n) + sd * at(A, fn[1], n) * 0.8;
        var xb = at(PX, fn[2], n), yb = at(PY, fn[2], n) + sd * at(A, fn[2], n) * 0.8;
        var xt = at(PX, fn[3], n), yt = at(PY, fn[3], n) + sd * (at(A, fn[3], n) + fn[4] * len * s0);
        g.beginPath(); g.moveTo(xa, ya);
        g.quadraticCurveTo(xa + (xt - xa) * 0.62, yt + (ya - yt) * 0.08, xt, yt);
        g.quadraticCurveTo(xb + (xt - xb) * 0.25, yb + (yt - yb) * 0.42, xb, yb);
        g.closePath(); g.fill();
      }
    }
    g.globalAlpha = 1;

    // the body: lit along the back, in its own shadow underneath
    if (small) g.fillStyle = ink(K.flank, f, m * (0.8 + 0.5 * Math.abs(sy)));
    else {
      var gr = g.createLinearGradient(0, PY[mi] - HT[mi], 0, PY[mi] + HB[mi]);
      gr.addColorStop(0, ink(mix(K.back, K.lit, rim), f, m));
      gr.addColorStop(0.2, ink(K.back, f, m));
      gr.addColorStop(0.58, ink(K.flank, f, m));
      gr.addColorStop(1, ink(K.belly, f, m * 0.6));
      g.fillStyle = gr;
    }
    g.beginPath(); g.moveTo(PX[0], PY[0]);
    for (i = 1; i < n; i++) g.quadraticCurveTo(PX[i], PY[i] - HT[i], (PX[i] + PX[i + 1]) / 2, (PY[i] - HT[i] + PY[i + 1] - HT[i + 1]) / 2);
    g.lineTo(xn, yn - HT[n]); g.lineTo(xn, yn + HB[n]);
    for (i = n - 1; i >= 1; i--) g.quadraticCurveTo(PX[i], PY[i] + HB[i], (PX[i] + PX[i - 1]) / 2, (PY[i] + HB[i] + PY[i - 1] + HB[i - 1]) / 2);
    g.closePath(); g.fill();
    if (!small && Math.abs(sy) > 0.6) {
      var hs = 0.34, hr = (at(HT, hs, n) + at(HB, hs, n)) * 0.5;
      g.beginPath(); g.ellipse(at(PX, hs, n), at(PY, hs, n) + (at(HB, hs, n) - at(HT, hs, n)) * 0.5, K.wide * len * s0 * (Math.abs(sy) - 0.6) * 1.25, hr, 0, 0, 6.2832); g.fill();
    }

    // the line of light along the flank: it flares as the fish banks
    if (K.stripe && px > 12) {
      var st = K.stripe, sa = st[3] * (0.25 + 0.75 * Math.abs(sy)) * (1 - f) * Math.min(1, m * 1.2);
      g.strokeStyle = 'rgb(' + st[0] + ',' + st[1] + ',' + st[2] + ')'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(PX[1], PY[1] - HT[1] * 0.12);
      for (i = 2; i < n; i++) g.lineTo(PX[i], PY[i] - HT[i] * 0.12);
      if (!small) { g.globalAlpha = sa * 0.3; g.lineWidth = K.sw * len * s0 * 2.6; g.stroke(); }
      g.globalAlpha = sa; g.lineWidth = Math.max(0.6, K.sw * len * s0); g.stroke();
      g.globalAlpha = 1;
    }
    if (small) return;

    // near enough to see how it is made: rays in the tail, the edge of the gill
    if (px > 90) {
      g.strokeStyle = ink(K.back, f, m * 0.8); g.lineWidth = Math.max(0.5, px * 0.004); g.globalAlpha = 0.3;
      g.beginPath();
      for (i = 1; i < 7; i++) {
        var t = i / 7, ex2 = t < 0.5 ? ux + (qx - ux) * t * 2 : qx + (lx - qx) * (t * 2 - 1), ey2 = t < 0.5 ? uy + (qy - uy) * t * 2 : qy + (ly - qy) * (t * 2 - 1);
        g.moveTo(xn, yn - HT[n] + (HT[n] + HB[n]) * t); g.lineTo(xn + (ex2 - xn) * 0.9, yn + (ey2 - yn) * 0.9);
      }
      g.stroke();
      var gs = (K.pect ? K.pect[0] : 0.27) - 0.045, gx0 = at(PX, gs, n), gy0 = at(PY, gs, n);
      g.globalAlpha = 0.22; g.lineWidth = Math.max(0.6, px * 0.006);
      g.beginPath(); g.moveTo(gx0 - c * len * s0 * 0.012, gy0 - at(HT, gs, n) * 0.62);
      g.quadraticCurveTo(gx0 - c * len * s0 * 0.05, gy0 + at(HB, gs, n) * 0.1, gx0 + c * len * s0 * 0.012, gy0 + at(HB, gs, n) * 0.7);
      g.stroke(); g.globalAlpha = 1;
    }

    // the fin at the shoulder, feathering
    var pc = K.pect;
    if (pc) {
    var bx = at(PX, pc[0], n), by = at(PY, pc[0], n) + at(HB, pc[0], n) * 0.42;
    var an = pc[2] + 0.3 * Math.sin(b.phase * 0.5 + b.seed), pl = pc[1] * len * s0;
    var tx = bx - c * pl * Math.cos(an), ty = by + pl * Math.sin(an), nx = -(ty - by) * 0.3, ny = (tx - bx) * 0.3;
    g.fillStyle = ink(K.fin, f, m * 1.25); g.globalAlpha = 0.6;
    g.beginPath(); g.moveTo(bx, by);
    g.quadraticCurveTo((bx + tx) / 2 + nx, (by + ty) / 2 + ny, tx, ty);
    g.quadraticCurveTo((bx + tx) / 2 - nx * 0.5, (by + ty) / 2 - ny * 0.5, bx - c * pl * 0.3, by - pl * 0.04);
    g.closePath(); g.fill(); g.globalAlpha = 1;
    }

    // the eye: a pale iris and the pupil in it
    var e = K.eye, er = e[2] * len * s0;
    if (er > 0.8) {
      var ex = at(PX, e[0], n), ey = at(PY, e[0], n) - at(HT, e[0], n) * e[1];
      if (er > 1.8) { g.fillStyle = ink(mix(K.flank, K.lit, 0.3), f, m); g.beginPath(); g.arc(ex, ey, er, 0, 6.2832); g.fill(); }
      g.fillStyle = ink([5, 9, 12], f * 0.7, 1);
      g.beginPath(); g.arc(ex, ey, er > 1.8 ? er * 0.58 : er, 0, 6.2832); g.fill();
    }
  }

  // a manta is not a spine in a profile: it is a flat shape that flies. this is half
  // its outline seen from above (how far back from the nose, how far out from the
  // spine); the wings lift and fall in a wave that runs out to the tips, the animal
  // banks its belly toward the eye and rolls into its turns, and the same lens draws
  // it. it keeps to the top of the tank, so under the lamp it is a shadow.
  var RAY = [[-0.07, 0.12], [0.0, 0.17], [0.04, 0.26], [0.15, 0.56], [0.33, 0.96], [0.4, 1], [0.47, 0.78], [0.58, 0.44], [0.76, 0.18], [0.95, 0.04]], RX = new Float32Array(14), RY = new Float32Array(14);
  function drawRay(g, b) {
    var K = b.K, len = b.len, span = len * 0.64, z0 = b.z, i, j, n = RAY.length;
    var hx = Math.cos(b.yaw), hz = -Math.sin(b.yaw), lx = Math.sin(b.yaw), lz = Math.cos(b.yaw);
    var s0 = F / z0, cx = W * 0.5 + (b.x - camx) * s0, cyy = H * 0.5 - (b.y - camy) * s0;
    if (cx < -len * s0 * 2.4 || cx > W + len * s0 * 2.4 || cyy < -len * s0 * 2 || cyy > H + len * s0 * 2) return;
    var roll = -0.55 * lz + clamp((b.yawv || 0) * 2.2, -0.5, 0.5), cr = Math.cos(roll), sr = Math.sin(roll), f = fog(z0);
    water(cx, cyy);
    var m = b.tone * (0.72 + 0.7 * wk);
    function pt(k, u, v) {
      var a = Math.abs(v), h = 0.2 * len * Math.pow(a, 1.5) * Math.sin(b.phase - 1.1 * a), vv = v * span;
      var v2 = vv * cr - h * sr, h2 = vv * sr + h * cr;
      var z = Math.max(0.3, z0 - u * len * hz + v2 * lz), sc = F / z;
      RX[k] = W * 0.5 + (b.x - u * len * hx + v2 * lx - camx) * sc;
      RY[k] = H * 0.5 - (b.y - u * len * b.pitch + h2 - camy) * sc;
    }
    // the whip of a tail
    g.strokeStyle = ink(K.back, f, m); g.lineWidth = Math.max(0.6, len * s0 * 0.007); g.lineCap = 'round';
    pt(0, 0.93, 0); pt(1, 1.25, 0.03 * Math.sin(b.phase * 0.6)); pt(2, 1.6, 0.08 * Math.sin(b.phase * 0.6 - 1));
    g.beginPath(); g.moveTo(RX[0], RY[0]); g.quadraticCurveTo(RX[1], RY[1], RX[2], RY[2]); g.stroke();
    // the far wing, then the near one
    for (j = 0; j < 2; j++) {
      var sd = (j === 0) === (lz > 0) ? 1 : -1;
      pt(0, 0, 0);
      for (i = 0; i < n; i++) pt(i + 1, RAY[i][0], RAY[i][1] * sd);
      pt(n + 1, 1, 0);
      g.fillStyle = ink(mix(K.back, K.lit, j ? 0.1 : 0), f, m * (j ? 1 : 0.84));
      g.beginPath(); g.moveTo(RX[0], RY[0]);
      for (i = 1; i <= n; i++) g.quadraticCurveTo(RX[i], RY[i], (RX[i] + RX[i + 1]) / 2, (RY[i] + RY[i + 1]) / 2);
      g.lineTo(RX[n + 1], RY[n + 1]); g.closePath(); g.fill();
    }
  }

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
        seed: rnd(0, 6), phase: rnd(0, 6), tone: L.tone * rnd(0.82, 1.1), x: 0, y: 0, z: 1, yaw: 0, pitch: 0 };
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
      k.yaw = yaw; k.pitch = clamp((sp[1] - ay) / dd, -0.3, 0.3);
      k.phase += dt * 6.2832 * (k.K.beat * (0.5 + 0.5 * L.v / L.cruise) + Math.abs(L.yawv) * 0.6);
    }
  }
  // a pass: something crosses right in front of the eye, large, dark and out of focus
  var pass = { live: false, wait: rnd(3, 7), kids: [] };
  function startPass() {
    var kinds = [KIND.shiner, KIND.shiner, KIND.jack, KIND.bat, KIND.cuda], K = kinds[(Math.random() * kinds.length) | 0];
    var dir = Math.random() < 0.5 ? 1 : -1, z = rnd(0.42, 0.72), n = K === KIND.shiner ? 3 + ((Math.random() * 4) | 0) : 1, i;
    pass.kids.length = 0;
    for (i = 0; i < n; i++) {
      pass.kids.push({ K: K, len: K.len * rnd(0.9, 1.1), x: -dir * (half(z) + K.len * 1.3 + i * rnd(0.04, 0.1)), y: rnd(-0.26, 0.2) + (n > 1 ? rnd(-0.06, 0.06) : 0),
        z: z + rnd(-0.05, 0.08) * (n > 1 ? 1 : 0), yaw: (dir > 0 ? 0 : Math.PI) + rnd(-0.2, 0.2), pitch: rnd(-0.05, 0.05), phase: rnd(0, 6), seed: rnd(0, 6), tone: 0.2 });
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

  var schools = [], motes = [], bubbles = [], shafts = [];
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
    var nm = phone ? 60 : 130;
    for (i = 0; i < nm; i++) motes.push({ x: rnd(-1, 1), y: rnd(-1.5, 1.5), z: rnd(0.9, 5), r: rnd(0.6, 1.5), s: rnd(0, 6) });
    for (i = 0; i < 24; i++) bubbles.push({ y: rnd(-1.6, 1.4), r: rnd(0.005, 0.013), s: rnd(0, 6), v: rnd(0.22, 0.4) });
    // the lamp's shafts: each an angle from straight down, a width, a strength
    for (i = 0; i < 9; i++) shafts.push({ a: -1.0 + i * 0.19 + rnd(-0.05, 0.05), w: rnd(0.012, 0.045), al: rnd(0.1, 0.24), s: rnd(0, 6), v: rnd(0.05, 0.12) });
  }

  // ── a frame ──
  function byDepth(a, b) { return b.z - a.z; }
  // the light moves slowly, so the water is repainted on every fourth frame
  var turn = 0;
  function paintWater() {
    var g = G.water, i, r, gr, k;
    gr = g.createLinearGradient(0, 0, 0, H);
    for (i = 0; i < 4; i++) gr.addColorStop(i / 3, 'rgb(' + WAT[i][0] + ',' + WAT[i][1] + ',' + WAT[i][2] + ')');
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // the lamp over the tank, and its shafts, each breathing on its own
    g.globalCompositeOperation = 'lighter';
    var lx = LX * W - camx * 30, ly = LY * H, R = LR * H;
    gr = g.createRadialGradient(lx, ly, 0, lx, ly, R);
    for (i = 0; i <= 4; i++) { k = (1 - i / 4) * (1 - i / 4); gr.addColorStop(i / 4, 'rgb(' + ((LAMP[0] * k) | 0) + ',' + ((LAMP[1] * k) | 0) + ',' + ((LAMP[2] * k) | 0) + ')'); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    R = H * 1.5;
    for (i = 0; i < shafts.length; i++) {
      r = shafts[i];
      var a = r.a + Math.sin(T * r.v + r.s) * 0.035, al = r.al * (0.55 + 0.45 * Math.sin(T * r.v * 2.3 + r.s * 3));
      var ex = lx + Math.sin(a) * R, ey = ly + Math.cos(a) * R;
      gr = g.createLinearGradient(lx, ly, ex, ey);
      gr.addColorStop(0, 'rgba(120,190,186,' + al.toFixed(3) + ')'); gr.addColorStop(0.45, 'rgba(120,190,186,' + (al * 0.4).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(120,190,186,0)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.sin(a - r.w) * R, ly + Math.cos(a - r.w) * R); g.lineTo(lx + Math.sin(a + r.w) * R, ly + Math.cos(a + r.w) * R); g.closePath(); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  }
  function paint() {
    var g, i;
    if ((turn++ & 3) === 0) paintWater();

    bodies.sort(byDepth);
    G.far.clearRect(0, 0, W, H); G.mid.clearRect(0, 0, W, H);
    // the sheet against the lens is touched only while something is on it
    if (pass.live || nearDirty) { G.near.clearRect(0, 0, W, H); nearDirty = pass.live; }

    // the thread of bubbles at the back
    g = G.far;
    var bz = 3.8, bs = F / bz, bx0 = half(bz) * 0.82;
    g.lineWidth = 1;
    for (i = 0; i < bubbles.length; i++) {
      var bb = bubbles[i], sx = W * 0.5 + (bx0 + Math.sin(bb.y * 5 + bb.s) * 0.03 + Math.sin(T * 0.8 + bb.s) * 0.012 - camx) * bs, sy2 = H * 0.5 - (bb.y - camy) * bs, rr = Math.max(0.8, bb.r * bs);
      water(sx, sy2);
      g.strokeStyle = ink([170, 214, 216], 0.5, 1); g.globalAlpha = 0.55;
      g.beginPath(); g.arc(sx, sy2, rr, 0, 6.2832); g.stroke();
      g.fillStyle = ink([210, 236, 236], 0.45, 1); g.globalAlpha = 0.35;
      g.beginPath(); g.arc(sx - rr * 0.35, sy2 - rr * 0.35, rr * 0.3, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;

    for (i = 0; i < bodies.length; i++) drawFish(bodies[i].z > 3.15 ? G.far : G.mid, bodies[i]);
    if (pass.live) for (i = 0; i < pass.kids.length; i++) drawFish(G.near, pass.kids[i]);

    // what hangs in the water: it shows where the light is
    var hw5 = half(5) + 0.4;
    for (i = 0; i < motes.length; i++) {
      var mo = motes[i], mz = mo.z, ms = F / mz, mx = W * 0.5 + (mo.x * hw5 - camx) * ms, my = H * 0.5 - (mo.y - camy) * ms;
      if (mx < -20 || mx > W + 20 || my < -20 || my > H + 20) continue;
      var mg = G.mid, mr = clamp(mo.r * 0.0019 * ms, 0.5, 3);
      water(mx, my);
      mg.fillStyle = ink([176, 212, 212], fog(mz) * 0.8, 1);
      mg.globalAlpha = (0.12 + 0.3 * (0.5 + 0.5 * Math.sin(T * 0.5 + mo.s))) * (0.55 + 1.3 * wk);
      mg.beginPath(); mg.arc(mx, my, mr, 0, 6.2832); mg.fill();
    }
    G.mid.globalAlpha = 1;
  }
  function tick(dt) {
    T += dt;
    var i;
    for (i = 0; i < schools.length; i++) follow(schools[i], dt);
    for (i = 0; i < swimmers.length; i++) if (!swimmers[i].kids) swim(swimmers[i], dt);
    runPass(dt);
    for (i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.x -= dt * 0.004 / (half(5) + 0.4) * (1 + m.r); m.y += dt * (-0.006 + Math.sin(T * 0.3 + m.s) * 0.006);
      if (m.x < -1) m.x += 2; if (m.y < -1.5) m.y += 3; if (m.y > 1.5) m.y -= 3;
    }
    for (i = 0; i < bubbles.length; i++) {
      var b = bubbles[i]; b.y += b.v * dt;
      if (b.y > 2.2) { b.y = -2.2; b.r = rnd(0.005, 0.013); b.v = rnd(0.22, 0.4); }
    }
    // the eye drifts a little on its own, leans toward the pointer and sinks as the page goes down
    var k = Math.min(1, dt * 1.6);
    camx += (ptx * 0.11 + Math.sin(T * 0.11) * 0.02 - camx) * k;
    camy += (-pty * 0.07 + Math.sin(T * 0.073 + 1) * 0.012 - scrollSink - camy) * k;
  }

  var raf = 0, last = 0, shown = !document.hidden, nearDirty = true;
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now;
    tick(dt); paint();
    if (shown && !still) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && shown && !still) { last = 0; raf = requestAnimationFrame(frame); } }

  size(); populate();
  // let the water settle before the first look
  for (var w = 0; w < 240; w++) tick(0.05);
  paint();
  root.classList.add('tanked');
  kick();

  window.addEventListener('resize', function () { size(); nearDirty = true; turn = 0; if (still) paint(); else kick(); });
  document.addEventListener('visibilitychange', function () { shown = !document.hidden; if (shown) kick(); });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    ptx = e.clientX / W - 0.5; pty = e.clientY / H - 0.5;
  }, { passive: true });
  window.addEventListener('scroll', function () {
    scrollSink = 0.3 * (1 - Math.exp(-window.scrollY / (H * 1.5)));
    if (still) { camy = -scrollSink; turn = 0; paint(); }
  }, { passive: true });
})();
