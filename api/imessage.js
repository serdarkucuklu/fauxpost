/* Vercel serverless function: /api/imessage -> image/png
   POST JSON body: { contact, avatar(url), theme(light|dark), statusTime, time,
                     messages: [ { side: "me"|"them", text }, ... ], scale }
   GET fallback: ?contact=&theme=&messages=<url-encoded JSON array>. */
import { renderImessagePng } from './_render.mjs';

function readParams(req) {
  if (req.method === 'POST' && req.body && typeof req.body === 'object') return req.body;
  const q = req.query || {};
  let messages = [];
  try { messages = q.messages ? JSON.parse(q.messages) : []; } catch (e) { messages = []; }
  return { contact: q.contact, avatar: q.avatar, theme: q.theme, statusTime: q.statusTime, time: q.time, messages, scale: q.scale };
}

export default async function handler(req, res) {
  try {
    const p = readParams(req);
    const png = await renderImessagePng({
      contact: p.contact, avatar: p.avatar, theme: p.theme,
      statusTime: p.statusTime, time: p.time,
      messages: Array.isArray(p.messages) ? p.messages : [],
    }, { scale: Number(p.scale) || 2 });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.end(png);
  } catch (e) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: String(e && e.message ? e.message : e) }));
  }
}
