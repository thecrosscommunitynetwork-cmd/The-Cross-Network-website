// Reads a public calendar feed (.ics) and lists the events between two dates, in UK time.
// Handles what council and library calendars use: one-off events, weekly and monthly repeats
// ("every Tuesday", "first Monday of the month"), daily and yearly repeats, cancelled dates (EXDATE)
// and single dates that were changed or cancelled (RECURRENCE-ID).
// Runs in the visitor's browser (loaded only when needed) and in Node for tests.

const TZ = 'Europe/London', DAY = 864e5;
const WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
const pad = n => String(n).padStart(2, '0');
const dayNum = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / DAY);
const isoOf = dn => new Date(dn * DAY).toISOString().slice(0, 10);
const dnOf = iso => dayNum(+iso.slice(0, 4), +iso.slice(5, 7), +iso.slice(8, 10));
const weekday = dn => new Date(dn * DAY).getUTCDay();
const unescape = s => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');

let ukFmt = null;
function inUK(ms) {
  ukFmt ||= new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const o = {}; for (const p of ukFmt.formatToParts(new Date(ms))) o[p.type] = p.value;
  return { date: `${o.year}-${o.month}-${o.day}`, time: `${o.hour}:${o.minute}` };
}

/** Splits the feed into events; each event maps a property name to its [{ params, value }] list. */
export function parseIcs(text) {
  const out = []; let cur = null;
  for (const line of String(text || '').replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (line === 'END:VEVENT') { if (cur) out.push(cur); cur = null; continue; }
    if (!cur) continue;
    const i = line.indexOf(':'); if (i < 1) continue;
    const [name, ...ps] = line.slice(0, i).split(';'), params = {};
    for (const p of ps) { const j = p.indexOf('='); if (j > 0) params[p.slice(0, j).toUpperCase()] = p.slice(j + 1); }
    (cur[name.toUpperCase()] ||= []).push({ params, value: line.slice(i + 1) });
  }
  return out;
}

const first = (e, k) => (e[k] && e[k][0]) || null;
const text = (e, k) => { const p = first(e, k); return p ? unescape(p.value).trim() : ''; };

/** A start or end time: a date only, a UK wall-clock time, or a UTC time. */
function when(prop, raw) {
  const v = raw ?? (prop && prop.value); if (!v) return null;
  const m = String(v).trim().match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z)?)?$/);
  if (!m) return null;
  return { kind: m[4] === undefined ? 'date' : m[6] ? 'utc' : 'local', y: +m[1], m: +m[2], d: +m[3], h: +(m[4] || 0), mi: +(m[5] || 0) };
}
/** The UK date and time of the occurrence of `base` on day `dn` (counted in base's own calendar). */
function wall(base, dn) {
  if (base.kind === 'utc') return inUK(dn * DAY + (base.h * 60 + base.mi) * 6e4);
  return { date: isoOf(dn), time: base.kind === 'date' ? '' : pad(base.h) + ':' + pad(base.mi) };
}
const ukDate = w => wall(w, dayNum(w.y, w.m, w.d)).date;

/** Days (in the base event's calendar) on which a repeating event happens, between fromDn and toDn. */
export function occurrences(base, rule, fromDn, toDn) {
  const R = Object.fromEntries(String(rule).split(';').map(kv => kv.split('=')));
  const start = dayNum(base.y, base.m, base.d), iv = Math.max(1, +R.INTERVAL || 1), count = R.COUNT ? +R.COUNT : Infinity;
  let until = Infinity;
  if (R.UNTIL) { const u = when(null, R.UNTIL); if (u) until = dnOf(ukDate(u)); }
  const end = Math.min(toDn, until), out = [], days = (R.BYDAY || '').split(',').filter(Boolean);
  let n = 0;
  const take = dn => { if (dn < start) return true; if (dn > end) return false; if (++n > count) return false; if (dn >= fromDn) out.push(dn); return true; };
  const skipTo = steps => (count === Infinity ? Math.max(0, steps) : 0);
  if (R.FREQ === 'DAILY') {
    for (let dn = start + skipTo(Math.floor((fromDn - start) / iv) - 1) * iv; take(dn); dn += iv);
  } else if (R.FREQ === 'WEEKLY') {
    const wkst = WD[R.WKST] ?? 1, wds = (days.length ? days.map(d => WD[d.slice(-2)]) : [weekday(start)]).map(w => (w - wkst + 7) % 7).sort((a, b) => a - b);
    const wk0 = start - ((weekday(start) - wkst + 7) % 7);
    loop: for (let k = skipTo(Math.floor((fromDn - wk0) / (7 * iv)) - 1); ; k++) for (const off of wds) if (!take(wk0 + k * 7 * iv + off)) break loop;
  } else if (R.FREQ === 'MONTHLY' || R.FREQ === 'YEARLY') {
    const step = R.FREQ === 'YEARLY' ? 12 * iv : iv, m0 = base.y * 12 + base.m - 1;
    const fromMonth = (() => { const d = new Date(fromDn * DAY); return d.getUTCFullYear() * 12 + d.getUTCMonth(); })();
    loop: for (let k = skipTo(Math.floor((fromMonth - m0) / step) - 1); ; k++) {
      const mi = m0 + k * step, y = Math.floor(mi / 12), m = mi % 12 + 1, last = new Date(Date.UTC(y, m, 0)).getUTCDate();
      let ds = [];
      if (R.FREQ === 'MONTHLY' && days.length) for (const d of days) {
        const wd = WD[d.slice(-2)], ord = d.length > 2 ? +d.slice(0, -2) : 0;
        const all = []; for (let x = 1; x <= last; x++) if (weekday(dayNum(y, m, x)) === wd) all.push(x);
        if (!ord) ds.push(...all); else { const x = ord > 0 ? all[ord - 1] : all[all.length + ord]; if (x) ds.push(x); }
      } else if (R.FREQ === 'MONTHLY' && R.BYMONTHDAY) ds = R.BYMONTHDAY.split(',').map(Number).map(x => (x < 0 ? last + 1 + x : x)).filter(x => x >= 1 && x <= last);
      else if (base.d <= last && (R.FREQ === 'MONTHLY' || m === base.m)) ds = [base.d];
      for (const x of [...new Set(ds)].sort((a, b) => a - b)) if (!take(dayNum(y, m, x))) break loop;
      if (dayNum(y, m, 1) > end) break;
    }
  } else if (fromDn <= start && start <= toDn) out.push(start);
  return out;
}

const plain = s => s.replace(/<\/(p|div|h\d|li)>|<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

/** Events between two UK dates ('YYYY-MM-DD', inclusive), sorted by date and time. */
export function eventsBetween(vevents, from, to) {
  const fromDn = dnOf(from), toDn = dnOf(to), changed = new Map(), out = [];
  for (const e of vevents) { const r = when(first(e, 'RECURRENCE-ID')); if (r) { const uid = text(e, 'UID'); if (!changed.has(uid)) changed.set(uid, new Set()); changed.get(uid).add(ukDate(r)); } }
  for (const e of vevents) {
    if (/^cancelled$/i.test(text(e, 'STATUS'))) continue;
    const b = when(first(e, 'DTSTART')); if (!b) continue;
    const isChange = !!first(e, 'RECURRENCE-ID'), rule = !isChange && text(e, 'RRULE');
    const skip = new Set(isChange ? [] : changed.get(text(e, 'UID')) || []);
    for (const p of e.EXDATE || []) for (const v of p.value.split(',')) { const x = when(null, v); if (x) skip.add(ukDate(x)); }
    const en = when(first(e, 'DTEND')), mins = en && b.kind !== 'date' ? Math.round((Date.UTC(en.y, en.m - 1, en.d, en.h, en.mi) - Date.UTC(b.y, b.m - 1, b.d, b.h, b.mi)) / 6e4) : 0;
    const loc = text(e, 'LOCATION'), info = { title: text(e, 'SUMMARY').replace(/\s+/g, ' ').slice(0, 140), where: loc.split(',')[0].trim().slice(0, 80), address: loc.slice(0, 200), about: plain(text(e, 'DESCRIPTION')).slice(0, 600) };
    if (!info.title) continue;
    const dns = rule ? occurrences(b, rule, fromDn - 1, toDn + 1) : [dayNum(b.y, b.m, b.d)];
    for (const dn of dns) {
      const w = wall(b, dn); if (w.date < from || w.date > to || skip.has(w.date)) continue;
      let ends = '';
      if (w.time && mins > 0 && mins < 24 * 60) { const t = +w.time.slice(0, 2) * 60 + +w.time.slice(3) + mins; if (t < 24 * 60) ends = pad(Math.floor(t / 60)) + ':' + pad(t % 60); }
      out.push({ ...info, date: w.date, time: w.time, ends });
    }
  }
  return out.sort((a, b) => (a.date + (a.time || '00:00') + a.title < b.date + (b.time || '00:00') + b.title ? -1 : 1));
}
