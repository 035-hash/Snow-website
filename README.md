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
- **Receiving requests:** deploy the project to Vercel and configure these project environment variables:
  - `GMAIL_USER`: the Gmail account that sends the mail.
  - `GMAIL_APP_PASSWORD`: a Gmail app password for that account.
  - `MAIL_TO`: the webmail address that should receive form submissions.

  Redeploy after changing them. The quote form posts to `/api/send-mail`; the function requires `nodemailer`, which is declared in `package.json`.

## Hiding upstream API secrets on Vercel

`api/proxy.js` is a Vercel serverless function that keeps an upstream API key out of browser/source code. In Vercel project settings, add these environment variables:

- `UPSTREAM_API_URL`: the complete upstream endpoint URL.
- `UPSTREAM_API_KEY`: the secret, if the upstream requires one.
- Optional: `UPSTREAM_API_KEY_HEADER` (defaults to `Authorization`) and `UPSTREAM_API_KEY_PREFIX` (defaults to `Bearer `). Set the prefix to an empty string for keys sent with no prefix.

Redeploy after changing environment variables. The browser can call `/api/proxy?` with normal GET query parameters or POST JSON. For example:

```javascript
const response = await fetch("/api/proxy?city=Chicago");
const data = await response.json();
```

Do not put the upstream key in `NEXT_PUBLIC_*`, `VITE_*`, HTML, JavaScript, or repository files. Browser DevTools can still show `/api/proxy`, its request parameters, and its response. This server-side proxy hides secrets from browser/source code, but it cannot make an API impossible to inspect or undiscoverable. Do not use this pattern for GitHub Pages alone, because GitHub Pages cannot run server-side code or protect a secret.
