// api/send-mail.js
// Vercel serverless function: receives the quote request from services.html
// and emails it using Gmail SMTP (via an app password, not your real Gmail
// password). Runs automatically at /api/send-mail once deployed on Vercel.

const nodemailer = require("nodemailer");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Method not allowed" });
    return;
  }

  const data = req.body || {};

  const clean = (v) => (v ? String(v).trim().replace(/[\r\n]+/g, " ") : "");

  const name = clean(data.name);
  const phone = clean(data.phone);
  const email = clean(data.email);
  const address = clean(data.address);
  const service = clean(data.service);
  const area = clean(data.area_sqft);
  const depth = clean(data.snow_depth);
  const timing = clean(data.timing);
  const extras = clean(data.extras);
  const price = clean(data.estimated_price);
  const bestTime = clean(data.best_time_to_reach);
  const fullMessage = data.full_message || "";

  if (!name || !phone || !email) {
    res.status(400).json({ ok: false, error: "Missing required fields" });
    return;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    res.status(400).json({ ok: false, error: "Invalid email" });
    return;
  }

  // Credentials come from Vercel environment variables, never hardcoded here.
  const GMAIL_USER = process.env.GMAIL_USER;   // e.g. you@gmail.com
  const GMAIL_PASS = process.env.GMAIL_APP_PASSWORD; // 16-character Gmail app password
  const TO_ADDRESS = process.env.MAIL_TO || GMAIL_USER; // where requests should land

  if (!GMAIL_USER || !GMAIL_PASS) {
    res.status(500).json({ ok: false, error: "Mail credentials not configured" });
    return;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: GMAIL_USER,
      pass: GMAIL_PASS,
    },
  });

  const subject = "New snow plowing request from " + name;

  const body =
    "New quote request from the website\n" +
    "------------------------------------\n" +
    "Name: " + name + "\n" +
    "Phone: " + phone + "\n" +
    "Email: " + email + "\n" +
    "Address: " + address + "\n" +
    "Service: " + service + " (" + area + " sq ft)\n" +
    "Snow depth: " + depth + "\n" +
    "Timing: " + timing + "\n" +
    "Extras: " + extras + "\n" +
    "Estimated price: " + price + "\n" +
    "Best time to reach them: " + bestTime + "\n" +
    "------------------------------------\n" +
    fullMessage;

  try {
    await transporter.sendMail({
      from: `"Website Form" <${GMAIL_USER}>`,
      to: TO_ADDRESS,
      replyTo: email,
      subject,
      text: body,
    });
    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: "Mail send failed" });
  }
};
