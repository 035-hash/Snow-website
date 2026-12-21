# Northline Snow Plowing website

A three-step website for a snow plowing business: learn about the business, get an instant price, then send a request to the owner.

## Folder structure

```
website/
├── index.html      Page 1: About (hero, live conditions, services, pricing info)
├── services.html   Page 2: Quote form with live price
├── contact.html    Page 3: Thank you + email / WhatsApp / call buttons
├── about.html      Forwards to index.html (the About content is Page 1)
├── css/
│   └── style.css   All colors, fonts, spacing and layout for every page
├── images/
│   └── favicon.svg The browser-tab icon (the only image the design uses)
└── README.md
```

## How the pages connect

`index.html` → button "Get my price" → `services.html` → button "Send request to the owner" → `contact.html`

The quote form hands the request to the thank-you page using the browser's session storage. If someone opens `contact.html` directly with no request, they are sent back to `services.html`.

## How to run it

1. Extract the ZIP.
2. Double-click `index.html` to open it in your browser. No installation or server is needed.
3. Optional: to test through a local server, run `python3 -m http.server` inside this folder and open http://localhost:8000.

The fonts load from Google Fonts, so they need an internet connection. Offline, the site falls back to system fonts.

## How to edit

- **Your contact details:** open `contact.html`, find `const OWNER=` near the bottom, and replace the phone, email and WhatsApp number (WhatsApp number with country code, digits only).
- **Your prices:** open `services.html`, find `// ---- Pricing: edit rates here ----`. `RATE` is dollars per 1,000 sq ft, `MIN` is the minimum charge per service, and `SALT`, `HAUL`, `DISC` and `ROOF_PER_1000` are the extras and discount.
- **Business name:** it appears in the `<title>` and the header of each HTML file. Search for "Northline Snow Plowing" and replace it.
- **Colors:** open `css/style.css` and change the values at the top (`--accent` is the plow yellow, `--deep` is the dark blue).
- **Text:** edit the wording directly inside each HTML file. Comments mark each section.

## Features that need setup on your own host

- **Live conditions (page 1):** uses the free Open-Meteo geocoding and forecast APIs, with no API key. Enter a US town and it shows the current temperature, feels-like temperature, humidity, wind, 48-hour snowfall forecast, precipitation chance, and likely plowing demand.
- **Receiving requests:** the site cannot send email by itself. The customer taps the email, WhatsApp or call button on the thank-you page and the full request is filled in for them. To receive requests automatically, connect a form service (for example Formspree) or your own backend in the send handler at the bottom of `services.html`.

## Deploying the quote form (Vercel)

1. Keep the folder layout exactly as above, plus `api/quote.js` and `package.json` (`{"type":"module"}`, needed for the `export default` syntax).
2. In Vercel > Settings > Environment Variables add `QUOTE_FORWARD_URL` (e.g. your Formspree endpoint) and/or `RESEND_API_KEY` + `OWNER_EMAIL` (+ `RESEND_FROM`). Redeploy.
3. Edit `const OWNER=` in `contact.html` with your real phone, email and WhatsApp number.
`services.html` posts to `/api/quote`; opening files by double-click (file://) cannot reach the API, so the thank-you page shows the manual buttons instead.

## Spam and abuse protection

`api/quote.js` checks the request origin, limits each IP to 5 requests per 10 minutes (best effort, per server instance), uses a hidden honeypot field, and verifies a Cloudflare Turnstile token.

1. Create a free Turnstile widget at dash.cloudflare.com > Turnstile and add your domain.
2. Put the **site key** in `services.html` (`data-sitekey="YOUR_TURNSTILE_SITE_KEY"`). It is public.
3. Put the **secret key** in Vercel as `TURNSTILE_SECRET_KEY`, then redeploy. Without it the endpoint refuses all requests.
4. If you use a second domain (for example www), list it in `ALLOWED_ORIGINS`.
