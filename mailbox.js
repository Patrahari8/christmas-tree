// Where replies are kept: a Firestore database, spoken to over plain HTTPS.
// These two values name the project; they are not secrets. firestore.rules decides who may do what.
const MAILBOX = { project: "hari-christmas-tree", key: "AIzaSyCSfMIc-TEIpLctnOUqW3U5S6fZvUYgpIE" };
if (["127.0.0.1", "localhost"].includes(location.hostname)) Object.assign(MAILBOX, { project: "demo-christmas-tree", key: "local", store: "http://127.0.0.1:8282", login: "http://127.0.0.1:9199/identitytoolkit.googleapis.com" });
const FEELINGS = ["Loved it", "Liked it", "It was okay"];
const documentsPath = `projects/${MAILBOX.project}/databases/(default)/documents`;
const storeUrl = `${MAILBOX.store || "https://firestore.googleapis.com"}/v1/${documentsPath}`;
const loginUrl = `${MAILBOX.login || "https://identitytoolkit.googleapis.com"}/v1/accounts:signInWithPassword?key=${MAILBOX.key}`;

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) }), body = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(Error(body.error?.message || "Request failed"), { status: response.status });
  return body;
}
/** Adds one record. Sending the same id twice keeps only the first, so a retry never makes a copy. */
async function addRecord(place, id, values) {
  const fields = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { stringValue: value }]));
  const write = { update: { name: `${documentsPath}/${place}/${id}`, fields }, updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } };
  try { await request(`${storeUrl}:commit`, { method: "POST", keepalive: true, body: JSON.stringify({ writes: [write] }) }); } catch (error) { if (error.status !== 409) throw error; }
}
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
const leaveReply = (id, reply) => addRecord("replies", id, reply);
/** Notes that a card was "made" or "opened". A card never waits for this, or fails because of it. */
const noteCard = (event, card, from, to) => { if (MAILBOX.project) addRecord("cards", newId(), { event, card, from, to }).catch(() => {}); };
