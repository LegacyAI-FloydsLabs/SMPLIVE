const RESEND_ENDPOINT = "https://api.resend.com/emails";
const FROM_ADDRESS = "Simple Man Plumbing Website <forms@simplemanplumbing.tech>";
const TOPICS = [
  "A leak or repair",
  "A water heater",
  "A bathroom or kitchen project",
  "A whole-home repipe",
  "An after-hours emergency",
  "Something else",
];
const LIMITS = { name: 100, phone: 40, email: 254, city: 100, message: 5000 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value, limit) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function singleLine(value) {
  return value.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ");
}

export function validateSubmission(input) {
  const body = input && typeof input === "object" ? input : {};
  if (clean(body.website, 200)) return { spam: true };

  const fields = {
    name: singleLine(clean(body.name, LIMITS.name)),
    phone: singleLine(clean(body.phone, LIMITS.phone)),
    email: singleLine(clean(body.email, LIMITS.email)),
    city: singleLine(clean(body.city, LIMITS.city)),
    topic: TOPICS.includes(body.topic) ? body.topic : "Something else",
    message: clean(body.message, LIMITS.message).replace(/\r\n?/g, "\n"),
  };

  const errors = [];
  if (!fields.name) errors.push("name");
  if ((fields.phone.match(/\d/g) ?? []).length < 7) errors.push("phone");
  if (!EMAIL_PATTERN.test(fields.email)) errors.push("email");
  return errors.length ? { errors } : { fields };
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildEmail(fields, recipients, submittedAt = new Date()) {
  const when = submittedAt.toLocaleString("en-US", {
    timeZone: "America/Indiana/Indianapolis",
    dateStyle: "full",
    timeStyle: "short",
  });
  const rows = [
    ["Name", fields.name],
    ["Phone", fields.phone],
    ["Email", fields.email],
    ["City / neighborhood", fields.city || "Not provided"],
    ["What they need", fields.topic],
  ];
  const message = fields.message || "No details provided.";
  const firstName = fields.name.split(" ")[0];
  const telHref = "tel:" + fields.phone.replace(/[^\d+]/g, "");

  const text = [
    "New service request from the Simple Man Plumbing website contact form.",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Details:",
    message,
    "",
    `Submitted ${when}.`,
    `Reply to this email to answer ${firstName} directly, or call ${fields.phone}.`,
  ].join("\n");

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#20262b;max-width:620px">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8a5a2b">Website contact form</p>
<h2 style="margin:0 0 16px;font-size:20px">New service request from ${escapeHtml(fields.name)}</h2>
<table cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%;margin-bottom:16px">
${rows
  .map(([label, value]) => {
    const shown =
      label === "Phone"
        ? `<a href="${escapeHtml(telHref)}">${escapeHtml(value)}</a>`
        : label === "Email"
          ? `<a href="mailto:${escapeHtml(value)}">${escapeHtml(value)}</a>`
          : escapeHtml(value);
    return `<tr><td style="border-bottom:1px solid #e5e0d5;color:#5b6168;width:170px;vertical-align:top">${label}</td><td style="border-bottom:1px solid #e5e0d5;vertical-align:top">${shown}</td></tr>`;
  })
  .join("\n")}
</table>
<p style="margin:0 0 6px;color:#5b6168">Details</p>
<div style="white-space:pre-wrap;border-left:3px solid #8a5a2b;padding:8px 12px;background:#faf8f3">${escapeHtml(message)}</div>
<p style="margin:16px 0 0;font-size:13px;color:#5b6168">Submitted ${escapeHtml(when)}. Reply to this email to answer ${escapeHtml(firstName)} directly.</p>
</div>`;

  return {
    from: FROM_ADDRESS,
    to: recipients,
    reply_to: fields.email,
    subject: `Website request from ${fields.name}: ${fields.topic}`,
    text,
    html,
  };
}

function parseBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return Object.fromEntries(new URLSearchParams(req.body));
    }
  }
  return {};
}

function wantsJson(req) {
  return /application\/json/i.test(req.headers.accept ?? "");
}

function respond(req, res, status, payload) {
  if (wantsJson(req)) {
    res.status(status).json(payload);
    return;
  }
  const ok = payload.ok;
  const heading = ok ? "Thanks — your request was sent." : "Sorry — we couldn't send that.";
  const body = ok
    ? "Simple Man Plumbing will reply to the email or phone number you provided."
    : 'Please call <a href="tel:7658608667">(765) 860-8667</a> or email <a href="mailto:service@simplemanplumbing.tech">service@simplemanplumbing.tech</a>.';
  res
    .status(status)
    .setHeader("Content-Type", "text/html; charset=utf-8")
    .send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Simple Man Plumbing</title></head><body style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:60px auto;padding:0 16px;line-height:1.5"><h1 style="font-size:24px">${heading}</h1><p>${body}</p><p><a href="/contact.html">Back to Simple Man Plumbing</a></p></body></html>`);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    respond(req, res, 405, { ok: false, error: "method_not_allowed" });
    return;
  }

  const origin = req.headers.origin;
  if (origin) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      originHost = "";
    }
    if (originHost !== req.headers.host) {
      respond(req, res, 403, { ok: false, error: "forbidden" });
      return;
    }
  }

  const result = validateSubmission(parseBody(req));
  if (result.spam) {
    respond(req, res, 200, { ok: true });
    return;
  }
  if (result.errors) {
    respond(req, res, 400, { ok: false, error: "invalid", fields: result.errors });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  const recipients = (process.env.CONTACT_TO ?? "")
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
  if (!apiKey || recipients.length === 0) {
    console.error("contact: RESEND_API_KEY or CONTACT_TO is not configured");
    respond(req, res, 500, { ok: false, error: "not_configured" });
    return;
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(buildEmail(result.fields, recipients)),
    });
    if (!response.ok) {
      console.error("contact: Resend rejected the send", response.status, await response.text());
      respond(req, res, 502, { ok: false, error: "send_failed" });
      return;
    }
    const sent = await response.json();
    console.log("contact: sent", sent.id);
    respond(req, res, 200, { ok: true });
  } catch (error) {
    console.error("contact: Resend request failed", error);
    respond(req, res, 502, { ok: false, error: "send_failed" });
  }
}
