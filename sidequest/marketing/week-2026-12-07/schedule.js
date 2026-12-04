// Writes schedule.md (every caption, per platform) and calendar.ics (one event per posting slot).
// Run: node sidequest/marketing/week-2026-12-07/schedule.js
const fs = require('fs'), path = require('path');
const { POSTS } = require('./posts.js');
const DATES = { 'Mon 7 Dec': '20261207', 'Tue 8 Dec': '20261208', 'Wed 9 Dec': '20261209', 'Thu 10 Dec': '20261210', 'Fri 11 Dec': '20261211', 'Sat 12 Dec': '20261212', 'Sun 13 Dec': '20261213' };
const title = p => p.slides[0].h || p.slides[0].kick;
const files = p => p.slides.map((_, i) => `png/${p.id}-sq-${i + 1}.png`);
let md = `# Posts: week of Monday 7 December 2026\n\nThree posts a day on Facebook and Instagram, and two a day on TikTok. Times are UK time.\n\n`;
md += '- Images are in `png/`: `-sq-` files are square, for Facebook and Instagram; `-vt-` files are upright, for TikTok photo posts and Stories.\n';
md += '- Videos are in `video/`: one upright MP4 for each TikTok post, also usable as an Instagram Reel. They are silent; add a trending sound in the app.\n';
md += '- Every fact comes from the place text already in the app.\n';
md += '- Build again with `node build.js`, then `node schedule.js`.\n\n';
md += '| Day | Time | Post | Facebook | Instagram | TikTok |\n|---|---|---|---|---|---|\n';
for (const p of POSTS) md += `| ${p.day} | ${p.time} | ${title(p)} | ✓ | ✓ | ${p.tt ? '✓ video' : ''} |\n`;
for (const p of POSTS) {
  md += `\n---\n\n## ${p.day}, ${p.time}: ${title(p)} (\`${p.id}\`)\n\n`;
  md += `**Images (${p.slides.length}):** ${p.slides.length > 1 ? 'carousel, ' : ''}${files(p).map(f => '`' + f + '`').join(', ')}\n\n`;
  md += `**Facebook**\n\n${p.fb.split('\n').map(l => '> ' + l).join('\n')}\n\n`;
  md += `**Instagram**\n\n${p.ig.split('\n').map(l => '> ' + l).join('\n')}\n`;
  if (p.tt) md += `\n**TikTok** (\`video/${p.id}.mp4\`, or the \`-vt-\` images as a photo post)\n\n> ${p.ttc}\n`;
}
fs.writeFileSync(path.join(__dirname, 'schedule.md'), md);
const icsEsc = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const fold = l => { // keep each line under 75 bytes without splitting a character
  const out = []; let cur = '';
  for (const ch of l) { if (Buffer.byteLength(cur + ch) > 72) { out.push(cur); cur = ''; } cur += ch; }
  return out.concat(cur).join('\r\n ');
};
let ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wigan Side Quest//Posting plan//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Wigan Side Quest posts',
  'BEGIN:VTIMEZONE', 'TZID:Europe/London', 'BEGIN:STANDARD', 'DTSTART:19701025T020000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0000', 'TZNAME:GMT', 'END:STANDARD',
  'BEGIN:DAYLIGHT', 'DTSTART:19700329T010000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'TZOFFSETFROM:+0000', 'TZOFFSETTO:+0100', 'TZNAME:BST', 'END:DAYLIGHT', 'END:VTIMEZONE'];
for (const p of POSTS) {
  const d = DATES[p.day], t = p.time.replace(':', '') + '00';
  const m = +p.time.slice(0, 2) * 60 + +p.time.slice(3) + 15, end = String(Math.floor(m / 60)).padStart(2, '0') + String(m % 60).padStart(2, '0') + '00';
  const where = 'Facebook + Instagram' + (p.tt ? ' + TikTok' : '');
  const desc = `${where}\n\n${title(p)}\n\nFacebook caption:\n${p.fb}\n\nFiles: sidequest/marketing/week-2026-12-07 (post ${p.id})`;
  ics.push('BEGIN:VEVENT', `UID:wsq-${p.id}-${d}@wigansidequest`, 'DTSTAMP:20261204T150000Z', `DTSTART;TZID=Europe/London:${d}T${t}`, `DTEND;TZID=Europe/London:${d}T${end}`,
    fold(`SUMMARY:📣 ${icsEsc(title(p))} (${where})`), fold(`DESCRIPTION:${icsEsc(desc)}`), 'END:VEVENT');
}
ics.push('END:VCALENDAR');
fs.writeFileSync(path.join(__dirname, 'calendar.ics'), ics.join('\r\n') + '\r\n');
process.stdout.write('written\n');
