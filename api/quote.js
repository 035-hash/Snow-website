// Vercel serverless function: POST /api/quote
// Protections: origin check, rate limit, honeypot, Cloudflare Turnstile, input validation.
// Environment variables (Vercel > Settings > Environment Variables, then redeploy):
//   TURNSTILE_SECRET_KEY  (required) Cloudflare Turnstile secret key
//   QUOTE_FORWARD_URL     (optional) Formspree/Make/Zapier/webhook URL that accepts JSON
//   RESEND_API_KEY + OWNER_EMAIL (optional) email the owner via Resend; RESEND_FROM = verified sender
//   ALLOWED_ORIGINS       (optional) extra allowed origins, comma separated (e.g. https://www.yourdomain.com)
// At least one delivery method (QUOTE_FORWARD_URL or Resend) is required.

const clean = (v, n = 200) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, n);

// ---- Rate limit: 5 requests per IP per 10 minutes ----
// In-memory, so it is per serverless instance (best effort). For strict limits use Vercel Firewall rate limiting or Upstash.
const WINDOW_MS = 10 * 60 * 1000, MAX_HITS = 5;
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < WINDOW_MS)) hits.delete(k);
  return list.length > MAX_HITS;
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return false; // browsers always send Origin on cross-origin and same-origin POST fetches
  let host;
  try { host = new URL(origin).host; } catch { return false; }
  if (host === req.headers.host) return true;
  return (process.env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean).includes(origin);
}

async function turnstileOk(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !token) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: String(token).slice(0, 2048), remoteip: ip })
    });
    return !!(await r.json()).success;
  } catch { return false; }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!originAllowed(req)) return res.status(403).json({ error: "Forbidden" });

  const ip = String(req.headers["x-real-ip"] || (req.headers["x-forwarded-for"] || "").split(",")[0] || "unknown").trim();
  if (limited(ip)) {
    res.setHeader("Retry-After", "600");
    return res.status(429).json({ error: "Too many requests. Please try again later." });
  }

  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  if (b.website) return res.status(200).json({ ok: true }); // honeypot: bots fill this hidden field

  const d = {
    name: clean(b.name, 100), phone: clean(b.phone, 40), email: clean(b.email, 120),
    address: clean(b.address, 200), bestTime: clean(b.bestTime, 200), estimate: clean(b.estimate, 20),
    message: String(b.message || "").trim().slice(0, 2000)
  };
  if (!d.name || !d.phone || !d.address || !d.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) {
    return res.status(400).json({ error: "Missing or invalid fields" });
  }

  if (!process.env.TURNSTILE_SECRET_KEY) return res.status(500).json({ error: "Server configuration missing" });
  if (!(await turnstileOk(b.turnstileToken, ip))) return res.status(400).json({ error: "Verification failed" });

  const jobs = [];
  if (process.env.QUOTE_FORWARD_URL) {
    jobs.push(fetch(process.env.QUOTE_FORWARD_URL, {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(d)
    }));
  }
  if (process.env.RESEND_API_KEY && process.env.OWNER_EMAIL) {
    jobs.push(fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.RESEND_API_KEY },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || "Northline Quotes <onboarding@resend.dev>",
        to: [process.env.OWNER_EMAIL], reply_to: d.email,
        subject: "New snow plowing request: " + d.name, text: d.message
      })
    }));
  }
  if (!jobs.length) return res.status(500).json({ error: "Server configuration missing" });

  const results = await Promise.allSettled(jobs);
  const ok = results.some(r => r.status === "fulfilled" && r.value.ok);
  return ok ? res.status(200).json({ ok: true }) : res.status(502).json({ error: "Delivery failed" });
}
