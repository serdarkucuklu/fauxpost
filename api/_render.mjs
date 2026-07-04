/* FauxPost API — server-side image rendering (satori -> SVG -> resvg -> PNG).
   Runs in a Vercel Node serverless function. Near-zero cost on the free tier
   (no headless browser). Same visual language as the client-side generators. */
import satori from 'satori';
import { html } from 'satori-html';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dir = dirname(fileURLToPath(import.meta.url));

let FONTS = null;
function fonts() {
  if (FONTS) return FONTS;
  const load = (weight) => ({
    name: 'Inter',
    data: readFileSync(join(__dir, 'fonts', `Inter-${weight}.woff`)),
    weight, style: 'normal',
  });
  FONTS = [load(400), load(600), load(700)];
  return FONTS;
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function fmt(n) {
  const raw = String(n == null ? '' : n).trim();
  if (raw === '') return '0';
  const num = Number(raw.replace(/[,\s]/g, ''));
  if (!isFinite(num)) return esc(raw);
  if (num < 1000) return String(num);
  if (num < 1e6) { const k = num / 1000; return (k >= 100 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, '')) + 'K'; }
  const m = num / 1e6; return (m >= 100 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, '')) + 'M';
}

const THEMES = {
  light: { bg: '#f7f9f9', card: '#ffffff', text: '#0f1419', sec: '#536471', border: '#cfd9de' },
  dim:   { bg: '#192734', card: '#15202b', text: '#f7f9f9', sec: '#8b98a5', border: '#38444d' },
  dark:  { bg: '#000000', card: '#000000', text: '#e7e9ea', sec: '#71767b', border: '#2f3336' },
};
const BADGE = { blue: '#1d9bf0', gold: '#d18800', gray: '#829aab' };

// Verified badge as a data-URI SVG image (font-independent — a "✓" glyph is missing
// from the Inter subset and would render as tofu).
function badgeSvg(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22"><path fill="${color}" d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"/></svg>`;
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}

// Emoji -> twemoji SVG (satori has no emoji font; loaded on demand at render time).
function emojiCode(str) {
  const cps = [];
  for (const ch of str) cps.push(ch.codePointAt(0).toString(16));
  return (cps.length > 1 ? cps.filter((c) => c !== 'fe0f') : cps).join('-');
}
async function loadEmoji(segment) {
  try {
    const r = await fetch(`https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/${emojiCode(segment)}.svg`);
    if (!r.ok) return '';
    return 'data:image/svg+xml;base64,' + Buffer.from(await r.text()).toString('base64');
  } catch (e) { return ''; }
}

export function tweetMarkup(p) {
  const t = THEMES[p.theme] || THEMES.light;
  const badge = p.verified
    ? `<img src="${badgeSvg(BADGE[p.badge] || BADGE.blue)}" width="20" height="20" style="margin-left:4px;" />`
    : '';
  const initial = esc(((p.name || '?').trim()[0] || '?').toUpperCase());
  const avatar = p.avatar
    ? `<img src="${esc(p.avatar)}" width="48" height="48" style="border-radius:24px;" />`
    : `<div style="display:flex;width:48px;height:48px;border-radius:24px;background:#8899a6;align-items:center;justify-content:center;color:#fff;font-size:20px;font-weight:700;">${initial}</div>`;
  const meta = [p.time, p.date].filter(Boolean).map(esc).join('  ·  ');
  const stat = (val, label) =>
    `<div style="display:flex;margin-right:18px;"><span style="color:${t.text};font-weight:700;margin-right:4px;">${fmt(val)}</span><span>${label}</span></div>`;

  return `<div style="display:flex;flex-direction:column;padding:24px;background:${t.bg};font-family:Inter;">
    <div style="display:flex;flex-direction:column;background:${t.card};border:1px solid ${t.border};border-radius:16px;padding:20px;">
      <div style="display:flex;align-items:center;">
        ${avatar}
        <div style="display:flex;flex-direction:column;margin-left:12px;">
          <div style="display:flex;align-items:center;">
            <span style="font-weight:700;font-size:17px;color:${t.text};">${esc(p.name || 'Name')}</span>
            ${badge}
          </div>
          <span style="font-size:15px;color:${t.sec};margin-top:2px;">@${esc((p.handle || 'username').replace(/^@+/, ''))}</span>
        </div>
      </div>
      <div style="display:flex;font-size:23px;color:${t.text};margin-top:16px;line-height:1.4;">${esc(p.text || '')}</div>
      ${meta ? `<div style="display:flex;font-size:14px;color:${t.sec};margin-top:16px;">${meta}</div>` : ''}
      <div style="display:flex;margin-top:14px;border-top:1px solid ${t.border};padding-top:12px;font-size:14px;color:${t.sec};">
        ${stat(p.reposts, 'Reposts')}${stat(p.likes, 'Likes')}${stat(p.views, 'Views')}
      </div>
    </div>
  </div>`;
}

const IM_THEMES = {
  light: { phone: '#ffffff', nav: '#f6f6f6', text: '#000000', sec: '#8e8e93', border: '#d9d9de', inBg: '#e9e9eb', inText: '#000000' },
  dark:  { phone: '#000000', nav: '#101012', text: '#ffffff', sec: '#8d8d93', border: '#2a2a2e', inBg: '#26262a', inText: '#ffffff' },
};

export function imessageMarkup(p) {
  const t = IM_THEMES[p.theme] || IM_THEMES.light;
  const contact = p.contact || 'Contact';
  const initial = esc((contact.trim()[0] || '?').toUpperCase());
  const avatar = p.avatar
    ? `<img src="${esc(p.avatar)}" width="50" height="50" style="border-radius:25px;" />`
    : `<div style="display:flex;width:50px;height:50px;border-radius:25px;background:#c7c7cc;align-items:center;justify-content:center;color:#fff;font-size:20px;font-weight:600;">${initial}</div>`;

  const list = (Array.isArray(p.messages) ? p.messages : []).filter((m) => m && String(m.text || '').trim() !== '');
  const rows = list.map((m) => {
    const me = m.side === 'me';
    const bubbleStyle = me
      ? `background:#1c8cff;color:#ffffff;`
      : `background:${t.inBg};color:${t.inText};`;
    return `<div style="display:flex;justify-content:${me ? 'flex-end' : 'flex-start'};margin-bottom:4px;">`
      + `<div style="display:flex;max-width:74%;padding:8px 13px;border-radius:18px;font-size:16px;line-height:1.3;${bubbleStyle}">${esc(m.text)}</div>`
      + `</div>`;
  }).join('');

  const timeLabel = p.time
    ? `<div style="display:flex;justify-content:center;color:${t.sec};font-size:11px;margin-bottom:10px;">${esc(p.time)}</div>`
    : '';

  return `<div style="display:flex;flex-direction:column;width:380px;background:${t.phone};font-family:Inter;border:1px solid ${t.border};border-radius:22px;overflow:hidden;">
    <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 20px 6px;color:${t.text};font-size:15px;font-weight:700;">
      <div style="display:flex;">${esc(p.statusTime || '9:41')}</div>
      <div style="display:flex;align-items:center;"><div style="display:flex;width:24px;height:12px;border:1px solid ${t.text};border-radius:3px;"></div></div>
    </div>
    <div style="display:flex;flex-direction:column;align-items:center;padding:4px 0 12px;border-bottom:1px solid ${t.border};background:${t.nav};">
      ${avatar}
      <div style="display:flex;font-size:13px;color:${t.text};margin-top:4px;">${esc(contact)}</div>
    </div>
    <div style="display:flex;flex-direction:column;padding:14px 14px 8px;">
      ${timeLabel}${rows}
    </div>
    <div style="display:flex;align-items:center;padding:8px 12px 12px;">
      <div style="display:flex;width:30px;height:30px;border-radius:15px;background:${t.inBg};"></div>
      <div style="display:flex;flex:1;margin-left:8px;border:1px solid ${t.border};border-radius:16px;padding:7px 12px;color:${t.sec};font-size:15px;">iMessage</div>
    </div>
  </div>`;
}

async function toPng(markup, width, scale) {
  const svg = await satori(html(markup), {
    width,
    fonts: fonts(),
    loadAdditionalAsset: async (code, segment) => (code === 'emoji' ? await loadEmoji(segment) : code),
  });
  return new Resvg(svg, { fitTo: { mode: 'width', value: width * (scale || 2) } }).render().asPng();
}

export async function renderTweetPng(p, opts = {}) {
  return toPng(tweetMarkup(p), 648, opts.scale);
}

export async function renderImessagePng(p, opts = {}) {
  return toPng(imessageMarkup(p), 380, opts.scale);
}
