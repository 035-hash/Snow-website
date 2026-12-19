// Vercel serverless function: receives a quote request from services.html.

const nodemailer = require("nodemailer");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const data = req.body || {};
  const clean = (v) => (v == null ? "" : String(v).trim().replace(/[\r\n]+/g, " "));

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
  const fullMessage = typeof data.full_message === "string" ? data.full_message : "";

  if (!name || !phone || !email || !address) {
    return res.status(400).json({ ok: false, error: "Missing required fields" });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: "Invalid email" });
  }

  const GMAIL_USER = process.env.GMAIL_USER;
  const GMAIL_PASS = process.env.GMAIL_APP_PASSWORD;
  const TO_ADDRESS = process.env.MAIL_TO;

  if (!GMAIL_USER || !GMAIL_PASS || !TO_ADDRESS) {
    return res.status(500).json({ ok: false, error: "Mail configuration missing" });
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: GMAIL_USER, pass: GMAIL_PASS },
  });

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
      subject: "New snow plowing request from " + name,
      text: body,
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Mail send failed:", err);
    return res.status(500).json({ ok: false, error: "Mail send failed" });
  }
};
