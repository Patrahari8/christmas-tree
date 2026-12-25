// Your name. Left empty, it uses your GitHub username from the page's own address.
const NAME = "";
const LINES = ["MERRY CHRISTMAS", "HAPPY NEW YEAR"]; // up to 15 plain letters each

const $ = id => document.getElementById(id), canvas = $("c"), music = $("music"), cover = $("open");
const user = NAME || (location.hostname.endsWith(".github.io") ? "@" + location.hostname.split(".")[0] : "");
$("name").textContent = user; $("msg").textContent = user ? "A Christmas gift from " + user : "A Christmas gift for you";

const eye = { yaw: 0, pitch: 0, zoom: 1, lift: 0, spin: 0 }, speed = { yaw: 0, pitch: 0 };
let engine, start = 0, touched = -1e9, everTouched = false, turning = 1;

// ---- fingers: one turns the view, two go closer or slide up and down
const fingers = new Map(); let gap = 0, mid = 0;
const now = () => performance.now();
const pair = () => { const [a, b] = [...fingers.values()]; return [Math.hypot(a.x - b.x, a.y - b.y), (a.y + b.y) / 2]; };
canvas.addEventListener("pointerdown", e => { try { canvas.setPointerCapture(e.pointerId); } catch {} fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); speed.yaw = speed.pitch = 0; if (fingers.size === 2) [gap, mid] = pair(); });
canvas.addEventListener("pointermove", e => {
  const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; touched = now();
  if (Math.abs(dx) + Math.abs(dy) > 1) { everTouched = true; }
  if (fingers.size === 1) { const k = 4.2 / Math.min(innerWidth, 600); speed.yaw = dx * k; speed.pitch = dy * k * .7; eye.yaw += speed.yaw; eye.pitch += speed.pitch; }
  else if (fingers.size === 2) { const [g, m] = pair(); eye.zoom *= gap / Math.max(g, 1); eye.lift += (m - mid) * .004 * eye.zoom; gap = g; mid = m; }
  limits();
});
const drop = e => { fingers.delete(e.pointerId); if (fingers.size) speed.yaw = speed.pitch = 0; };
canvas.addEventListener("pointerup", drop); canvas.addEventListener("pointercancel", drop);
canvas.addEventListener("wheel", e => { e.preventDefault(); eye.zoom *= Math.exp(e.deltaY * .001); touched = now(); everTouched = true; limits(); }, { passive: false });
addEventListener("keydown", e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (k && start) { eye.yaw += k[0]; eye.pitch += k[1]; touched = now(); everTouched = true; limits(); } });
document.addEventListener("gesturestart", e => e.preventDefault());
function limits() {
  eye.zoom = clamp(eye.zoom, .3, 1.5); eye.lift = clamp(eye.lift, -1.1, 1.6);
  const c = autoCamera(clock()), look = clamp(c.look + eye.lift, .15, 2.9);
  eye.pitch = clamp(eye.pitch, Math.asin(clamp((.12 - look) / (c.dist * eye.zoom), -1, 1)) - c.pitch, 1.5 - c.pitch);
}

// ---- time follows a steady clock; it stops while the page is hidden
let hiddenAt = 0; const clock = () => start ? (now() - start) / 1000 : 0;
document.addEventListener("visibilitychange", () => { if (!start) return;
  if (document.hidden) { hiddenAt = now(); music.pause(); } else { start += now() - hiddenAt; music.play().catch(() => {}); last = now(); slow = 0; requestAnimationFrame(loop); } });

let last = 0, slow = 0, seen = 0;
function loop() {
  if (document.hidden) return; const n = now(), ms = n - last, dt = Math.min(ms / 1000, .1), t = clock(); last = n;
  engine.resize();
  if (!fingers.size) { const k = Math.exp(-dt * 3); eye.yaw += speed.yaw * dt * 40; eye.pitch += speed.pitch * dt * 40; speed.yaw *= k; speed.pitch *= k; if (Math.abs(speed.pitch) > 1e-4) limits(); }
  else if (n - touched > 60) speed.yaw = speed.pitch = 0;
  const rest = n - touched > 5000 ? 1 : 0; turning += (rest - turning) * Math.min(1, dt * 2); if (t > T_END) eye.spin += .31 * turning * dt; // left alone, the tree turns by itself
  $("hint").className = t > BAR * (WISH + 3.4) && !everTouched ? "on" : "";
  engine.frame(t, eye);
  // a slower phone draws fewer points
  slow += ms; if (++seen === 40) { const avg = slow / 40; if (avg > 34 && engine.fraction > .3) engine.fraction = Math.max(.3, engine.fraction * .72); seen = 0; slow = 0; }
  requestAnimationFrame(loop);
}

function fallback(why) { // very old phones get the film instead
  console.warn(why); canvas.remove(); const v = document.createElement("video"); v.src = "christmas-tree.mp4"; v.playsInline = true; v.loop = true; v.poster = "poster.jpg"; document.body.prepend(v);
  $("go").textContent = "Tap to open"; cover.disabled = false; cover.onclick = () => v.play().then(() => cover.hidden = true).catch(() => {});
}
(async () => {
  try { await Promise.race([document.fonts.load("bold 20px Tree"), new Promise(r => setTimeout(r, 4000))]); } catch {}
  await new Promise(r => setTimeout(r, 60));
  try { engine = new Engine(canvas, buildScene(matchMedia("(pointer: coarse)").matches ? .26 : .4), LINES); engine.frame(0, eye); } catch (e) { return fallback(e); }
  $("go").textContent = "Tap to open"; cover.disabled = false;
  // phones only allow sound after a tap, so the tap starts the tree and the music together
  cover.onclick = async () => { cover.disabled = true; music.currentTime = 0;
    try { await Promise.race([music.play(), new Promise(r => setTimeout(r, 1500))]); } catch {}
    start = last = now() - (music.currentTime || 0) * 1000; last = now(); cover.hidden = true; requestAnimationFrame(loop); };
})();
