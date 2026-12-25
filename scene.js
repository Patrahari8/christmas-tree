// The scene: the same tree as code/christmas_tree.py, grown inside the phone.
const TAU = Math.PI * 2, BAR = 120 / 106.8, NOTES = [0, 1 / 3, 1 / 2, 2 / 3];
const COMET = 0, GROW = 1, GARLAND = 5, BALLS = 7, GIFTS = 9, HUSH = 11, STAR = 12, WISH = 13, END = 18;
const Y0 = 0.34, Y1 = 2.36, TIP = [0, 2.69, 0];
const NEEDLE = 0, SNOW = 1, TRUNK = 2, TINSEL = 3, BALL = 4, LIGHT = 5, WRAP = 6, RIBBON = 7, GOLD = 8;
const SPROUT = 0, POP = 1, DROP = 2, SPIN = 3, SIGN = 4; // SIGN stays still while the tree turns
const WHITE = [0.92, 0.95, 1], RED = [0.86, 0.03, 0.05], ROYAL = [0.05, 0.16, 0.86];
const AMBER = [1, 0.56, 0.08], EMERALD = [0.02, 0.42, 0.17], SILVER = [0.72, 0.8, 0.92];
const note = (bar, k) => BAR * (bar + Math.floor(k / 4) + NOTES[k % 4]);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const envelope = y => 0.98 * clamp((Y1 + 0.1 - y) / (Y1 + 0.1 - Y0), 0, 1) ** 0.88;
const polar = (a, r = 1, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];
const turned = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; };
const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

function dice(seed) {
  const f = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.normal = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(TAU * f());
  f.between = (a, b) => a + (b - a) * f();
  return f;
}
function sphere(n) {
  return Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n; return polar(i * 2.39996, Math.sqrt(1 - y * y), y); });
}
function spread(p, n) {
  const chosen = [0], d = new Float64Array(p.length).fill(Infinity);
  while (chosen.length < n) {
    const q = p[chosen[chosen.length - 1]]; let best = 0;
    for (let i = 0; i < p.length; i++) {
      const e = (p[i][0] - q[0]) ** 2 + (p[i][1] - q[1]) ** 2 + (p[i][2] - q[2]) ** 2;
      if (e < d[i]) d[i] = e;
      if (d[i] > d[best]) best = i;
    }
    chosen.push(best);
  }
  return chosen.map(i => p[i]);
}
function bend(s, w, y, u, a, L) {
  const fan = 0.4 * L ** 0.8 * (s + 0.05) ** 0.45 * clamp(1.04 - s, 0, 1) ** 0.72, r = L * s;
  const lift = (0.42 * u - 0.02) * r - 0.21 * r * r + 0.055 * s ** 5, side = w * fan;
  return [Math.cos(a) * r - Math.sin(a) * side, y + lift - 0.1 * side * side, Math.sin(a) * r + Math.cos(a) * side];
}

/** The shape of a word: a grid of filled cells, whatever the alphabet. */
function wordMask(word) { // letters stand apart, so they stay readable when drawn with other letters
  const tall = 96, cv = document.createElement("canvas"), c = cv.getContext("2d", { willReadFrequently: true }), font = `bold ${tall}px Tree, sans-serif`;
  word = [...word].join(/^[\x20-\x7e]+$/.test(word) ? "\u200a" : ""); c.font = font; const w = cv.width = Math.ceil(c.measureText(word).width) + 8, h = cv.height = Math.ceil(tall * 1.5);
  c.font = font; c.fillStyle = "#fff"; c.fillText(word, 4, tall * 1.1);
  const px = c.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 127;
  const inside = [], edge = []; let top = h, low = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { inside.push([x, y]); top = Math.min(top, y); low = Math.max(low, y);
    const nx = on(x - 1, y) - on(x + 1, y), ny = on(x, y + 1) - on(x, y - 1); if (nx || ny) edge.push([x, y, nx, ny]); }
  return { w, inside, edge, top, low };
}

/** density: how many of the original's 1.5 million points to keep. sign: the name above the star, or "". */
function buildScene(density, sign = "") {
  const rng = dice(24), CAP = Math.ceil(2300000 * density) + 260000;
  const buf = new ArrayBuffer(CAP * 32), i16 = new Int16Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf);
  let n = 0;
  const put = (p, m, c, stuff, born, home, motion, shade = 1, seed = 0, bulb = 0) => {
    if (n >= CAP) return;
    const a = n * 16, b = n * 32, S = 32767 / 4;
    for (let k = 0; k < 3; k++) {
      i16[a + k] = p[k] * S; i16[a + 4 + k] = home[k] * S;
      i8[b + 16 + k] = clamp(m[k], -1, 1) * 127; u8[b + 20 + k] = clamp(c[k] / 1.5, 0, 1) * 255 + 0.5;
    }
    i16[a + 3] = born / 20 * 32767; i16[a + 7] = seed * 32767; i8[b + 19] = clamp(shade, 0, 1) * 127;
    u8[b + 23] = stuff + motion * 16; u8[b + 24] = bulb; n++;
  };
  // ---- the tree, note by note
  const tips = [], hooks = [];
  for (let i = 0; i < 16; i++) {
    const u = i / 15, y = Y0 + (Y1 - Y0) * u ** 0.94, born = note(GROW, i), count = Math.round(13 - 8 * u);
    for (let b = 0; b < count; b++) {
      const a = TAU * (b + 0.35 * rng()) / count + i * 0.83, L = envelope(y) * (i % 2 ? 0.84 : 1) * rng.between(0.93, 1.06);
      const m = Math.floor((900 + 8200 * L ** 1.6) * density), ca = Math.cos(a), sa = Math.sin(a), home = polar(a, 0.03, y - 0.05);
      for (let j = 0; j < m; j++) {
        const v = rng() ** 0.8 * (rng() < 0.5 ? -1 : 1), thick = rng.normal();
        const s = clamp((Math.floor(rng() * 15) + 0.5) / 15 + 0.16 * Math.abs(v) + rng.normal() * 0.01, 0, 1);
        const p = bend(s, v, y, u, a, L);
        p[0] += rng.normal() * 0.007; p[1] += rng.normal() * 0.007 + 0.014 * thick; p[2] += rng.normal() * 0.007;
        const nn = unit([ca * 0.45 + rng.normal() * 0.3, 0.8 + rng.normal() * 0.3 + 0.5 * thick, sa * 0.45 + rng.normal() * 0.3]);
        const f = (0.35 * s * s + 0.65 * Math.abs(v) * s) * rng.between(0.6, 1.3);
        const snow = thick > 0.35 && rng() < 0.36 * s ** 1.4;
        put(p, nn, snow ? WHITE : [0.006 + f * 0.1, 0.26 + f * 0.62, 0.06 + f * 0.1], snow ? SNOW : NEEDLE, born + 0.16 * s, home,
          SPROUT, snow ? 1 : (0.1 + 0.9 * s ** 1.25) * (thick > -0.4 ? 1 : 0.45), rng());
      }
      for (const [s, w] of [[0.98, 0], [0.66, 1], [0.66, -1], [0.36, 1]]) tips.push(bend(s, w * 0.8, y, u, a, L));
      hooks.push(bend(0.93, 0, y, u, a, L));
    }
  }
  for (let j = 0; j < 26000 * density * 1.5; j++) {
    const y = rng.between(Y0 - 0.02, Y1), a = rng() * TAU;
    put(polar(a, 0.42 * envelope(y), y), polar(a, 1, 0.2), [0.012, 0.075, 0.04], NEEDLE, GROW * BAR + (y - Y0) * 1.9 + 0.2, [0, y, 0], SPROUT, 0.5);
  }
  for (let j = 0; j < 16000 * density; j++) {
    const y = rng() * 0.5, a = rng() * TAU, k = 0.7 + 0.3 * Math.sign(Math.sin(a * 11 + y * 9));
    put(polar(a, 0.085, y), polar(a), [k * 0.3, k * 0.14, k * 0.06], TRUNK, GROW * BAR + y * 0.3, polar(a, 0.02), SPROUT);
  }
  // ---- gold tinsel
  for (let j = 0; j < 60000 * density; j++) {
    const k = rng(), y = Y0 + 0.08 + (Y1 - Y0 - 0.2) * k ** 0.92, a = TAU * 4.6 * k + 0.6;
    const swag = 0.055 * Math.abs(Math.sin(a * 2.5)) * (1 - 0.6 * k), w = 0.014 - 0.004 * k;
    const f = [rng.normal() * w, rng.normal() * w, rng.normal() * w];
    const line = polar(a, envelope(y) * 0.95 + 0.035, y - 0.13 * envelope(y) - swag);
    put(add3(line, f), unit(add3(f, polar(a, 0.012))), [1, 0.66, 0.16], TINSEL, BAR * (GARLAND + 2 * k), line, SPIN, 1, rng());
  }
  // ---- glass balls
  const ball = sphere(Math.round(2200 * density * 1.3)), cap = sphere(Math.round(260 * density * 1.3)), low = hooks.filter(h => h[1] < 2.12);
  spread(low, 44).forEach((h, k) => {
    const r = 0.052 + 0.036 * (1 - h[1] / Y1) * rng.between(0.8, 1.2), o = polar(Math.atan2(h[2], h[0]), 0.05);
    const c = [h[0] + o[0], h[1] - r - 0.012, h[2] + o[2]], kind = k % 4, colour = [RED, AMBER, RED, ROYAL, RED, AMBER, RED][k % 7], born = note(BALLS, k % 8);
    for (const b of ball) put([c[0] + b[0] * r, c[1] + b[1] * r, c[2] + b[2] * r], b, kind === 1 && Math.abs(b[1] - 0.42 + 0.1 * Math.sin(Math.atan2(b[2], b[0]) * 8)) < 0.09 || kind === 3 && Math.sin(Math.atan2(b[2], b[0]) * 6) > 0.55 ? WHITE : colour, BALL, born, c, POP);
    for (const b of cap) put([c[0] + b[0] * 0.016, c[1] + r + b[1] * 0.014, c[2] + b[2] * 0.016], b, AMBER, TINSEL, born, c, POP);
  });
  // ---- gold bands on the bigger balls, a string of red beads, candy canes
  const own = dice(77), bead = sphere(Math.round(110 * density + 24));
  for (let k = 0; k < 150; k++) {
    const u = k / 150, y = Y0 + 0.16 + (Y1 - Y0 - 0.3) * u ** 0.92, a = -TAU * 3.7 * u + 2.1, c = polar(a, envelope(y) * 0.97 + 0.03, y - 0.1 * envelope(y) - 0.035 * Math.abs(Math.sin(a * 3)));
    for (const b of bead) put([c[0] + b[0] * 0.017, c[1] + b[1] * 0.017, c[2] + b[2] * 0.017], b, k % 5 ? RED : SILVER, BALL, BAR * (GARLAND + 0.6 + 1.6 * u), c, POP);
  }
  spread(low, 44).forEach((h, k) => { if (k % 2) return;
    const r = 0.052 + 0.036 * (1 - h[1] / Y1), o = polar(Math.atan2(h[2], h[0]), 0.05), c = [h[0] + o[0], h[1] - r - 0.012, h[2] + o[2]], born = note(BALLS, k % 8);
    for (let j = 0; j < 900 * density; j++) { const a = own() * TAU, y = own.between(-0.14, 0.14), n = polar(a, Math.sqrt(1 - y * y), y);
      put([c[0] + n[0] * r * 1.06, c[1] + n[1] * r, c[2] + n[2] * r * 1.06], n, k % 7 === 1 || k % 7 === 5 ? WHITE : AMBER, TINSEL, born, c, POP, 1, own()); } });
  spread(low.slice().reverse(), 26).forEach((h, k) => { // a hook bent over the branch, striped red and white
    const a = Math.atan2(h[2], h[0]) + 0.16, out = Math.hypot(h[0], h[2]) + 0.045, side = [-Math.sin(a), 0, Math.cos(a)], born = note(BALLS + 1, k % 8), home = polar(a, out, h[1]);
    for (let j = 0; j < 2600 * density; j++) {
      const s = own(), q = own() * TAU, bent = s > 0.62, v = (s - 0.62) / 0.38 * Math.PI, x = bent ? 0.028 * (1 - Math.cos(v)) : 0, y = bent ? 0.028 * Math.sin(v) : -0.12 * (1 - s / 0.62);
      const n = add3(polar(a, Math.cos(q)), side.map(e => e * Math.sin(q))), p = [home[0] + side[0] * x + n[0] * 0.013, home[1] + y, home[2] + side[2] * x + n[2] * 0.013];
      put(p, n, Math.floor(s * 9 + q / TAU) % 2 ? WHITE : RED, Math.floor(s * 9 + q / TAU) % 2 ? WRAP : RIBBON, born, home, POP); }
  });
  // ---- icicles under the branch ends, and gingerbread men
  hooks.forEach((h, k) => { if (k % 3 === 1 || h[1] < 0.4) return; const long = own.between(0.05, 0.11), born = note(BALLS + 1, k % 8);
    for (let j = 0; j < 420 * density; j++) { const s = own() ** 1.4, q = own() * TAU, r = 0.011 * (1 - s); put([h[0] + Math.cos(q) * r, h[1] - 0.01 - long * s, h[2] + Math.sin(q) * r], polar(q, 1, 0.2), [0.75, 0.9, 1.3], BALL, born, h, POP); } });
  spread(low.filter((h, k) => k % 2), 14).forEach((h, k) => {
    const a = Math.atan2(h[2], h[0]) - 0.14, home = polar(a, Math.hypot(h[0], h[2]) + 0.06, h[1] - 0.09), born = note(BALLS + 1, k % 8), face = Math.PI / 2 - a;
    const blob = (x, y, z, r, m, colour, stuff, flat = 0.45, long = 1) => { for (const b of sphere(Math.max(8, Math.round(m * density)))) put(add3(turned([x + b[0] * r, y + b[1] * r * long, z + b[2] * r * flat], face), home), turned(b, face), colour, stuff, born, home, POP); };
    const dough = [0.62, 0.27, 0.07];
    blob(0, 0.052, 0, 0.034, 900, dough, RIBBON); blob(0, -0.005, 0, 0.034, 900, dough, RIBBON, 0.45, 1.2);
    for (const x of [-1, 1]) { blob(x * 0.042, 0.012, 0, 0.017, 420, dough, RIBBON); blob(x * 0.021, -0.055, 0, 0.018, 480, dough, RIBBON, 0.6, 1.4); blob(x * 0.012, 0.058, 0.016, 0.005, 60, WHITE, WRAP); }
    for (const y of [0.012, -0.014]) blob(0, y, 0.017, 0.006, 60, WHITE, WRAP); blob(0, 0.022, 0.004, 0.03, 300, RED, RIBBON, 0.5, 0.22);
  });
  // ---- a snowman among the presents
  { const home = polar(3.08, 1.22), born = note(GIFTS, 7) + 0.2, face = Math.PI / 2 - 3.08, ink = [0.02, 0.02, 0.03];
    const add = (p, n, c, stuff) => put(add3(turned(p, face), home), turned(n, face), c, stuff, born, home, DROP);
    const ball3 = (c, r, m, colour, stuff, squash = 1) => { for (const b of sphere(Math.round(m * density))) add([c[0] + b[0] * r, c[1] + b[1] * r * squash, c[2] + b[2] * r], b, colour, stuff); };
    ball3([0, 0.17, 0], 0.19, 9000, WHITE, WRAP); ball3([0, 0.42, 0], 0.135, 6000, WHITE, WRAP); ball3([0, 0.61, 0], 0.098, 4000, WHITE, WRAP);
    ball3([0, 0.525, 0], 0.112, 2600, RED, RIBBON, 0.3); ball3([0.07, 0.45, 0.115], 0.034, 700, RED, RIBBON, 1.9);
    for (const x of [-0.036, 0.036]) ball3([x, 0.635, 0.086], 0.014, 260, ink, RIBBON);
    for (const y of [0.38, 0.45]) ball3([0, y, 0.13], 0.014, 260, ink, RIBBON);
    for (let j = 0; j < 900 * density; j++) { const s = own(), q = own() * TAU, r = 0.018 * (1 - s); add([Math.cos(q) * r, 0.605 + Math.sin(q) * r, 0.09 + 0.1 * s], [Math.cos(q), Math.sin(q), 0.2], [1.2, 0.36, 0.03], RIBBON); }
    for (let j = 0; j < 5200 * density; j++) { const q = own() * TAU, brim = own() < 0.35, y = own(), r = brim ? 0.125 * Math.sqrt(own()) : 0.078, flat = brim || own() < 0.25;
      add(brim ? [Math.cos(q) * r, 0.692, Math.sin(q) * r] : flat ? [Math.cos(q) * r * y, 0.83, Math.sin(q) * r * y] : [Math.cos(q) * r, 0.69 + 0.14 * y, Math.sin(q) * r], flat ? [0, 1, 0] : polar(q), !flat && y < 0.28 ? RED : [0.05, 0.05, 0.075], RIBBON); }
  }
  // ---- presents
  [[0.2, 1.02, 0.4, 0.31, 0.36, 0.3, RED, AMBER], [2.55, 1.04, 0.38, 0.36, 0.38, 0.9, WHITE, RED], [4.75, 1.02, 0.42, 0.27, 0.34, 0.1, ROYAL, SILVER],
   [1.35, 1.06, 0.34, 0.25, 0.42, 0.5, AMBER, RED], [3.62, 1.08, 0.33, 0.42, 0.33, 0.2, RED, WHITE], [5.6, 1.05, 0.36, 0.33, 0.33, 1.1, EMERALD, RED],
   [1.98, 1.3, 0.22, 0.19, 0.22, 0.7, ROYAL, WHITE], [5.18, 1.32, 0.23, 0.2, 0.23, 0.4, RED, AMBER]].forEach(([a, far, w, h, d, turn, paper, tie], k) => {
    const born = note(GIFTS, k), home = polar(a, far), size = [w / 2, h / 2, d / 2];
    for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
      const others = [0, 1, 2].filter(q => q !== axis), m = Math.floor(110000 * size[others[0]] * size[others[1]] * 4 * density);
      const nn = [0, 0, 0]; nn[axis] = side; const nt = turned(nn, turn), flat = others.find(q => q !== 1);
      for (let j = 0; j < m; j++) {
        const p = [rng.between(-1, 1), rng.between(-1, 1), rng.between(-1, 1)]; p[axis] = side;
        const lid = p[1] > 0.52 ? 1.05 : 1;
        const band = axis === 1 ? Math.min(Math.abs(p[0]) * size[0], Math.abs(p[2]) * size[2]) < 0.03 : Math.abs(p[flat] * size[flat]) < 0.03;
        const q = [p[0] * size[0] * lid, p[1] * size[1] * lid + h / 2, p[2] * size[2] * lid];
        const edge = Math.abs(q[1] - 0.75 * h) < 0.01 && !band ? 0.45 : 1;
        // each paper has its own print: dots, stripes or checks
        const s1 = q[others[0]] / 0.062, s2 = q[others[1]] / 0.062, dots = Math.hypot(s1 - Math.round(s1), s2 - Math.round(s2)) < 0.27;
        const print = [dots, Math.abs(((s1 + s2) * 0.6) % 1) < 0.3, (Math.floor(s1 * 0.8) + Math.floor(s2 * 0.8)) % 2 === 0][k % 3], ink = paper === WHITE ? RED : k % 2 ? WHITE : AMBER;
        const snowed = axis === 1 && side > 0 && !band && Math.sin(p[0] * 5 + k) + Math.cos(p[2] * 4 + k * 2) > 0.5;
        put(add3(turned(q, turn), home), nt, band ? tie : snowed ? WHITE : print ? paper.map((c, i) => c * 0.35 + ink[i] * 0.65) : paper, band ? RIBBON : WRAP, born, home, DROP, edge, rng());
      }
    }
    const bow = sphere(Math.round(1500 * density));
    for (const loop of [-1, 1]) for (const b of bow) {
      const q = [b[0] * 0.082 + loop * 0.074, b[1] * 0.042 + 0.35 * Math.abs(b[0] * 0.082) + h + 0.04, b[2] * 0.036];
      put(add3(turned(q, turn + 0.5), home), turned(b, turn), tie, RIBBON, born, home, DROP);
    }
  });
  // ---- the star
  const rim = Array.from({ length: 11 }, (_, i) => { const a = i * TAU / 10 + TAU / 4, r = i % 2 ? 0.108 : 0.255; return [Math.cos(a) * r, Math.sin(a) * r, 0]; });
  for (let i = 0; i < 10; i++) for (const side of [-1, 1]) {
    const A = rim[i], B = rim[i + 1], z = 0.085 * side, e = [B[0] - A[0], B[1] - A[1], 0], f = [-A[0], -A[1], z];
    const face = unit([e[1] * f[2] * side, -e[0] * f[2] * side, (e[0] * f[1] - e[1] * f[0]) * side]);
    for (let j = 0; j < 2600 * density; j++) {
      let s = rng(), v = rng(); if (s + v > 1) { s = 1 - s; v = 1 - v; } const w = 1 - s - v;
      put([s * A[0] + v * B[0], s * A[1] + v * B[1] + TIP[1], w * z], face, [1, 0.7, 0.2], GOLD, STAR * BAR, TIP, POP, 1, rng());
    }
  }
  // ---- the name, in solid gold above the star, one letter after another
  if (sign) {
    const { w, inside, edge, top, low: foot } = wordMask(sign), many = [...sign].length, wide = innerWidth > innerHeight, size = Math.min(0.43 / (foot - top), 2.05 / w), broad = wide ? Math.min(size * 1.5, 3.4 / w) : size, deep = 0.05, base = TIP[1] + 0.37;
    const at = (x, y) => [(x - w / 2) * broad, base + (foot - y) * size], dot = (x, y, z, n) => {
      const i = Math.min(many - 1, Math.floor(x / w * many)), home = [((i + 0.5) / many - 0.5) * w * broad, base + 0.2, 0], [X, Y] = at(x, y);
      put([X, Y, z], n, [1, 0.7, 0.2], GOLD, STAR * BAR + 0.45 + 0.17 * i, home, SIGN, 1, own()); };
    for (let j = 0; j < 7000 * many; j++) {
      const [x, y] = inside[Math.floor(own() * inside.length)], [u, v, nx, ny] = edge[Math.floor(own() * edge.length)], side = j % 2 ? 1 : -1;
      dot(x + own(), y + own(), side * deep, [0, 0.25, side]); if (j % 3 === 0) dot(u + own(), v + own(), own.between(-deep, deep), unit([nx, ny, 0]));
    }
  }
  // ---- fairy lights
  const bulbs = spread(tips, 240).map(p => [p[0] + rng.normal() * 0.012, p[1] + rng.normal() * 0.012, p[2] + rng.normal() * 0.012]);
  const firstBulb = n, bulb = sphere(40);
  bulbs.forEach((c, i) => {
    const wake = STAR * BAR + 0.05 + 0.85 * BAR * (TIP[1] - c[1]) / TIP[1];
    for (const b of bulb) put([c[0] + b[0] * 0.019, c[1] + b[1] * 0.019, c[2] + b[2] * 0.019], b, WHITE, LIGHT, wake, c, POP, 1, 0, i);
  });
  // ---- which four lights reach each point
  const grid = new Map(), G = 0.22, key = (x, y, z) => (x + 50) * 10000 + (y + 50) * 100 + z + 50;
  bulbs.forEach((b, i) => { const [x, y, z] = b.map(v => Math.floor(v / G));
    for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) {
      const k = key(x + dx, y + dy, z + dz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); } });
  const bi = [0, 0, 0, 0], bw = [0, 0, 0, 0];
  for (let j = 0; j < firstBulb; j++) {
    const a = j * 16, b = j * 32, x = i16[a] * 4 / 32767, y = i16[a + 1] * 4 / 32767, z = i16[a + 2] * 4 / 32767;
    const near = grid.get(key(Math.floor(x / G), Math.floor(y / G), Math.floor(z / G))); if (!near) continue;
    const nx = i8[b + 16] / 127, ny = i8[b + 17] / 127, nz = i8[b + 18] / 127; bw.fill(0); bi.fill(0);
    for (const i of near) {
      const dx = bulbs[i][0] - x, dy = bulbs[i][1] - y, dz = bulbs[i][2] - z, d2 = dx * dx + dy * dy + dz * dz + 1e-5;
      const w = (0.4 + 0.6 * Math.max((dx * nx + dy * ny + dz * nz) / Math.sqrt(d2), 0)) / (1 + d2 / 0.0052) ** 1.25;
      let s = 3; if (w <= bw[3]) continue;
      while (s > 0 && bw[s - 1] < w) { bw[s] = bw[s - 1]; bi[s] = bi[s - 1]; s--; }
      bw[s] = w; bi[s] = i;
    }
    for (let s = 0; s < 4; s++) { u8[b + 24 + s] = bi[s]; u8[b + 28 + s] = Math.min(255, bw[s] * 255); }
  }
  // shuffled, so a slower phone can simply draw fewer of them
  const f = new Float64Array(buf);
  for (let j = n - 1; j > 0; j--) { const k = Math.floor(rng() * (j + 1));
    for (let q = 0; q < 4; q++) { const x = f[j * 4 + q]; f[j * 4 + q] = f[k * 4 + q]; f[k * 4 + q] = x; } }
  return { data: new Uint8Array(buf, 0, n * 32), count: n, bulbs };
}
