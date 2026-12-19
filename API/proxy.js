export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const upstreamUrl = process.env.UPSTREAM_API_URL;
  if (!upstreamUrl) {
    return res.status(500).json({ error: "Server configuration missing" });
  }

  let url;
  try {
    url = new URL(upstreamUrl);
  } catch {
    return res.status(500).json({ error: "Server configuration invalid" });
  }

  for (const [name, value] of Object.entries(req.query || {})) {
    if (Array.isArray(value)) {
      value.forEach((item) => url.searchParams.append(name, item));
    } else if (value !== undefined) {
      url.searchParams.set(name, value);
    }
  }

  const headers = { Accept: "application/json" };
  const apiKey = process.env.UPSTREAM_API_KEY;
  if (apiKey) {
    const headerName = process.env.UPSTREAM_API_KEY_HEADER || "Authorization";
    const prefix = process.env.UPSTREAM_API_KEY_PREFIX ?? "Bearer ";
    headers[headerName] = `${prefix}${apiKey}`;
  }

  let body;
  if (req.method === "POST") {
    headers["Content-Type"] = "application/json";
    body = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  }

  try {
    const upstream = await fetch(url, { method: req.method, headers, body });
    const responseBody = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "application/json");
    return res.send(responseBody);
  } catch {
    return res.status(502).json({ error: "Upstream API unavailable" });
  }
}
