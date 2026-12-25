// The letter the tree arrives in: a paper envelope in real 3D. It turns by itself or under a finger;
// opened, its seal gives, the card slides out and the view falls into the card's night sky.
const WORDS = window.LETTER_WORDS || { mark: "25 DEC 2026", gift: "A Christmas gift for" };
class Envelope {
  /** root: the element to build in. to, from: the names written on the paper. */
  constructor(root, to, from) {
    const part = (cls, parent, text = "") => { const e = document.createElement("span"); e.className = cls; e.textContent = text; parent.append(e); return e; };
    const name = (parent, text) => { part("who", parent, text).style.fontSize = Math.min(8, 60 / (text.length * .6)) + "em"; };
    const snow = part("snow", root);
    for (let i = 0; i < 34; i++) { const f = part("", snow, "*+.*"[i % 4]), s = 9 + (i * 7) % 15, fall = 9 + (i * 5) % 11;
      f.style.cssText = `left:${(i * 37.7) % 100}%;font-size:${s}px;opacity:${.15 + s / 48};animation-duration:${fall}s;animation-delay:${-(i * 3.3) % fall}s`; }
    const stage = part("stage", root); part("glow", stage);
    this.float = part("float", stage); this.body = part("body", this.float);
    for (const side of ["left", "right", "bottom"]) part("edge " + side, this.body); this.lip = part("edge top", this.body);
    const front = part("face address", this.body); part("stamp", front, "*"); part("mark", front, WORDS.mark);
    const lines = part("lines", front); part("small", lines, "To"); name(lines, to); part("small", lines, "From"); name(lines, from);
    part("face lining", this.body);
    this.card = part("card", this.body); this.words = part("words", this.card);
    part("spark", this.words, "*"); part("small", this.words, WORDS.gift); name(this.words, to);
    part("face pocket sides", this.body); part("face pocket low", this.body);
    this.flap = part("flap", this.body); part("outer", this.flap); part("inner", this.flap); this.seal = part("seal", this.flap, "*");
    this.black = part("black", root);
    this.root = root; this.yaw = 205; this.pitch = 8; this.push = 0; this.held = null; this.moved = 0; this.opening = -1; this.draw();
    root.addEventListener("pointerdown", e => { this.held = { x: e.clientX, y: e.clientY }; this.moved = 0; this.push = 0; });
    addEventListener("pointermove", e => { if (!this.held || this.opening >= 0) return; const dx = e.clientX - this.held.x, dy = e.clientY - this.held.y;
      this.held = { x: e.clientX, y: e.clientY }; this.moved += Math.abs(dx) + Math.abs(dy); this.push = dx * .5; this.yaw += this.push; this.pitch = clamp(this.pitch - dy * .3, -35, 35); });
    for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => { this.held = null; });
  }
  /** Was the last press a turn of the envelope, not a tap? */
  get dragged() { return this.moved > 10; }

  turn() { // waiting to be opened
    let last = performance.now();
    const step = n => { const dt = Math.min((n - last) / 1000, .05); last = n; if (this.opening >= 0) return;
      if (!this.held) { const edge = Math.sin(this.yaw * Math.PI / 180) ** 2; // slow where there is something to read
        this.yaw += (12 + 70 * edge) * dt + this.push * dt * 60; this.push *= Math.exp(-dt * 4); this.pitch += (8 - this.pitch) * dt; }
      this.draw(); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  /** Plays the opening. Resolves when the screen is black. */
  open() {
    this.opening = 0; this.from = [this.yaw, this.pitch]; this.to = Math.round(this.yaw / 360) * 360; this.root.classList.add("opening");
    const speed = matchMedia("(prefers-reduced-motion: reduce)").matches ? 4 : 1; let last = performance.now();
    return new Promise(done => { const step = n => { this.opening += Math.min((n - last) / 1000, .05) * speed; last = n; this.draw();
      if (this.opening < Envelope.LENGTH) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); });
  }
  draw() {
    const t = this.opening, ease = (a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    const face = ease(0, .9), crack = ease(.85, 1.05) - ease(1.05, 1.3), lift = ease(1.15, 1.95), rise = ease(1.75, 2.75), centre = ease(2.7, 3.4), dive = clamp((t - 3.1) / 1.3, 0, 1) ** 3;
    if (t >= 0) { this.yaw = this.from[0] + (this.to - this.from[0]) * face; this.pitch = this.from[1] + (4 * (1 - centre) - this.from[1]) * face; }
    this.body.style.transform = `translateY(${24 * rise - 24 * centre}em) rotateX(${-this.pitch}deg) rotateY(${this.yaw}deg)`;
    this.body.style.setProperty("--shade", .5 * Math.abs(Math.sin(this.yaw * Math.PI / 180)));
    this.seal.style.transform = `translate3d(-50%,-50%,.06em) scale(${1 + .22 * crack})`; this.seal.style.filter = `brightness(${1 + crack})`;
    this.flap.style.transform = `translateZ(${2.2 - 3.6 * lift}em) rotateX(${186 * lift}deg)`;
    this.lip.style.opacity = lift ? 0 : 1; // the flap covers this edge, an open envelope has none
    this.card.style.transform = `translate3d(0,${-66 * rise + 66 * centre}em,${36 * centre + 208 * dive}em)`;
    this.words.style.opacity = 1 - clamp((dive - .12) / .4, 0, 1); this.black.style.opacity = clamp((dive - .3) / .5, 0, 1);
  }
}
Envelope.LENGTH = 4.5;
