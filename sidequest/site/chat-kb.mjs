// Turns our own built web pages into short text pieces for the website AI helper (Steve, 1 Jan 2027).
// /api/chat answers only from these pieces, so the helper can't say anything our pages don't.
// Used by sidequest/site/build.mjs (The Magpye Map) and tccn/site/build.mjs (TheCrossNetwork).
// Each piece is { u: page address, t: "Page title: heading", x: plain text }.
import fs from 'node:fs';
import path from 'node:path';

const MAX = 900; // characters per piece, so the best few fit in one short AI request
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', pound: '£', hellip: '…' };
export const plain = h => String(h)
  .replace(/<(script|style|svg|noscript|template|form|button|select|textarea)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<br\s*\/?>|<\/(p|li|div|h\d|tr|dd|dt)>/gi, '\n').replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
  .replace(/[ \t\f\v]+/g, ' ').replace(/ *\n[\s\n]*/g, '\n').trim();

const titleOf = html => plain((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s*[|–-]\s*(The Magpye Map|Magpye Map|The Cross Community Network.*|TCCN\b.*)$/i, '').trim();
const descOf = html => plain(((html.match(/<meta name="description" content="([^"]*)"/i) || [])[1] || ''));

// Splits a page's <main> at its h2/h3 headings; long sections are cut at sentence ends.
export function pageChunks(html, u) {
  const title = titleOf(html), main = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || '';
  if (!main) return [];
  const body = main.replace(/<nav\b[\s\S]*?<\/nav>/gi, ' ').replace(/<aside\b[\s\S]*?<\/aside>/gi, ' ');
  const parts = body.split(/(?=<h[23]\b)/i), out = [];
  for (const part of parts) {
    const head = plain((part.match(/^<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/i) || [])[1] || '');
    let text = plain(part.replace(/^<h[23]\b[^>]*>[\s\S]*?<\/h[23]>/i, '').replace(/<h1\b[\s\S]*?<\/h1>/gi, ' '));
    if (text.length < 40) continue;
    const t = head ? title + ': ' + head : title;
    while (text.length > MAX) {
      let cut = text.lastIndexOf('. ', MAX); if (cut < MAX / 2) cut = text.lastIndexOf(' ', MAX); if (cut < 1) cut = MAX;
      out.push({ u, t, x: text.slice(0, cut + 1).trim() }); text = text.slice(cut + 1).trim();
    }
    if (text.length >= 40) out.push({ u, t, x: text });
  }
  return out;
}

// One short piece per place page: its name and summary, so "tell me about Haigh Hall" finds the right page.
export const summaryChunk = (html, u) => { const t = titleOf(html), x = descOf(html); return t && x.length >= 30 ? [{ u, t, x }] : []; };

// read(file) gives a built page's HTML (e.g. "faq/index.html") or nothing; missing pages are skipped.
export function buildKb(read, base, pages, how = pageChunks) {
  const out = [];
  for (const rel of pages) {
    const clean = rel.replace(/^\/|\/$/g, ''), html = read(clean ? clean + '/index.html' : 'index.html');
    if (html) out.push(...how(html, base + (clean ? '/' + clean + '/' : '/')));
  }
  return out;
}
// reader for a folder of built pages
export const fromDir = dist => f => { const p = path.join(dist, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; };
