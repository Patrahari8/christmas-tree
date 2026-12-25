// Two names in, one link out. The names travel in the link itself, so the card works even if the note to the owner is lost.
const field = id => document.getElementById(id), tidy = text => text.trim().replace(/\s+/g, " ").slice(0, 24);
if (new URLSearchParams(location.search).get("card") === "newyear") document.querySelector("[value=newyear]").checked = true; // the choice is hidden until the New Year card is out
field("form").addEventListener("submit", event => {
  event.preventDefault(); const to = tidy(field("to").value), from = tidy(field("from").value), card = new FormData(event.target).get("card");
  for (const [id, name] of [["to", to], ["from", from]]) if (!name) { field(id).value = ""; field(id).reportValidity(); return; }
  const url = new URL(card === "newyear" ? "newyear.html" : "./", location.href.split("?")[0]).href + `?to=${encodeURIComponent(to)}&from=${encodeURIComponent(from)}`;
  field("ready").textContent = `Your card for ${to} is ready.`; field("link").value = url; field("look").href = url;
  field("whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(`${to}, I made this for you. Open it with your sound on: ${url}`);
  field("copy").textContent = "Copy link"; field("form").hidden = true; field("done").hidden = false; noteCard("made", card, from, to);
});
field("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(field("link").value); field("copy").textContent = "Copied"; }
  catch { field("link").select(); field("copy").textContent = "Press and hold the link to copy"; }
});
field("again").addEventListener("click", () => { field("form").hidden = false; field("done").hidden = true; field("to").value = ""; field("to").focus(); });
