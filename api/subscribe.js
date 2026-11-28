// Vercel serverless function: POST /api/subscribe
// Receives { name, email, topic } and adds the person to an email list.
// Works with Brevo (if BREVO_API_KEY is set) or MailerLite (if MAILERLITE_API_KEY is set).
// The provider's automation ("contact added to list" / "subscriber joins a group") sends the welcome email.
//
// topic: "linkedin" (roadmap opt-in), "strengthmap" (assessment finishers), "app" (legacy)
// Cross-origin calls are allowed only from the origins in ALLOWED_ORIGINS (env, comma-separated)
// plus the defaults below, so StrengthMap on GitHub Pages can post leads here.

const DEFAULT_ORIGINS = ["https://sakhi-pk.github.io"];

module.exports = async function handler(req, res) {
  applyCors(req, res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? safeParse(req.body) : (req.body || {});
  const name = String(body.name || "").trim().slice(0, 60);
  const email = String(body.email || "").trim().toLowerCase().slice(0, 200);
  const topic = ["linkedin", "strengthmap", "app"].includes(body.topic) ? body.topic : "linkedin";

  // StrengthMap sends name only when the user typed one, so name is optional for that topic.
  const nameRequired = topic !== "strengthmap";
  if ((nameRequired && !name) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: "Invalid name or email" });
  }

  try {
    if (process.env.BREVO_API_KEY) {
      const listId = pick(topic, {
        linkedin: process.env.BREVO_LIST_LINKEDIN,
        strengthmap: process.env.BREVO_LIST_STRENGTHMAP || process.env.BREVO_LIST_LINKEDIN,
        app: process.env.BREVO_LIST_APP
      });
      if (!listId) return res.status(500).json({ ok: false, error: "Server not configured" });
      const r = await fetch("https://api.brevo.com/v3/contacts", {
        method: "POST",
        headers: {
          "api-key": process.env.BREVO_API_KEY,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          email: email,
          attributes: name ? { FIRSTNAME: name } : {},
          listIds: [Number(listId)],
          updateEnabled: true
        })
      });
      if (!r.ok) return res.status(502).json({ ok: false, error: "Subscription failed" });
      return res.status(200).json({ ok: true });
    }

    if (process.env.MAILERLITE_API_KEY) {
      const groupId = pick(topic, {
        linkedin: process.env.MAILERLITE_GROUP_LINKEDIN,
        strengthmap: process.env.MAILERLITE_GROUP_STRENGTHMAP || process.env.MAILERLITE_GROUP_LINKEDIN,
        app: process.env.MAILERLITE_GROUP_APP
      });
      if (!groupId) return res.status(500).json({ ok: false, error: "Server not configured" });
      const r = await fetch("https://connect.mailerlite.com/api/subscribers", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + process.env.MAILERLITE_API_KEY,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({ email: email, fields: name ? { name: name } : {}, groups: [groupId] })
      });
      if (!r.ok) return res.status(502).json({ ok: false, error: "Subscription failed" });
      return res.status(200).json({ ok: true });
    }

    return res.status(500).json({ ok: false, error: "Server not configured" });
  } catch (e) {
    return res.status(502).json({ ok: false, error: "Subscription failed" });
  }
};

function pick(topic, map) { return map[topic]; }

function applyCors(req, res) {
  const allowed = DEFAULT_ORIGINS.concat(
    String(process.env.ALLOWED_ORIGINS || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean)
  );
  const origin = req.headers && req.headers.origin;
  if (origin && allowed.indexOf(origin) !== -1) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
}

function safeParse(s) {
  try { return JSON.parse(s); } catch (e) { return {}; }
}
