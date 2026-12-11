import assert from "node:assert/strict";
import test from "node:test";

import handler, { buildEmail, validateSubmission } from "../api/contact.js";

const validBody = {
  name: "Jane Carter",
  phone: "(765) 555-0102",
  email: "jane@example.com",
  city: "Carmel",
  topic: "A water heater",
  message: "Pilot light keeps going out.\nModel AO Smith GCV-50.",
  website: "",
};

function mockRes() {
  const res = { statusCode: 200, headers: {}, body: undefined, json: undefined };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.setHeader = (name, value) => {
    res.headers[name.toLowerCase()] = value;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  res.send = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
}

function mockReq({ method = "POST", body = validBody, headers = {} } = {}) {
  return {
    method,
    body,
    headers: { host: "simplemanplumbing.tech", origin: "https://simplemanplumbing.tech", accept: "application/json", ...headers },
  };
}

async function withEnv(env, fetchImpl, run) {
  const savedEnv = { RESEND_API_KEY: process.env.RESEND_API_KEY, CONTACT_TO: process.env.CONTACT_TO };
  const savedFetch = globalThis.fetch;
  const savedError = console.error;
  const savedLog = console.log;
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  globalThis.fetch = fetchImpl;
  console.error = () => {};
  console.log = () => {};
  try {
    await run();
  } finally {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    globalThis.fetch = savedFetch;
    console.error = savedError;
    console.log = savedLog;
  }
}

const configured = { RESEND_API_KEY: "re_test_key", CONTACT_TO: "owner@example.com, second@example.com" };

test("validation requires a name, a real phone number and a valid email", () => {
  assert.deepEqual(validateSubmission({ ...validBody, name: " " }).errors, ["name"]);
  assert.deepEqual(validateSubmission({ ...validBody, phone: "555-01" }).errors, ["phone"]);
  assert.deepEqual(validateSubmission({ ...validBody, email: "not-an-email" }).errors, ["email"]);
  assert.ok(validateSubmission(validBody).fields);
});

test("validation flags the honeypot and normalizes untrusted input", () => {
  assert.deepEqual(validateSubmission({ ...validBody, website: "http://spam.example" }), { spam: true });

  const { fields } = validateSubmission({
    ...validBody,
    name: "Jane\r\nBcc: attacker@example.com",
    topic: "<script>not a topic</script>",
    message: "x".repeat(6000),
  });
  assert.equal(fields.name, "Jane Bcc: attacker@example.com");
  assert.equal(fields.topic, "Something else");
  assert.equal(fields.message.length, 5000);
});

test("the email names the website form, carries every field and replies to the customer", () => {
  const { fields } = validateSubmission(validBody);
  const email = buildEmail(fields, ["owner@example.com"], new Date("2026-12-10T15:00:00Z"));

  assert.equal(email.from, "Simple Man Plumbing Website <forms@simplemanplumbing.tech>");
  assert.deepEqual(email.to, ["owner@example.com"]);
  assert.equal(email.reply_to, "jane@example.com");
  assert.equal(email.subject, "Website request from Jane Carter: A water heater");
  for (const value of ["Jane Carter", "(765) 555-0102", "jane@example.com", "Carmel", "A water heater", "AO Smith GCV-50"]) {
    assert.ok(email.text.includes(value), `text body must include ${value}`);
    assert.ok(email.html.includes(value), `html body must include ${value}`);
  }
  assert.match(email.html, /href="tel:7655550102"/);
});

test("customer-supplied text is escaped in the HTML email", () => {
  const { fields } = validateSubmission({ ...validBody, message: '<img src=x onerror="alert(1)">' });
  const { html } = buildEmail(fields, ["owner@example.com"]);
  assert.ok(!html.includes("<img"), "raw HTML from the form must not reach the email");
  assert.ok(html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"));
});

test("a valid submission is sent once through Resend to every configured recipient", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, json: async () => ({ id: "email_123" }) };
  };
  await withEnv(configured, fetchImpl, async () => {
    const res = mockRes();
    await handler(mockReq(), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { ok: true });
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.equal(calls[0].init.headers.Authorization, "Bearer re_test_key");
  const payload = JSON.parse(calls[0].init.body);
  assert.deepEqual(payload.to, ["owner@example.com", "second@example.com"]);
  assert.equal(payload.reply_to, "jane@example.com");
});

test("rejected requests never reach Resend", async () => {
  let sends = 0;
  const fetchImpl = async () => {
    sends += 1;
    return { ok: true, json: async () => ({ id: "x" }) };
  };
  await withEnv(configured, fetchImpl, async () => {
    const cases = [
      { req: mockReq({ method: "GET" }), status: 405 },
      { req: mockReq({ headers: { origin: "https://evil.example" } }), status: 403 },
      { req: mockReq({ body: { ...validBody, email: "" } }), status: 400 },
      { req: mockReq({ body: { ...validBody, website: "filled-by-bot" } }), status: 200 },
    ];
    for (const { req, status } of cases) {
      const res = mockRes();
      await handler(req, res);
      assert.equal(res.statusCode, status);
    }
  });
  assert.equal(sends, 0);
});

test("missing configuration and Resend failures report an error instead of success", async () => {
  await withEnv({ RESEND_API_KEY: undefined, CONTACT_TO: undefined }, async () => assert.fail("must not send"), async () => {
    const res = mockRes();
    await handler(mockReq(), res);
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.ok, false);
  });

  const failing = async () => ({
    ok: false,
    status: 422,
    text: async () => "domain not verified",
    json: async () => ({ statusCode: 422, message: "domain not verified" }),
  });
  await withEnv(configured, failing, async () => {
    const res = mockRes();
    await handler(mockReq(), res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.ok, false);
  });

  const throwing = async () => {
    throw new Error("network down");
  };
  await withEnv(configured, throwing, async () => {
    const res = mockRes();
    await handler(mockReq(), res);
    assert.equal(res.statusCode, 502);
  });
});

test("a no-JavaScript form post gets a readable HTML confirmation page", async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ id: "email_456" }) });
  await withEnv(configured, fetchImpl, async () => {
    const res = mockRes();
    const params = new URLSearchParams(validBody).toString();
    await handler(mockReq({ body: params, headers: { accept: "text/html" } }), res);
    assert.equal(res.statusCode, 200);
    assert.match(res.headers["content-type"], /text\/html/);
    assert.match(res.body, /your request was sent/);
  });
});
