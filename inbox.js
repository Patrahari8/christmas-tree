// The owner's page. The database checks the login on every request, so this page holds nothing to protect.
const el = id => document.getElementById(id), SESSION = "christmas-inbox";
let tab = "letters", session = JSON.parse(sessionStorage.getItem(SESSION) || "null"), next = "", shown = 0;
const say = text => { el("status").textContent = text; };
const asOwner = (path, options) => request(storeUrl + path, { ...options, headers: { Authorization: "Bearer " + session.token } });

function show(open) { el("login").hidden = open; el("inbox").hidden = !open; }
function leave(why = "") { session = null; sessionStorage.removeItem(SESSION); el("letters").replaceChildren(); el("password").value = ""; show(false); say(why); }
function explain(error) {
  if (error.status === 401) leave("You were logged out. Log in again.");
  else if (error.status === 403) leave("This login isn't allowed to read the letters.");
  else say("Couldn't reach the mailbox. Check your internet and try again.");
}
function letterCard(doc) {
  const value = key => doc.fields[key]?.stringValue || "", make = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
  const card = make("article", { "Liked it": "liked", "It was okay": "okay" }[value("feeling")] || "", ""), top = make("header", "", ""), foot = make("footer", "", ""), remove = make("button", "", "Delete");
  top.append(make("span", "who", value("name") || "No name"), make("span", "feeling", value("feeling")));
  const when = new Date(doc.fields.at.timestampValue).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  foot.append(make("span", "", when + (value("to") ? " · from the " + value("to") + " link" : "")), remove);
  remove.onclick = async () => { // the second press deletes
    if (remove.textContent === "Delete") { remove.textContent = "Delete forever?"; setTimeout(() => { if (!remove.disabled) remove.textContent = "Delete"; }, 4000); return; }
    remove.disabled = true;
    try { await asOwner("/replies/" + doc.name.split("/").pop(), { method: "DELETE" }); card.remove(); shown--; count(); } catch (error) { remove.disabled = false; remove.textContent = "Delete"; explain(error); }
  };
  card.append(top); if (value("text")) card.append(make("p", "text", value("text"))); card.append(foot); return card;
}
const count = () => { if (tab === "letters") el("count").textContent = shown ? shown + (next ? "+" : "") + (shown === 1 ? " letter" : " letters") : "No letters yet. They will appear here when someone replies."; };
/** Every line about the same card, from the same person to the same person, becomes one entry. */
function groupCards(docs) {
  const groups = new Map();
  for (const doc of docs) { const value = key => doc.fields[key].stringValue, key = JSON.stringify([value("card"), value("from").toLowerCase(), value("to").toLowerCase()]);
    if (!groups.has(key)) groups.set(key, { card: value("card"), from: value("from"), to: value("to"), last: doc.fields.at.timestampValue, opened: 0, docs: [] });
    const group = groups.get(key); group.docs.push(doc); if (value("event") === "opened") group.opened++; }
  return [...groups.values()];
}
function sentCard(group) {
  const make = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
  const card = make("article", group.card === "newyear" ? "liked" : "", ""), top = make("header", "", ""), foot = make("footer", "", "");
  top.append(make("span", "who", `${group.from} to ${group.to || "anyone"}`), make("span", "feeling", group.card === "newyear" ? "New Year" : "Christmas"));
  foot.append(make("span", "", (group.opened ? `Opened ${group.opened === 1 ? "once" : group.opened + " times"}` : "Not opened yet") + " · latest " + new Date(group.last).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })));
  card.append(top, foot); return card;
}
async function loadCards() {
  const docs = []; let token = "";
  do { const page = await asOwner("/cards?pageSize=300&orderBy=" + encodeURIComponent("at desc") + (token ? "&pageToken=" + encodeURIComponent(token) : "")); docs.push(...(page.documents || [])); token = page.nextPageToken || ""; } while (token && docs.length < 1500);
  const groups = groupCards(docs), opened = groups.reduce((sum, group) => sum + group.opened, 0);
  el("letters").replaceChildren(...groups.map(sentCard)); el("more").hidden = true;
  el("count").textContent = groups.length ? `${groups.length} ${groups.length === 1 ? "card" : "cards"}, opened ${opened} ${opened === 1 ? "time" : "times"}${token ? " (latest 1,500 records)" : ""}` : "No cards yet. They appear here when someone makes or opens one."; show(true);
}
function pick(name) { tab = name; el("tabLetters").setAttribute("aria-pressed", name === "letters"); el("tabCards").setAttribute("aria-pressed", name === "cards"); el("letters").replaceChildren(); el("count").textContent = "Loading..."; load(true); }
async function load(fresh) {
  say("");
  try {
    if (tab === "cards") { await loadCards(); return; }
    const page = await asOwner("/replies?pageSize=50&orderBy=" + encodeURIComponent("at desc") + (fresh ? "" : "&pageToken=" + encodeURIComponent(next)));
    if (fresh) { el("letters").replaceChildren(); shown = 0; }
    const docs = page.documents || []; el("letters").append(...docs.map(letterCard)); shown += docs.length; next = page.nextPageToken || "";
    el("more").hidden = !next; count(); show(true);
  } catch (error) { explain(error); }
}
el("login").addEventListener("submit", async event => {
  event.preventDefault(); el("enter").disabled = true; say("");
  try {
    const { idToken } = await request(loginUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: el("email").value.trim(), password: el("password").value, returnSecureToken: true }) });
    session = { token: idToken }; sessionStorage.setItem(SESSION, JSON.stringify(session)); el("password").value = ""; await load(true);
  } catch (error) { say(error.status === 400 ? (error.message.startsWith("TOO_MANY") ? "Too many tries. Wait a few minutes." : "Wrong email or password.") : "Couldn't log in. Check your internet and try again."); }
  el("enter").disabled = false;
});
el("tabLetters").onclick = () => pick("letters"); el("tabCards").onclick = () => pick("cards");
el("refresh").onclick = () => load(true); el("more").onclick = () => load(false); el("leave").onclick = () => leave();
if (!MAILBOX.project) { el("enter").disabled = true; say("The mailbox isn't set up yet."); } else if (session) load(true);
