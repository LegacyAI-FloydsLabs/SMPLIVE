const form = document.getElementById("lead-form");
const draftLink = document.getElementById("contact-draft-link");
const recipient = draftLink.getAttribute("href");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const fields = new FormData(form);
  const details = [
    ["Name", "name"],
    ["Best callback number", "phone"],
    ["Email", "email"],
    ["City or neighborhood", "city"],
    ["What can we help with?", "topic"],
    ["Request details", "message"],
  ];
  const body = details.flatMap(([label, key]) => {
    const value = fields.get(key).trim().replace(/\r?\n/g, "\r\n");
    return value ? [label + ": " + value] : [];
  }).join("\r\n");
  const subject = encodeURIComponent("Plumbing service request");
  draftLink.href = recipient + "?subject=" + subject + "&body=" + encodeURIComponent(body);
  draftLink.click();
  draftLink.href = recipient;
});
