// The heart: a visitor says how it felt and leaves a few words that only the sender can read.
const replyBox = $("reply");
if (MAILBOX.project) {
  const words = $("replyText"), sender = $("replyName"), send = $("replySend"), status = $("replyStatus"), id = crypto.randomUUID().replaceAll("-", "");
  $("likes").textContent = "Reply"; $("like").setAttribute("aria-label", "Reply to " + user); $("replyTo").textContent = "Only " + user + " can read this.";
  sender.value = named;
  FEELINGS.forEach((feeling, i) => { const label = document.createElement("label"), radio = document.createElement("input"), text = document.createElement("span");
    Object.assign(radio, { type: "radio", name: "feeling", value: feeling, checked: !i }); text.textContent = feeling; label.append(radio, text); $("feelings").append(label); });
  $("like").addEventListener("click", event => { event.preventDefault(); replyBox.showModal(); });
  $("replyClose").addEventListener("click", () => replyBox.close());
  $("replyForm").addEventListener("submit", async event => {
    event.preventDefault(); if (send.disabled) return; send.disabled = true; status.textContent = "Sending...";
    try {
      await leaveReply(id, { name: sender.value.trim(), feeling: new FormData(event.target).get("feeling"), text: words.value.trim(), to: named });
      $("replyForm").hidden = true; $("replyDone").hidden = false; $("likes").textContent = "Sent"; $("replyClose").focus();
    } catch { status.textContent = "That didn't send. Check your internet and try again."; send.disabled = false; }
  });
}
