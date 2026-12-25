// Your name. Left empty, it uses your GitHub username from the page's own address.
const NAME = "Hari";
const LINES = ["MERRY CHRISTMAS"]; // one or two lines, up to 15 plain letters each

const $ = id => document.getElementById(id), canvas = $("c"), music = $("music"), cover = $("open");
const nameIn = key => (new URLSearchParams(location.search).get(key) || "").trim().replace(/\s+/g, " ").slice(0, 24);
const CARD = window.LETTER_WORDS ? "newyear" : "christmas", sentBy = nameIn("from"); // a link with &from= was made by someone else, on make.html
const user = sentBy || NAME || (location.hostname.endsWith(".github.io") ? "@" + location.hostname.split(".")[0] : "");
// A link ending in ?to=Kritika puts that name on the envelope and in gold above the star. Without it there is no sign.
const named = nameIn("to"), canReply = Boolean(MAILBOX.project) && (!sentBy || sentBy === NAME), guest = named || "You";
const SIGN_TEXT = [...(named.length > 12 ? named.split(" ")[0] : named).toUpperCase()].slice(0, 12).join("");
$("name").textContent = user && "From " + user;
if (user.length > 14) $("name").style.fontSize = "12px";
if (sentBy && sentBy !== NAME) { const maker = document.createElement("small"); maker.textContent = "Card made by " + NAME; $("name").append(maker); } // stays on screen for the whole card cover.setAttribute("aria-label", "A letter for " + guest + ". Open it.");
if (matchMedia("(pointer: fine)").matches) $("hint").innerHTML = "Drag to look around<br>Scroll to go closer";
const letter = new Envelope(cover, guest, user || "A friend");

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
addEventListener("keydown", e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (k && start && !$("reply").open) { eye.yaw += k[0]; eye.pitch += k[1]; touched = now(); everTouched = true; limits(); } });
document.addEventListener("gesturestart", e => e.preventDefault());
function limits() {
  eye.zoom = clamp(eye.zoom, .3, 1.5); eye.lift = clamp(eye.lift, -1.1, 1.6);
  const c = autoCamera(clock()), look = clamp(c.look + eye.lift, .15, 2.9);
  eye.pitch = clamp(eye.pitch, Math.asin(clamp((.12 - look) / (c.dist * eye.zoom), -1, 1)) - c.pitch, 1.5 - c.pitch);
}

// ---- time follows a steady clock; it stops while the page is hidden
let hiddenAt = 0; const clock = () => start ? (now() - start) / 1000 : 0;
document.addEventListener("visibilitychange", () => { if (!start) return;
  if (document.hidden) { hiddenAt = now(); music.pause(); } else { start += now() - hiddenAt; if (sung) music.play().catch(() => {}); last = now(); slow = 0; requestAnimationFrame(loop); } });

const FALL = 1.2; // seconds of falling star before the first note
let sung = false, player = music;
$("sound").addEventListener("click", () => { const quiet = !player.muted; player.muted = quiet; $("sound").setAttribute("aria-pressed", quiet); });
function sing() { // the picture waits for the sound, so the two stay together
  sung = true; music.currentTime = 0; music.muted = false; $("sound").hidden = false;
  music.play().then(() => { const late = clock() - music.currentTime; if (late > .02 && late < 1.5) start += late * 1000; }).catch(() => {});
}

// The heart opens the reply box (reply.js). With no mailbox set up it leads to the repo, and shows its stars.
let offered = false;
function offerLike() {
  if (offered) return; offered = true; setTimeout(() => { $("hint").hidden = true; $("make").className = "on"; }, 7000);
  if (sentBy && !canReply) return; // replies reach Hari, so they are not offered on a card from someone else
  $("like").className = "on"; if (MAILBOX.project) return;
  fetch("https://api.github.com/repos/Patrahari8/christmas-tree").then(r => r.ok ? r.json() : {}).then(repo => { if (repo.stargazers_count > 0) $("likes").textContent = "Like " + repo.stargazers_count; }).catch(() => {});
}

let last = 0, slow = 0, seen = 0;
function loop() {
  if (document.hidden) return; const n = now(), ms = n - last, dt = Math.min(ms / 1000, .1), t = clock(); last = n;
  if (!sung && t >= 0) sing();
  $("dark").style.opacity = clamp(-t / FALL * 1.6 - .5, 0, 1);
  if (!$("reply").open) engine.resize(); // a phone keyboard must not redraw the scene
  if (!fingers.size) { const k = Math.exp(-dt * 3); eye.yaw += speed.yaw * dt * 40; eye.pitch += speed.pitch * dt * 40; speed.yaw *= k; speed.pitch *= k; if (Math.abs(speed.pitch) > 1e-4) limits(); }
  else if (n - touched > 60) speed.yaw = speed.pitch = 0;
  const rest = n - touched > 5000 ? 1 : 0; turning += (rest - turning) * Math.min(1, dt * 2); if (t > T_END) eye.spin += .31 * turning * dt; // left alone, the tree turns by itself
  $("hint").className = t > BAR * (WISH + 3.4) && !everTouched ? "on" : "";
  if (t > BAR * (WISH + 3.4)) offerLike();
  engine.frame(t, eye);
  // a slower phone draws fewer points
  slow += ms; if (++seen === 40) { const avg = slow / 40; if (avg > 34 && (engine.coarse || 0) < 2) { engine.coarse = (engine.coarse || 0) + 1; engine.w = 0; } else if (avg > 34 && engine.fraction > .3) engine.fraction = Math.max(.3, engine.fraction * .72); seen = 0; slow = 0; }
  requestAnimationFrame(loop);
}

// Phones only allow sound after a tap. The tap wakes the player in silence; it plays once the letter is open.
const wake = media => { media.muted = true; media.play().then(() => { if (!media.dataset.go) media.pause(); }).catch(() => {}); };
function ready(media, show) {
  $("go").textContent = "Tap to open"; cover.disabled = false; letter.turn();
  cover.onclick = async () => { if (letter.dragged && letter.opening < 0) { letter.moved = 0; return; }
    if (letter.opening >= 0) return; wake(media); noteCard("opened", CARD, user, named); await letter.open(); media.dataset.go = 1; show(); cover.hidden = true; };
}
function fallback(why) { // very old phones get the film instead
  console.warn(why); canvas.remove();
  if (window.PLAIN_PAGE) { PLAIN_PAGE(); return ready(music, () => { sing(); setTimeout(offerLike, 8000); }); }
  const v = document.createElement("video"); v.src = "christmas-tree.mp4"; v.playsInline = true; v.loop = true; v.poster = "poster.jpg"; document.body.prepend(v);
  if (named) $("name").textContent = "For " + named + ", from " + user;
  ready(v, () => { player = v; $("sound").hidden = false; setTimeout(offerLike, 18000); v.currentTime = 0; v.muted = false; v.play().catch(() => { v.controls = true; }); });
}
(async () => {
  try { await Promise.race([document.fonts.load("bold 20px Tree"), new Promise(r => setTimeout(r, 4000))]); } catch {}
  await new Promise(r => setTimeout(r, 60));
  try { engine = new Engine(canvas, buildScene(matchMedia("(pointer: coarse)").matches ? .45 : .6, SIGN_TEXT), LINES); engine.frame(-FALL, eye); } catch (e) { return fallback(e); }
  ready(music, () => { $("dark").style.opacity = 1; last = now(); start = last + FALL * 1000; requestAnimationFrame(loop); });
})();
