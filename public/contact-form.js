const form = document.getElementById("lead-form");
const statusBox = document.getElementById("contact-status");
const button = form.querySelector('button[type="submit"]');
const buttonLabel = button.innerHTML;

function showStatus(state, html) {
  statusBox.dataset.state = state;
  statusBox.innerHTML = html;
  statusBox.hidden = false;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  button.textContent = "Sending…";
  statusBox.hidden = true;

  let sent = false;
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json().catch(() => ({}));
    sent = response.ok && result.ok === true;
  } catch {
    sent = false;
  }

  if (sent) {
    form.reset();
    showStatus("success", "Thanks &mdash; your request was sent. Simple Man Plumbing will reply to the email or phone number you provided.");
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "generate_lead", form_id: "lead-form" });
  } else {
    showStatus(
      "error",
      'Sorry, your request didn&rsquo;t go through. Please call <a href="tel:7658608667">(765) 860-8667</a> or email <a href="mailto:service@simplemanplumbing.tech">service@simplemanplumbing.tech</a>.',
    );
  }
  button.disabled = false;
  button.innerHTML = buttonLabel;
});
