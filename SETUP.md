# FauxPost — go-live checklist (account-level steps you do)

The code is built & verified locally. These steps need your accounts (I can't do them for you).
Domain + AdSense are deliberately deferred — everything below works on the free Vercel subdomain.

## 1. Deploy (free, no domain)
1. Create a GitHub repo, push this `12-fake-post-studio/` folder.
2. Import it on **vercel.com** → deploy. Vercel serves the static site **and** builds the
   `/api` serverless functions automatically (installs `package.json` deps). Free tier.
3. You get `https://<name>.vercel.app`. That's live. (Custom domain later = one setting, nothing breaks.)
4. After you know the URL, tell me — I'll set the real URL in the OG tags, canonical, sitemap, and the
   export watermark (currently `fauxpost.vercel.app` placeholder).

## 2. Freemium (LemonSqueezy) — the direct-payment leg
LemonSqueezy is **merchant of record**: it handles global VAT/tax and lets you sell as an individual
(no company) from Turkey, paying out to Wise/bank.
1. Create a LemonSqueezy account + Store.
2. Create a **Product** = "FauxPost Pro" (one-time, e.g. $4.99), and **enable License keys** on it.
3. Copy the product's **checkout URL** → put it in `shared/pro.js` → `CONFIG.checkoutUrl`.
4. That's it — the site already validates keys against LemonSqueezy's public license API client-side and
   removes the watermark on success. (Test: buy in test mode, paste the key in "Remove watermark".)
   Note: LemonSqueezy's license `validate` endpoint must allow browser (CORS) calls — verify once live;
   if blocked, we add a tiny `/api/license` proxy function (still zero real cost).

## 3. API (RapidAPI) — the developer/passive leg
The `/api/tweet` function renders a tweet PNG server-side (satori, no headless browser, near-zero cost).
1. It's live at `https://<name>.vercel.app/api/tweet?name=Jane&handle=janedoe&text=hi&verified=1&theme=dark&likes=5678`.
2. On **rapidapi.com** → "Add New API" → point it at your Vercel base URL, document the `/tweet` params,
   set free + paid tiers. RapidAPI proxies traffic and handles billing.
3. `POST /api/imessage` (thread JSON) is the next endpoint to add (fast-follow).

## 4. Later (deferred, needs a domain)
- Buy a domain (e.g. fauxpost.vercel.app) → add to Vercel → I update URLs/watermark.
- Apply for **AdSense** (needs the domain; rejects vercel.app subdomains). Placeholders already in place.

## Params reference — GET /api/tweet
`name, handle, text, avatar` (image URL), `verified` (1/0), `badge` (blue|gold|gray),
`theme` (light|dim|dark), `time, date, replies, reposts, likes, views`, `scale` (default 2).
Returns `image/png`.
