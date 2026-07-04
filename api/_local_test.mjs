/* Local verification of the API render pipeline (no deploy needed). */
import { renderTweetPng, renderImessagePng } from './_render.mjs';
import { writeFileSync } from 'node:fs';

const sanity = (png) => {
  const okSig = png.slice(0, 8).toString('hex') === '89504e470d0a1a0a';
  return { bytes: png.length, pngSignature: okSig, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
};

const tweet = await renderTweetPng({
  name: 'Jane Doe', handle: 'janedoe', verified: true, badge: 'blue',
  text: 'shipped the FauxPost API today — POST a tweet, get a PNG back 🚀',
  theme: 'dark', time: '3:42 PM', date: 'Jul 4, 2026',
  reposts: 892, likes: 5678, views: 120000,
}, { scale: 2 });
writeFileSync('api_tweet_test.png', tweet);
console.log('TWEET=' + JSON.stringify(sanity(tweet)));

const im = await renderImessagePng({
  contact: 'Alex', theme: 'dark', statusTime: '9:41', time: 'Today 9:41 AM',
  messages: [
    { side: 'them', text: 'wait you made this with the API??' },
    { side: 'me', text: 'yep 😎 POST a thread, get a PNG' },
    { side: 'me', text: 'renders server-side with satori 🔥' },
    { side: 'them', text: 'okay that is genuinely cool' },
  ],
}, { scale: 2 });
writeFileSync('api_imessage_test.png', im);
console.log('IMESSAGE=' + JSON.stringify(sanity(im)));
