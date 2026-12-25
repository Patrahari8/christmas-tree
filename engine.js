// The camera, the light and the letters: code/render.py, live, with a view you can turn.
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const between = (t, a, b) => smooth((t / BAR - a) / (b - a));
const MOON = unit([-0.56, 0.66, 0.5]), T_STAR = STAR * BAR, T_END = END * BAR;
const SETS = ["W&%#$8{}<>xvY;:^", "#%*8&@+W", "|H#][!lI", "@*=~#+$-", "@&%80Oo:.", "@O0o*", "#%&8B$=E+:-", "XH#%*N+", "@#$&%8", ".,-_~=:+*%#", ".,-_~=:+*%#", "^/\\|A!.:", ".++*", ".:+*'^%#"];
const FLAKE = "*+.*+.", BLURS = [0, 2.5, 5, 8.5];
const KEYS = [[0, .5, 5.75, 1.56], [1, .6, 5.5, 1.42], [5, 1.4, 5.9, 1.36], [9, 1.8, 6.1, 1.24], [11, 1.45, 5.75, 1.32], [12, 1.1, 5.55, 1.4], [12.75, 1.9, 6.65, 1.25], [18, 2.08, 6.15, 1.23]];
const SPOTS = [[.2, 1.02], [2.55, 1.04], [4.75, 1.02], [1.35, 1.06], [3.62, 1.08], [5.6, 1.05], [1.98, 1.3], [5.18, 1.32]];
const WARM = [1, .62, .24], JEWELS = [[1, .1, .07], [1, .55, .1], [.12, 1, .3], [.14, .38, 1], [1, .16, .55]];

function autoCamera(t) {
  const b = Math.min(t / BAR, 18); let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= b) i++;
  const a = KEYS[i], c = KEYS[i + 1]; let k = (b - a[0]) / (c[0] - a[0]);
  k = i === 6 ? 1 - (1 - k) ** 3 : i === 4 || i === 5 ? smooth(k) : k * .35 + .65 * smooth(k);
  let [y, z, s] = [1, 2, 3].map(j => a[j] + (c[j] - a[j]) * k);
  for (let j = 0; j < 8; j++) { const e = t - note(GIFTS, j); if (e >= 0 && e < .35) y += .01 * Math.exp(-e * 14) * Math.cos(e * 60); }
  const e = t - T_STAR; if (e >= 0 && e < .5) y += .018 * Math.exp(-e * 9) * Math.cos(e * 48);
  return { dist: Math.hypot(z, y - s), pitch: Math.atan2(y - s, z), look: s };
}
const autoSpin = t => 17.8 * Math.PI / 180 * t + .55 * (1 - Math.exp(-Math.max(0, t / BAR - STAR) * 1.6)) - .25;
const starPower = t => { const e = t - T_STAR; return e < 0 ? .16 * between(t, HUSH + .25, STAR) ** 2 : 1 + 1.9 * Math.exp(-e * 2.6) + .1 * Math.sin(e * 5); };
const moonPower = t => 1 - .72 * between(t, HUSH, HUSH + .8) + .44 * between(t, STAR, STAR + .7);
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

class Engine {
  constructor(canvas, scene, lines) {
    const gl = this.gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw Error("no webgl2");
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw Error("no float targets");
    this.canvas = canvas; this.scene = scene; this.lines = lines; this.fraction = 1; this.flow = 0; this.last = 0; this.frameNo = 0;
    const S = GLSL, P = (v, f) => this.program(v, f);
    this.p = { shadow: P(S.shadowV, S.shadowF), points: P(S.pointsV, S.pointsF), dust: P(S.dustV, S.pointsF), ground: P(S.fullV, S.groundF), warm: P(S.fullV, S.warmF),
      cells: P(S.fullV, S.cellsF), letters: P(S.fullV, S.lettersF), flakes: P(S.flakesV, S.flakesF), blur: P(S.fullV, S.blurF), final: P(S.fullV, S.finalF) };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const buffer = (d, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, use); return b; };
    const vao = f => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; };
    const attr = (i, n, type, norm, stride, off, div = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, stride, off); if (div) gl.vertexAttribDivisor(i, div); };
    this.vPoints = vao(() => { buffer(scene.data); attr(0, 4, gl.SHORT, true, 32, 0); attr(1, 4, gl.SHORT, true, 32, 8); attr(2, 4, gl.BYTE, true, 32, 16);
      attr(3, 4, gl.UNSIGNED_BYTE, true, 32, 20); attr(4, 4, gl.UNSIGNED_BYTE, true, 32, 24); attr(5, 4, gl.UNSIGNED_BYTE, true, 32, 28); });
    const quad = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    this.vFull = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(0, 2, gl.FLOAT, false, 0, 0); });
    this.dust = new Float32Array(8 * 14000);
    this.vDust = vao(() => { this.bDust = buffer(this.dust.byteLength, gl.DYNAMIC_DRAW); attr(0, 3, gl.FLOAT, false, 32, 0); attr(1, 3, gl.FLOAT, false, 32, 12); attr(2, 1, gl.FLOAT, false, 32, 24); attr(3, 1, gl.FLOAT, false, 32, 28); });
    this.sprites = new Float32Array(10 * 2000);
    this.vFlakes = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); attr(0, 2, gl.FLOAT, false, 0, 0); this.bFlakes = buffer(this.sprites.byteLength, gl.DYNAMIC_DRAW);
      attr(1, 4, gl.FLOAT, false, 40, 0, 1); attr(2, 4, gl.FLOAT, false, 40, 16, 1); attr(3, 2, gl.FLOAT, false, 40, 32, 1); });
    // targets with a fixed size
    this.tShadow = this.tex(1024, 1024, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    this.fShadow = this.fbo([], this.tShadow);
    this.tWarm = this.tex(64, 64, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR); this.fWarm = this.fbo([this.tWarm]);
    this.nb = scene.bulbs.length; this.lightData = new Float32Array(this.nb * 8);
    scene.bulbs.forEach((b, i) => this.lightData.set(b, i * 4));
    this.tLights = this.tex(this.nb, 2, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
    const sets = new Float32Array(16 * 14); SETS.forEach((s, m) => [...s].forEach((c, i) => sets[m * 16 + i] = c.charCodeAt(0))); [..."-/|\\"].forEach((c, i) => sets[13 * 16 + 12 + i] = c.charCodeAt(0));
    this.tSets = this.tex(16, 14, gl.R32F, gl.RED, gl.FLOAT, gl.NEAREST, sets);
    this.glyphs();
    // the light of the moon
    const right = unit([MOON[2], 0, -MOON[0]]), fwd = MOON.map(v => -v);
    const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]], c = [0, 1.15, 0];
    const rows = [right.map(v => v / 1.95), up.map(v => v / 1.95), MOON.map(v => -v / 3.2)];
    this.moon = new Float32Array([0, 1, 2].flatMap(k => [rows[0][k], rows[1][k], rows[2][k], 0]).concat(rows.map(r => -dot3(r, c)), 1));
    this.particles(); this.resize();
  }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram(), sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); };
    sh(gl.VERTEX_SHADER, v); sh(gl.FRAGMENT_SHADER, f);
    [["i_pos", 0], ["i_home", 1], ["i_nrm", 2], ["i_col", 3], ["i_li", 4], ["i_lw", 5], ["p_pos", 0], ["p_col", 1], ["p_r", 2], ["p_mat", 3], ["in_v", 0], ["f_pos", 1], ["f_col", 2], ["f_info", 3]]
      .forEach(([n, i]) => v.includes(" " + n + ";") && gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i), n = a.name.replace("[0]", ""); u[n] = [gl.getUniformLocation(p, a.name), a.type]; }
    return { p, u };
  }
  tex(w, h, inner, format, type, filter, data = null) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); t.size = [w, h]; return t;
  }
  fbo(colours, depth) {
    const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    colours.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    if (colours.length) gl.drawBuffers(colours.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error("framebuffer");
    f.size = (colours[0] || depth).size; return f;
  }
  use(p, u) {
    const gl = this.gl; gl.useProgram(p.p); let slot = 0;
    for (const k in u) { const q = p.u[k]; if (!q) continue; const [l, type] = q, v = u[k];
      if (type === gl.SAMPLER_2D || type === gl.SAMPLER_2D_ARRAY) { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(type === gl.SAMPLER_2D ? gl.TEXTURE_2D : gl.TEXTURE_2D_ARRAY, v); gl.uniform1i(l, slot++); }
      else if (type === gl.FLOAT) gl.uniform1f(l, v); else if (type === gl.INT) gl.uniform1i(l, v); else if (type === gl.INT_VEC2) gl.uniform2iv(l, v);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (type === gl.FLOAT_VEC4) gl.uniform4fv(l, v);
      else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(l, false, v); else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); }
  }
  target(f) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f); const [w, h] = f ? f.size : [this.W, this.H]; gl.viewport(0, 0, w, h); }
  full(p, u) { const gl = this.gl; this.use(p, u); gl.bindVertexArray(this.vFull); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  glyphs() { // the letters off the grid: snowflakes in and out of focus, then the greeting's alphabet
    const gl = this.gl, N = 64, all = [], cv = document.createElement("canvas"); cv.width = cv.height = N;
    const c = cv.getContext("2d", { willReadFrequently: true }); c.fillStyle = "#fff"; c.textAlign = "center";
    const draw = (ch, size, blur) => {
      c.clearRect(0, 0, N, N); c.font = `bold ${size}px Tree, monospace`; const m = c.measureText(ch);
      c.fillText(ch, N / 2, /[a-z0-9]/i.test(ch) ? 53 : N / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      const px = c.getImageData(0, 0, N, N).data; let a = new Float32Array(N * N); for (let i = 0; i < N * N; i++) a[i] = px[i * 4 + 3];
      if (blur) { const r = Math.ceil(blur * 2.5), k = []; let s = 0; for (let i = -r; i <= r; i++) { k.push(Math.exp(-i * i / (2 * blur * blur))); s += k[i + r]; }
        for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(N * N);
          for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let i = -r; i <= r; i++) { const X = x + dx * i, Y = y + dy * i; if (X >= 0 && Y >= 0 && X < N && Y < N) v += a[Y * N + X] * k[i + r]; } b[y * N + x] = v / s; } a = b; } }
      all.push(Uint8Array.from(a));
    };
    for (const b of BLURS) for (const ch of FLAKE) draw(ch, 31, b);
    for (let i = 33; i < 127; i++) draw(String.fromCharCode(i), 59, 0);
    const flat = new Uint8Array(N * N * all.length); all.forEach((g, i) => flat.set(g, i * N * N));
    this.tGlyphs = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tGlyphs);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.R8, N, N, all.length, 0, gl.RED, gl.UNSIGNED_BYTE, flat); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  atlas() {
    const gl = this.gl, { cw, ch } = this, cv = document.createElement("canvas"); cv.width = cw * 128; cv.height = ch;
    const c = cv.getContext("2d", { willReadFrequently: true }); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `bold ${cw * 1.7}px Tree, monospace`;
    for (let i = 33; i < 127; i++) { c.save(); c.beginPath(); c.rect(i * cw, 0, cw, ch); c.clip(); c.fillText(String.fromCharCode(i), (i + .5) * cw, ch * .79); c.restore(); }
    const px = c.getImageData(0, 0, cw * 128, ch).data, a = new Uint8Array(cw * 128 * ch), z = new Float32Array(128 * 8); let top = 0;
    for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3];
    for (let g = 33; g < 127; g++) { for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) z[g * 8 + Math.floor(y * 3 / ch) * 2 + Math.floor(x * 2 / cw)] += a[y * cw * 128 + g * cw + x];
      for (let j = 0; j < 6; j++) top = Math.max(top, z[g * 8 + j]); }
    for (let i = 0; i < z.length; i++) z[i] /= top;
    this.tAtlas = this.tex(cw * 128, ch, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST, a); this.tZone = this.tex(2, 128, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, z);
  }
  resize() {
    const gl = this.gl, w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 3);
    if (this.w === w && this.h === h) return; this.w = w; this.h = h;
    const [each, across] = [[1, 640], [1.5, 560], [2, 320]][this.coarse || 0]; // smaller letters show more of the tree; a slow device gets the bigger ones
    let k = Math.max(3, Math.round(dpr * each)); if (w > 700) k = Math.max(k, Math.ceil(w * dpr / across)); // a letter is 2k x 3k pixels
    const cols = Math.ceil(w * dpr / (2 * k)), rows = Math.ceil(h * dpr / (3 * k));
    (this.old || []).forEach(t => gl.deleteTexture(t)); (this.oldF || []).forEach(f => gl.deleteFramebuffer(f));
    Object.assign(this, { cw: 2 * k, ch: 3 * k, cols, rows, W: cols * 2 * k, H: rows * 3 * k, SX: cols * 4, SY: rows * 6 });
    const cv = this.canvas; cv.width = this.W; cv.height = this.H; cv.style.width = this.W / dpr + "px"; cv.style.height = this.H / dpr + "px";
    this.atlas(); const half = (x, y, f) => this.tex(x, y, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, f), near = gl.NEAREST, lin = gl.LINEAR;
    this.tScene = half(this.SX, this.SY, near); this.tDist = half(this.SX, this.SY, near); this.tDepth = this.tex(this.SX, this.SY, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, near);
    this.fScene = this.fbo([this.tScene, this.tDist], this.tDepth);
    this.tA = half(cols, rows, near); this.tB = half(cols, rows, lin); this.fCells = this.fbo([this.tA, this.tB]);
    this.tCanvas = half(this.W, this.H, lin); this.fCanvas = this.fbo([this.tCanvas]);
    this.halos = [2, 4, 8, 16].map(d => [0, 1].map(() => { const t = half(Math.max(1, this.W / d | 0), Math.max(1, this.H / d | 0), lin); return { t, f: this.fbo([t]) }; }));
    this.old = [this.tAtlas, this.tZone, this.tScene, this.tDist, this.tDepth, this.tA, this.tB, this.tCanvas, ...this.halos.flat().map(q => q.t)];
    this.oldF = [this.fScene, this.fCells, this.fCanvas, ...this.halos.flat().map(q => q.f)];
    this.tan = Math.max(this.W < this.H ? .52 : Math.tan(23 * Math.PI / 180), .238 / (this.W / this.H)); // tall or wide, the tree always fits; a short phone keeps room for the name and the greeting
  }
  particles() {
    let r = dice(12); const pick = (n, f) => Array.from({ length: n }, f);
    this.sky = pick(2400, (_, i) => { const a = r() * TAU, e = r() ** 1.3 * 1.45, m = r() ** 3.2, c = [[.72, .82, 1], [1, .95, .86], [.6, .72, 1]][Math.floor(r() * 3)];
      return { p: [Math.cos(a) * Math.cos(e) * 40, 1 + Math.sin(e) * 40, Math.sin(a) * Math.cos(e) * 40], m, c, f: i * 1.7 }; })
      .filter(({ p }) => Math.hypot(Math.atan2(p[0], -p[2]) + .165, (p[1] - 2) / Math.hypot(p[0], p[2]) - .292) > .045); // none in front of the moon
    r = dice(5); this.tail = pick(2600, () => ({ late: r() ** 1.6 * .75, g: [r.normal(), r.normal(), r.normal()] }));
    const burst = (t0, centre, n, power, colour, g, life, seed, up = 0) => { const q = dice(seed); return { t0, centre, colour, g, life, v: pick(n, () => {
      const v = unit([q.normal(), q.normal(), q.normal()]); if (q() < up) v[1] = Math.abs(v[1]); const s = power * q() ** .45; return [v[0] * s, v[1] * s, v[2] * s, life * (.35 + .65 * q())]; }) }; };
    this.bursts = [burst(GROW * BAR, [0, 0, 0], 420, 1.25, [1.5, 1.6, 2], 1.3, 1.3, 40, 1), burst(T_STAR, TIP, 520, 2.1, [2, 1.25, .42], .85, 2.3, 70),
      ...SPOTS.map(([a, far], j) => burst(note(GIFTS, j), turned(polar(a, far), autoSpin(note(GIFTS, j))), 170, .62, [.8, .95, 1.3], 1.6, .75, 50 + j, 1))];
    r = dice(71); this.gold = pick(240, () => [r() * TAU, r(), r.between(.1, .22), r()]);
    r = dice(9); this.flakes = pick(1700, () => { const a = r() * TAU, d = Math.sqrt(r()) * 7.5; return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: r(), v: r.between(.36, .7), a: r() * TAU, g: Math.floor(r() * 6), s: r.between(.75, 1.3) }; });
    r = dice(3); this.bulbLook = this.scene.bulbs.map(b => ({ phase: r(), tint: Math.floor(r() * 5), jewel: r() < .42, y: b[1], ang: Math.atan2(b[2], b[0]) / TAU }));
  }
  fillDust(t, spin) {
    const d = this.dust; let n = 0; const put = (x, y, z, c, k, r, m) => { if (n * 8 >= d.length) return; d.set([x, y, z, c[0] * k, c[1] * k, c[2] * k, r, m], n++ * 8); };
    const mk = .75 + .25 * moonPower(t);
    for (const s of this.sky) put(...s.p, s.c, (.1 + 1.25 * s.m) * (.72 + .28 * Math.sin(t * (.9 + s.f % 2.3) + s.f)) * mk, .03, 12);
    const side = Math.min(3.6, 6.4 * this.tan * this.W / this.H); // a narrow screen brings the falling star in, so it is seen
    const wait = 6.5, nth = Math.floor(t / wait), run = (t - nth * wait) / 1.1; // now and then a shooting star, far away
    if (t > T_END && run < 1) { const h = dice(nth * 97 + 5), a0 = h.between(-.2, .12), e0 = h.between(.30, .40), way = h() < .5 ? -1 : 1;
      for (let i = 0; i < 90; i++) { const q = run - i * .0032; if (q < 0) continue; const a = a0 + way * q * .20, e = e0 - q * .15, k = (1 - i / 90) ** 2 * Math.sin(Math.PI * run);
        put(Math.sin(a) * 34, 2 + e * 34, -Math.cos(a) * 34, [1.3, 1.45, 1.8], k * 1.3, .05, 13); } }
    if (t < GROW * BAR + .7) for (const { late, g } of this.tail) {
      const k = (t - late + .8) / (BAR + .8); if (k <= -.25 || k >= 1) continue; const f = 1 - clamp(k, 0, 1) ** 1.35, w = .006 + .075 * late, glow = Math.exp(-late * 4.6), h = glow * glow;
      put(-side * f + g[0] * w, 5.4 * f + g[1] * w, -3.4 * f + g[2] * w, [.55 + 1.35 * h, .72 + 1.03 * h, 1.25 + .2 * h], glow * 1.5, .013 + .034 * h, 13); }
    for (const b of this.bursts) { const e = t - b.t0; if (e < 0 || e >= b.life) continue;
      for (const v of b.v) for (let q = 0; q < 4; q++) { const s = Math.max(e - .028 * q, 0), m = 1 - Math.exp(-s * 3.2), k = clamp(1 - e / v[3], 0, 1) ** 1.3 * .55 ** q;
        if (k > .01) put(b.centre[0] + v[0] * m, Math.max(b.centre[1] + v[1] * m - .5 * b.g * s * s, .012), b.centre[2] + v[2] * m, b.colour, k, .01, 13); } }
    if (t > T_STAR + .4) for (const [a, u, s, w] of this.gold) { const y = TIP[1] * (1 - (u + (t - T_STAR) * s) % 1), k = (.5 + .5 * Math.sin(t * 5 * (.6 + u) + a * 9)) ** 3 * smooth((t - T_STAR - .4) / .8);
      put(...polar(a + spin * .6 + u, envelope(y) + .08 + .16 * w, y), [1.5, 1.05, .45], k, .009, 13); }
    return n;
  }
  fillSprites(t, view, cam, yaw, still, near) {
    const o = this.sprites, W = this.W, H = this.H; let n = 0; const s = this.flow, cy = Math.cos(yaw), sy = Math.sin(yaw), mk = .55 + .45 * moonPower(t), sk = Math.min(starPower(t), 1.6) * .9;
    const project = (x, y, z, view) => { const w = view[3] * x + view[7] * y + view[11] * z + view[15]; return [((view[0] * x + view[4] * y + view[8] * z + view[12]) / w * .5 + .5) * W, (.5 - (view[1] * x + view[5] * y + view[9] * z + view[13]) / w * .5) * H, w]; };
    for (const f of this.flakes) {
      const y = ((f.y * 6.4 - s * f.v) % 6.4 + 6.4) % 6.4 - .9; if (y < 0) continue;
      const X = f.x + .1 * Math.sin(s * 1.1 + f.a) + .05 * Math.sin(s * 2.7 + f.a * 3), Z = f.z + .08 * Math.cos(s * .9 + f.a), x = cy * X + sy * Z, z = -sy * X + cy * Z;
      const [px, py, w] = project(x, y, z, view); if (w < .45) continue; const size = .046 * f.s * H / (2 * this.tan) / w;
      if (px < -130 || px > W + 130 || py < -130 || py > H + 130 || size > 130) continue;
      const focus = w < 4.4 ? Math.round(clamp(Math.abs(1 / w - 1 / 4.4) * 7.5 - .35, 0, 3)) : 0, tree = Math.exp(-(x * x + z * z) / 1.9) * Math.exp(-((y - 1.4) ** 2) / 3) * sk;
      o.set([px, py, size, Math.hypot(x - cam[0], y - cam[1], z - cam[2]), .72 * mk + tree, .84 * mk + .62 * tree, 1.1 * mk + .26 * tree, clamp(1.1 - .085 * w, .2, .85) * [1, .62, .42, .3][focus], f.g + 6 * focus, Math.log2(Math.max(64 / (2 * size), 1))], n++ * 10); }
    this.lines.forEach((words, row) => [...words].forEach((letter, i) => { // the greeting keeps its place on the screen, and steps aside up close
      const age = t - BAR * (WISH + row * 1.7 + i / 9); if (age < 0 || letter === " ") return;
      const shown = age > .34 ? letter : String.fromCharCode(33 + Math.floor(Math.random() * 94)), m = 1 - row * .074;
      const glow = 1 + 2.2 * Math.exp(-6 * Math.max(age - .34, 0)) + .18 * Math.sin(4 * t - i);
      const [px, py, w] = project((i - words.length / 2 + .5) * .118 * m, .06 + .1 * Math.exp(-5 * age) * Math.abs(Math.sin(11 * age)), 1.8 + row * .46, still); if (near < .01) return;
      const size = .098 * m * H / (2 * this.tan) / w;
      o.set([px, py, size, 0, 1.25 * glow, .95 * glow, .45 * glow, near, 24 + shown.charCodeAt(0) - 33, Math.max(0, Math.log2(64 / (2 * size)))], n++ * 10); }));
    return n;
  }
  fillLights(t) {
    const b = t / BAR, pulse = b > STAR + 1 ? Math.exp(-((b % 1) * BAR) * 4.2) : 0, off = this.nb * 4;
    this.bulbLook.forEach((q, i) => { const e = t - (T_STAR + .05 + .85 * BAR * (TIP[1] - q.y) / TIP[1]), lit = clamp(e / .07, 0, 1) * (1 + 1.9 * Math.exp(-Math.max(e, 0) * 5));
      const wave = b - (STAR + 1.5) - .55 * (1 - q.y / Y1) - .12 * q.ang, gem = q.jewel ? clamp(smooth(wave / .45) * (.62 + .38 * Math.sin(wave * Math.PI)), 0, 1) : 0;
      const k = lit * (.7 + .3 * Math.sin(t * (2.2 + 3 * q.phase) + q.phase * TAU)) * (1 + .55 * pulse), J = JEWELS[(q.tint + Math.floor(Math.max(wave, 0) * 2)) % 5];
      for (let c = 0; c < 3; c++) this.lightData[off + i * 4 + c] = (WARM[c] + (J[c] - WARM[c]) * gem) * k; });
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tLights); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, this.nb, 2, 0, gl.RGBA, gl.FLOAT, this.lightData);
  }
  /** t: seconds since the start. eye: { yaw, pitch, zoom, lift, spin }, what the visitor's fingers did. */
  frame(t, eye) {
    const gl = this.gl, C = autoCamera(t), look = clamp(C.look + eye.lift, .15, 2.9), dist = C.dist * eye.zoom;
    const pitch = clamp(C.pitch + eye.pitch, Math.asin(clamp((.12 - look) / dist, -1, 1)), 1.5), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const cam = [0, look + dist * sp, dist * cp], back = [0, sp, cp], up = [0, cp, -sp], f = this.tan, near = .1, far = 60;
    const see = (cam, up, back) => new Float32Array([1, 0, 0, 0, 0, up[1], back[1], 0, 0, up[2], back[2], 0, 0, -dot3(up, cam), -dot3(back, cam), 1]), V = see(cam, up, back);
    const A = this.W / this.H, P = new Float32Array([1 / (f * A), 0, 0, 0, 0, 1 / f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]), view = mul(P, V);
    const s0 = Math.sin(C.pitch), c0 = Math.cos(C.pitch), still = mul(P, see([0, C.look + C.dist * s0, C.dist * c0], [0, c0, -s0], [0, s0, c0]));
    const world = autoSpin(Math.min(t, T_END)) + eye.spin, spin = world + eye.yaw, st = starPower(t), mk = moonPower(t), flash = t >= T_STAR ? Math.exp(-(t - T_STAR) * 2.3) : 0;
    const count = Math.floor(this.scene.count * this.fraction), grow = Math.sqrt(1500000 / count) * .8, dt = clamp(t - this.last, 0, .1); this.last = t;
    this.flow += dt * (1 - .8 * smooth((t / BAR - HUSH) / .7) + .8 * smooth((t / BAR - STAR) / .5));
    this.fillLights(t); const nl = t > T_STAR ? this.nb : 0;
    const all = { t, spin, breath: 1, view, moon: this.moon, cam, L: MOON, star: st, moon_k: mk, snow: .22 + .78 * between(t, 2, END), tip: TIP, scale: this.SY / (2 * f), grow, yaw: eye.yaw };
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
    // the moon's shadow, from a third of the points
    this.target(this.fShadow); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); this.use(this.p.shadow, { ...all, grow: Math.min(2, grow * .7) }); gl.bindVertexArray(this.vPoints); gl.drawArrays(gl.POINTS, 0, Math.floor(count * .4));
    if (nl) { gl.disable(gl.DEPTH_TEST); this.target(this.fWarm); this.full(this.p.warm, { lights: this.tLights, n_lights: nl }); gl.enable(gl.DEPTH_TEST); }
    // the scene, drawn small
    this.target(this.fScene); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [1e3, 0, 0, 0]); gl.clear(gl.DEPTH_BUFFER_BIT);
    const waves = new Float32Array(48), gifts = new Float32Array(32); waves.set([0, 0, GROW * BAR, 1]);
    SPOTS.forEach(([a, r], j) => { const t0 = note(GIFTS, j), p = turned(polar(a, r), autoSpin(t0) + eye.yaw), q = turned(polar(a, r), spin); waves.set([p[0], p[2], t0, .3], 4 + j * 4); gifts.set([q[0], q[2], clamp((t - t0 + .3) / .3, 0, 1), 0], j * 4); });
    waves.set([0, 0, T_STAR, 1.35], 36);
    this.full(this.p.ground, { ...all, shadow: this.tShadow, warm: this.tWarm, axes: new Float32Array([1, 0, 0, ...up, ...back]), field: [f * A, f], waves, gifts, n_lights: nl });
    this.use(this.p.points, { ...all, shadow: this.tShadow, lights: this.tLights }); gl.bindVertexArray(this.vPoints); gl.drawArrays(gl.POINTS, 0, count);
    const nd = this.fillDust(t, world); gl.bindBuffer(gl.ARRAY_BUFFER, this.bDust); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.dust, 0, nd * 8);
    this.use(this.p.dust, all); gl.bindVertexArray(this.vDust); gl.drawArrays(gl.POINTS, 0, nd);
    // the cells: here the scene becomes letters
    gl.disable(gl.DEPTH_TEST); this.target(this.fCells); const q = 1 / (view[7] * TIP[1] + view[11] * TIP[2] + view[15]), per = this.rows / (2 * f), turn = ((eye.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
    this.full(this.p.cells, { t, grid: [this.cols, this.rows], cell: [this.cw, this.ch], px: 12 / this.cw * eye.zoom, star_px: [this.W / 2, ((view[5] * TIP[1] + view[13]) * q * .5 + .5) * this.H, q > 0 ? st : 0], flash,
      horizon: .5 - .5 * Math.tan(pitch) / f, moon_k: mk, drift: .15 + .85 * Math.min(1, t / T_END), band: 0, sky_off: [-turn * per * 1.5, -pitch * per], S: this.tScene, GL: this.tZone, SETS: this.tSets });
    this.target(this.fCanvas); this.full(this.p.letters, { cell: [this.cw, this.ch], grid: [this.cols, this.rows], tall: this.H, A: this.tA, B: this.tB, ATL: this.tAtlas });
    const ns = this.fillSprites(t, view, cam, eye.yaw, still, smooth((eye.zoom - .6) / .25)); gl.bindBuffer(gl.ARRAY_BUFFER, this.bFlakes); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sprites, 0, ns * 10);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.use(this.p.flakes, { canvas: [this.W, this.H], art: this.H, GLYPHS: this.tGlyphs, DIST: this.tDist }); gl.bindVertexArray(this.vFlakes); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ns); gl.disable(gl.BLEND);
    let from = this.tCanvas; for (const pair of this.halos) for (let k = 0; k < 2; k++) { const { t: tx, f: fb } = pair[k]; this.target(fb); this.full(this.p.blur, { T: from, threshold: from === this.tCanvas ? 1 : 0, pitch: k ? [0, 1 / tx.size[1]] : [1 / tx.size[0], 0] }); from = tx; }
    this.target(null); this.full(this.p.final, { t, canvas: [this.W, this.H], flash, C: this.tCanvas, B0: this.halos[0][1].t, B1: this.halos[1][1].t, B2: this.halos[2][1].t, B3: this.halos[3][1].t });
  }
}
