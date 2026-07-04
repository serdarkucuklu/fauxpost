/* Vercel serverless function: GET /api/tweet -> image/png
   Query params: name, handle, text, avatar(url), verified(0/1), badge(blue|gold|gray),
   theme(light|dim|dark), time, date, replies, reposts, likes, views.
   RapidAPI lists this endpoint; developers call it and get a PNG back. */
import { renderTweetPng } from './_render.mjs';

export default async function handler(req, res) {
  try {
    const q = req.query || {};
    const png = await renderTweetPng({
      name: q.name, handle: q.handle, text: q.text, avatar: q.avatar,
      verified: q.verified === '1' || q.verified === 'true',
      badge: q.badge, theme: q.theme, time: q.time, date: q.date,
      replies: q.replies, reposts: q.reposts, likes: q.likes, views: q.views,
    }, { scale: Number(q.scale) || 2 });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.end(png);
  } catch (e) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: String(e && e.message ? e.message : e) }));
  }
}
