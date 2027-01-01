// Writes queue.json (what to post, where and when) and schedule.md (the readable plan).
// Run after upload.mjs: node queue.js
const fs = require('fs'), path = require('path');
const { POSTS, TAGS } = require('./posts.js');
const media = require('./media.json');
const at = p => Date.UTC(+p.date.slice(0, 4), +p.date.slice(5, 7) - 1, +p.date.slice(8, 10), +p.time.slice(0, 2), +p.time.slice(3)) / 1000; // GMT = UTC in December
const queue = POSTS.map(p => {
  const imgs = p.kind === 'reel' ? [] : p.slides.map((_, i) => media[`${p.id}-${i + 1}`]);
  if (imgs.some(x => !x)) throw new Error('missing image for ' + p.id);
  return { id: p.id, when: at(p), day: p.day, time: p.time, kind: p.kind, set: p.set, title: p.slides[0].h,
    video: p.kind === 'reel' ? media[p.id + '-reel'] : null, cover: p.kind === 'reel' ? media[p.id + '-cover'] : null,
    images: imgs, fb: p.fb, ig: p.ig, fb_id: null, ig_id: null };
});
fs.writeFileSync(path.join(__dirname, 'queue.json'), JSON.stringify(queue, null, 1) + '\n');
let md = `# Posts: Sun 6 to Sat 12 December 2026\n\n4 a day on Facebook and Instagram: picture posts at 07:45 and 17:15, Reels at 12:15 and 19:45 (UK time).\n\n`;
md += '- Facebook is scheduled in Meta. Instagram cannot be scheduled through the API, so Claude publishes each one at its time.\n';
md += '- Every Facebook link ends in `?s=pNN`, so the site counts the visits each post sends (staff can see them at `/api/visits`).\n';
md += '- Hashtag test: three sets rotate evenly across Reels and picture posts:\n' + Object.entries(TAGS).map(([k, v]) => `  - **${k}:** ${v}`).join('\n') + '\n\n';
md += '| Day | Time | Type | Post | Tags |\n|---|---|---|---|---|\n' + queue.map(q => `| ${q.day} | ${q.time} | ${q.kind === 'reel' ? '🎬 Reel' : '🖼️ ' + (q.images.length > 1 ? q.images.length + ' slides' : 'picture')} | ${q.title} | ${q.set} |`).join('\n') + '\n';
for (const q of queue) md += `\n---\n\n## ${q.id} · ${q.day} ${q.time} · ${q.title}\n\n**Facebook**\n\n${q.fb.split('\n').map(l => '> ' + l).join('\n')}\n\n**Instagram**\n\n${q.ig.split('\n').map(l => '> ' + l).join('\n')}\n`;
fs.writeFileSync(path.join(__dirname, 'schedule.md'), md);
process.stdout.write(queue.length + ' posts queued\n');
