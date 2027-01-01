// Writes SCHEDULE.md: every social post still to go out, in UK time. For each post: what it is, which accounts it goes to,
// the YouTube title, the start of the caption and the link. Then the same posts listed platform by platform.
// Steve asked for this list on 24 Dec 2026, then for more detail ("what's being posted where, at what times").
// Run (from sidequest/marketing): NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node schedule.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { CLOUDFLARE_ACCOUNT_ID: ACCOUNT, CLOUDFLARE_API_TOKEN: TOKEN } = process.env;
if (!ACCOUNT || !TOKEN) { console.error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.'); process.exit(1); }
const api = async (p, body) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database${p}`, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  const j = await r.json(); if (!j.success) throw new Error(JSON.stringify(j.errors).slice(0, 300)); return j.result;
};
const db = (await api('')).find(d => d.name === 'magpye-map');
const rows = (await api('/' + db.uuid + '/query', { sql: "SELECT path, data FROM docs WHERE coll='spost' AND del=0" }))[0].results;

// Each platform, in the order Steve thinks of them, with the exact account the site posts to.
const PLATFORMS = [
  ['fb', 'Facebook: The Cross Network page'],
  ['fbm', 'Facebook: The Magpye Map page'],
  ['ig', 'Instagram: The Cross Network'],
  ['tt', 'TikTok: the.cross.network (goes to drafts; you tap Post)'],
  ['ytc', 'YouTube: The CIC Insider'],
  ['yto', 'YouTube: OMG Exploring'],
  ['li', 'LinkedIn: your profile'],
];
const NAME = Object.fromEntries(PLATFORMS);
const clean = t => String(t || '').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
const cut = (t, n) => { t = clean(t); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; };
const KIND = { reel: 'Video', image: 'Picture post', photo: 'Picture post', text: 'Text post' };

const now = Date.now(), list = [];
for (const r of rows) {
  const s = JSON.parse(r.data), when = +s.when || Date.parse(s.when);
  if (!(when > now)) continue;
  const tccn = s.brand === 'tccn' || r.path.startsWith('spost/tccn-') || r.path.startsWith('spost/LinkedIn-');
  const where = Object.entries(s.on || {}).filter(([, v]) => v).map(([k]) => k === 'yt' ? (tccn ? 'ytc' : 'yto') : k).filter(k => NAME[k]);
  const caption = (where.length === 1 && where[0] === 'li' && s.li) || s.fb || s.ig || s.li || (s.yt && s.yt.desc) || '';
  const link = s.site || (String(caption).match(/https?:\/\/[^\s)]+/) || [])[0] || '';
  list.push({ when, ok: !!s.ok, where, title: clean(s.title || s.headline || r.path).replace(/^TCCN: /, ''),
    kind: (KIND[s.kind] || 'Post') + (s.images && s.images.length > 1 ? ` (${s.images.length} pictures)` : ''),
    brand: tccn ? 'The Cross Network' : 'The Magpye Map', batch: s.week || '', ytTitle: s.yt && s.yt.title, caption: cut(caption, 220), link });
}
list.sort((a, b) => a.when - b.when);
const day = t => new Date(t).toLocaleDateString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long' });
const time = t => new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' });
const waiting = list.filter(x => !x.ok);

let md = `# What goes live, where and when\n\nUK times. Updated ${new Date(now).toLocaleString('en-GB', { timeZone: 'Europe/London', dateStyle: 'full', timeStyle: 'short' })}.\n\n` +
  `**${list.length} posts to come.** ✅ = approved, will go out by itself. ⏳ = waiting for you to press Approve in the admin panel (Social posts box); it won't go out until you do.\n` +
  `Each post goes to all its platforms at the same time.\n`;
if (waiting.length) md += `\n**Waiting for your Approve (${waiting.length}):** ${waiting.map(x => `${day(x.when).replace(/^\w+ /, '')} ${time(x.when)} ${x.title}`).join('; ')}.\n`;

md += `\n---\n\n# Day by day\n`;
let last = '';
for (const x of list) {
  const d = day(x.when);
  if (d !== last) { md += `\n## ${d}\n`; last = d; }
  md += `\n### ${time(x.when)} ${x.ok ? '✅' : '⏳'} ${x.title}\n`;
  md += `- **What:** ${x.kind} from ${x.brand}${x.batch ? ` (batch ${x.batch})` : ''}\n`;
  md += `- **Where:** ${x.where.length ? x.where.map(k => NAME[k]).join('; ') : 'no platform ticked'}\n`;
  if (x.ytTitle && x.where.some(k => k === 'ytc' || k === 'yto')) md += `- **YouTube title:** ${clean(x.ytTitle)}\n`;
  if (x.caption) md += `- **Caption starts:** “${x.caption}”\n`;
  if (x.link) md += `- **Link:** ${x.link}\n`;
}

md += `\n---\n\n# Platform by platform\n`;
for (const [k, name] of PLATFORMS) {
  const mine = list.filter(x => x.where.includes(k));
  md += `\n## ${name} (${mine.length})\n\n`;
  md += mine.length ? mine.map(x => `- ${day(x.when).replace(/^(\w+) (\d+) (\w+)$/, '$1 $2 $3')} ${time(x.when)} ${x.ok ? '✅' : '⏳'} ${x.title}`).join('\n') + '\n' : 'Nothing booked.\n';
}
fs.writeFileSync(path.join(HERE, 'SCHEDULE.md'), md);
console.log(`SCHEDULE.md: ${list.length} posts, ${waiting.length} waiting for approval.`);
