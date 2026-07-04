# FauxPost Studio (`12-fake-post-studio`)

Free, **100% client-side** hub of fake social-post / chat generators (fake tweet, fake iMessage,
…more). Renders styled DOM and exports a crisp PNG **entirely in the browser** via html2canvas —
no backend, no API, no build. Deploys as a static site (Vercel, zero config) so it costs $0 at any scale.

## Why it exists
First step of the passive-income plan: a naturally-viral tool teens use for memes/skits. Sharing the
output spreads the tool → organic traffic with no ad budget. Three revenue legs (built-in, non-blocking):
1. **Freemium** — watermark removal / premium templates via a Gumroad/LemonSqueezy link (zero infra).
2. **AdSense** — placeholder slots, activated after traffic/approval.
3. **RapidAPI** — the same render logic later exposed as a paid API (separate project).

## Structure
```
index.html            hub (generator cards, SEO, disclaimer)
style.css / theme.css tool chrome (NVDS-based, dark-only)
vendor/nvds/          synced from ../noble-vision-ds (node ../noble-vision-ds/sync.mjs 12-fake-post-studio)
shared/export.js      html2canvas -> PNG + universal preview modal + in-app webview fallback (ported from ParaGraf)
shared/ui.js          avatar upload (FileReader), count formatting, preview fit
fake-tweet/           X post generator (scoped .tw-*, 3 themes)
fake-imessage/        iPhone chat generator (scoped .im-*, light/dark)
```

## Key design rules
- **Zero cost forever:** everything runs in the browser. Avatars use FileReader (never uploaded).
- **Isolation:** each generator's CSS is scoped (`.tw-*`, `.im-*`) to pixel-mimic the real platform;
  NVDS tokens style only the tool's own chrome, never the fake post.
- **Capture-safe:** inside the export node, avoid `gap`/`backdrop-filter`; avatars via `background-image`
  (object-fit is unreliable in html2canvas 1.4.1). The capture node stays untransformed; only the
  wrapper is scaled to fit — so the exported PNG is full resolution.
- **In-app webviews (Instagram/TikTok):** `<a download>` & Web Share are restricted, so the preview
  modal always shows the image with a "long-press to save" hint (the ParaGraf lesson).

## Ethics
Clear "for memes/parody/mockups only" disclaimer + a `fauxpost.vercel.app` watermark baked into every export.

## Deploy
Own GitHub repo → Vercel (static, directory routing). Update `og.png`, real AdSense client/slot ids,
and the Gumroad/LemonSqueezy link before monetizing.

## Local verify
`python -m http.server` in this folder, open `/fake-tweet/` and `/fake-imessage/`.
Automated: `.pwtest` + node 22 + Playwright (MCP is broken on this machine).
