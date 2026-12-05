// Website API for The Magpye Map: email sign-in, sessions, the app's data and photo uploads.
// Runs inside the Cloudflare Pages worker (see sidequest/site/deploy.mjs). Storage is Cloudflare D1 (env.DB).
//
// Env: STRIPE_WEBHOOK_SECRET (optional secret, turns on automatic pass and listing payments), TICKETMASTER_KEY, SKIDDLE_KEY (optional secrets, live event listings),
// DB (D1 binding), RESEND_API_KEY (secret, sends sign-in emails), OWNER_EMAILS (comma list of
// main admins), MAIL_FROM (optional sender), SITE_URL (optional, for links in emails).
//
// Access rules mirror the ones the app declares in Claude. Levels: view (anyone), interact (signed in),
// admin (owner or a staff member), owner (main admin). A "{self}" rule covers the signed-in person's own doc.

const RULES = {
  inbox: ['admin', 'admin'], 'inbox/{self}': ['interact', 'interact'],
  reviews: ['view', 'owner'], posts: ['view', 'owner'], jobs: ['view', 'admin'], places: ['view', 'admin'],
  pois: ['view', 'admin'], comps: ['view', 'admin'], content: ['view', 'admin'],
  board: ['view', 'owner'], 'board/{self}': ['view', 'interact'],
  reacts: ['view', 'owner'], 'reacts/{self}': ['view', 'interact'],
  flags: ['admin', 'admin'], 'flags/{self}': ['interact', 'interact'], fres: ['admin', 'admin'],
  msgs: ['admin', 'admin'], 'msgs/{self}': ['interact', 'admin'],
  reply: ['admin', 'admin'], 'reply/{self}': ['interact', 'interact'],
  notes: ['admin', 'admin'], trust: ['admin', 'owner'], 'trust/{self}': ['interact', 'owner'], trustreq: ['admin', 'admin'], recs: ['admin', 'admin'],
  // hidden map layers: staff and members the main admin approves (hacc) can read; only the main admin approves
  hlay: ['granted', 'admin'], hpois: ['granted', 'admin'], hacc: ['admin', 'owner'], 'hacc/{self}': ['interact', 'owner'],
  haccreq: ['admin', 'owner'], 'haccreq/{self}': ['interact', 'interact'],
  susp: ['admin', 'admin'], 'susp/{self}': ['interact', 'admin'],
  biz: ['view', 'admin'], bizapps: ['admin', 'admin'], 'bizapps/{self}': ['interact', 'interact'],
  stats: ['admin', 'admin'], 'stats/{self}': ['interact', 'interact'],
  memb: ['admin', 'admin'], 'memb/{self}': ['interact', 'admin'],
  centry: ['view', 'owner'], 'centry/{self}': ['view', 'interact'],
  rewards: ['view', 'admin'], redeem: ['admin', 'admin'], 'redeem/{self}': ['interact', 'interact'],
  rstat: ['view', 'admin'], prof: ['owner', 'owner'], 'prof/{self}': ['interact', 'interact'],
  mem: ['admin', 'admin'], 'mem/{self}': ['interact', 'interact'],
  passes: ['view', 'admin'], pown: ['admin', 'admin'], 'pown/{self}': ['interact', 'admin'], payev: ['owner', 'owner'],
  // news feed: a 16+ zone. People post and comment through /api/news/*, which checks age, author and limits.
  // Posts from members who aren't trusted yet wait in newsq/<member> until an admin approves them.
  news: ['adult', 'admin'], ncom: ['adult', 'admin'], newsq: ['admin', 'admin'], 'newsq/{self}': ['interact', 'admin'],
  staff: ['view', 'owner'], 'staff/{self}': ['view', 'admin'], events: ['view', 'admin'],
};
const RANK = { view: 0, interact: 1, granted: 1.5, admin: 2, owner: 3 };
const PATH_RE = /^([a-z]+)\/([A-Za-z0-9_.-]{1,100})$/;
const MAX_DOC = 256 * 1024, MAX_FILE = 2 * 1024 * 1024;
const CODE_MS = 15 * 60e3, SESSION_MS = 30 * 864e5, MAX_TRIES = 5;
const COOKIE = '__Host-mm_sid';
const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,180}\.[a-z]{2,}$/i;

const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const fail = (status, error) => json({ ok: false, error }, status);
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = n => b64u(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
function sameStr(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
const owners = env => String(env.OWNER_EMAILS || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);

// ---------- error log (no personal data) ----------
async function logErr(env, where, detail) {
  try { await env.DB.prepare('INSERT INTO error_log(at,where_,detail) VALUES(?1,?2,?3)').bind(Date.now(), where, String(detail).slice(0, 500)).run(); } catch (e) { console.error('log failed', e && e.message); }
}

// ---------- rate limits ----------
export async function limit(db, key, max, winMs, now = Date.now()) {
  const win = Math.floor(now / winMs);
  const row = await db.prepare('INSERT INTO rate_limits(key,win,n) VALUES(?1,?2,1) ON CONFLICT(key) DO UPDATE SET n=CASE WHEN win=?2 THEN n+1 ELSE 1 END, win=?2 RETURNING n').bind(key, win).first();
  return (row?.n ?? 1) <= max;
}

// ---------- who is asking ----------
async function whoAmI(req, env) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(COOKIE + '=([A-Za-z0-9_-]{20,})'));
  if (!m) return null;
  const row = await env.DB.prepare('SELECT u.id, u.email, s.expires FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=?1').bind(await sha(m[1])).first();
  if (!row || row.expires < Date.now()) return null;
  const owner = owners(env).includes(row.email);
  const staff = await env.DB.prepare("SELECT data FROM docs WHERE path=?1 AND del=0").bind('staff/' + row.id).first();
  const role = staff ? (JSON.parse(staff.data || '{}').role || '') : '';
  const admin = owner || role === 'owner' || role === 'moderator';
  return { id: row.id, email: row.email, owner, admin, granted: !admin && await hiddenAccess(env, row.id), adult: admin || await isAdult(env, row.id) };
}
// a member the main admin approved for the hidden layers, and not suspended
async function hiddenAccess(env, id) {
  const rows = (await env.DB.prepare("SELECT path, data FROM docs WHERE path IN (?1, ?2) AND del=0").bind('hacc/' + id, 'susp/' + id).all()).results || [];
  const get = p => { const r = rows.find(x => x.path === p); try { return r ? JSON.parse(r.data) : null; } catch { return null; } };
  const acc = get('hacc/' + id), su = get('susp/' + id);
  return !!(acc && acc.on === true) && !(su && su.on && (!su.until || su.until > Date.now()));
}
// 16 or over: said so when joining, and the date of birth (if given) agrees
export const ageFrom = (dob, now = new Date()) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dob || '')); if (!m) return null; let a = now.getUTCFullYear() - +m[1]; if (now.getUTCMonth() + 1 < +m[2] || (now.getUTCMonth() + 1 === +m[2] && now.getUTCDate() < +m[3])) a--; return a; };
async function isAdult(env, id) {
  const rows = (await env.DB.prepare("SELECT path, data FROM docs WHERE path IN (?1, ?2) AND del=0").bind('mem/' + id, 'prof/' + id).all()).results || [];
  const get = p => { const r = rows.find(x => x.path === p); try { return r ? JSON.parse(r.data) : null; } catch { return null; } };
  const mem = get('mem/' + id), dob = get('prof/' + id)?.dob, age = ageFrom(dob);
  return !!mem && mem.age === '16' && (age === null || age >= 16);
}
const levelOf = me => !me ? 0 : me.owner ? 3 : me.admin ? 2 : me.granted ? 1.5 : 1;

const meets = (need, me, lv) => need === 'adult' ? !!me && (lv >= RANK.admin || me.adult === true) : lv >= RANK[need];
export function allowed(path, op, me) {
  const m = PATH_RE.exec(path); if (!m) return false;
  const [, coll, id] = m, i = op === 'read' ? 0 : 1, lv = levelOf(me);
  const base = RULES[coll], self = me && id === me.id ? RULES[coll + '/{self}'] : null;
  if (!base) return false;
  return [base, self].some(r => r && meets(r[i], me, lv));
}

// ---------- sign-in ----------
async function sendMail(env, to, code, link) {
  const key = String(env.RESEND_API_KEY || '').replace(/[\s"'\u200b-\u200d\ufeff]/g, '');
  if (!key) return { ok: false, status: 0 };
  const from = env.MAIL_FROM || 'The Magpye Map <signin@themagpyemap.co.uk>';
  const text = `Your sign-in code for The Magpye Map is ${code}\n\nOr tap this link to sign in: ${link}\n\nThe code and link work for 15 minutes. If you didn't ask to sign in, you can ignore this email.\n\nThe Magpye Map is a brand of The Cross Community Network CIC.`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;color:#14181a"><p>Your sign-in code for <b>The Magpye Map</b> is</p><p style="font-size:30px;font-weight:bold;letter-spacing:6px">${code}</p><p><a href="${link}" style="background:#b3261e;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;display:inline-block">Sign in</a></p><p style="color:#555">The code and button work for 15 minutes. If you didn't ask to sign in, you can ignore this email.</p><p style="color:#555;font-size:13px">The Magpye Map is a brand of The Cross Community Network CIC.</p></div>`;
  let r;
  try { r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject: `${code} is your Magpye Map sign-in code`, text, html }) }); }
  catch (e) { await logErr(env, 'resend-fetch', e && e.message); return { ok: false, status: 599 }; }
  if (!r.ok) await logErr(env, 'resend-' + r.status + ' key ' + key.slice(0, 3) + ' len ' + key.length + ' raw ' + String(env.RESEND_API_KEY).length, (await r.text().catch(() => '')).replace(/[^\s@]+@[^\s@]+/g, '<email>'));
  return { ok: r.ok, status: r.status };
}

async function authStart(req, env, body) {
  const email = String(body.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 200) return fail(400, 'Enter a valid email address.');
  const ip = await sha(req.headers.get('cf-connecting-ip') || 'local');
  if (!await limit(env.DB, 'start:e:' + email, 5, 3600e3) || !await limit(env.DB, 'start:ip:' + ip, 20, 3600e3)) return fail(429, 'Too many sign-in emails. Please wait an hour and try again.');
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0'), token = rand(24);
  await env.DB.prepare('INSERT INTO login_codes(email,code_hash,link_hash,expires,tries) VALUES(?1,?2,?3,?4,0) ON CONFLICT(email) DO UPDATE SET code_hash=?2, link_hash=?3, expires=?4, tries=0')
    .bind(email, await sha(email + ':' + code), await sha(token), Date.now() + CODE_MS).run();
  const site = (env.SITE_URL || new URL(req.url).origin).replace(/\/$/, '');
  const link = `${site}/api/auth/link?e=${encodeURIComponent(email)}&t=${token}`;
  const sent = await sendMail(env, email, code, link);
  if (!sent.ok && !sent.status) return fail(503, 'Email sign-in isn\'t switched on yet. Please try again later.');
  if (!sent.ok) return fail(502, `We couldn't send the email just now (code ${sent.status}). Please try again in a few minutes.`);
  return json({ ok: true });
}

async function startSession(env, email) {
  const now = Date.now();
  await env.DB.prepare('DELETE FROM login_codes WHERE email=?1').bind(email).run();
  let u = await env.DB.prepare('SELECT id FROM users WHERE email=?1').bind(email).first();
  if (!u) { u = { id: 'u' + rand(12).replace(/[-_]/g, 'x') }; await env.DB.prepare('INSERT INTO users(id,email,created_at,last_login) VALUES(?1,?2,?3,?3)').bind(u.id, email, now).run(); }
  else await env.DB.prepare('UPDATE users SET last_login=?2 WHERE id=?1').bind(u.id, now).run();
  const sid = rand(32);
  await env.DB.prepare('INSERT INTO sessions(hash,user_id,expires) VALUES(?1,?2,?3)').bind(await sha(sid), u.id, now + SESSION_MS).run();
  return `${COOKIE}=${sid}; Path=/; Max-Age=${SESSION_MS / 1000}; HttpOnly; Secure; SameSite=Lax`;
}

async function checkCode(env, email, field, value) {
  const row = await env.DB.prepare('SELECT * FROM login_codes WHERE email=?1').bind(email).first();
  if (!row || row.expires < Date.now() || row.tries >= MAX_TRIES) return 'expired';
  if (sameStr(row[field], value)) return 'ok';
  await env.DB.prepare('UPDATE login_codes SET tries=tries+1 WHERE email=?1').bind(email).run();
  return 'wrong';
}

async function authVerify(env, body) {
  const email = String(body.email || '').trim().toLowerCase(), code = String(body.code || '').replace(/\D/g, '');
  if (!EMAIL_RE.test(email) || code.length !== 6) return fail(400, 'Enter the 6-digit code from the email.');
  const r = await checkCode(env, email, 'code_hash', await sha(email + ':' + code));
  if (r === 'expired') return fail(400, 'That code has expired or been tried too many times. Ask for a new one.');
  if (r === 'wrong') return fail(400, 'That code isn\'t right. Check the email and try again.');
  return json({ ok: true }, 200, { 'set-cookie': await startSession(env, email) });
}

async function authLink(env, url) {
  const email = String(url.searchParams.get('e') || '').toLowerCase(), t = String(url.searchParams.get('t') || '');
  const back = (hash, cookie) => new Response(null, { status: 302, headers: { location: '/' + hash, 'cache-control': 'no-store', ...(cookie ? { 'set-cookie': cookie } : {}) } });
  if (!EMAIL_RE.test(email) || !t) return back('#signin-expired');
  if (await checkCode(env, email, 'link_hash', await sha(t)) !== 'ok') return back('#signin-expired');
  return back('#me', await startSession(env, email));
}

async function logout(req, env) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(COOKIE + '=([A-Za-z0-9_-]{20,})'));
  if (m) await env.DB.prepare('DELETE FROM sessions WHERE hash=?1').bind(await sha(m[1])).run();
  return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
}

// ---------- data ----------
export async function sync(env, me, since) {
  const lv = levelOf(me), colls = Object.keys(RULES).filter(k => !k.includes('/') && meets(RULES[k][0], me, lv));
  const own = me ? Object.keys(RULES).filter(k => k.endsWith('/{self}') && !colls.includes(k.split('/')[0])).map(k => k.split('/')[0] + '/' + me.id) : [];
  const q = `SELECT path, data, t, del FROM docs WHERE t > ?1 AND (coll IN (${colls.map(() => '?').join(',') || "''"}) OR path IN (${own.map(() => '?').join(',') || "''"})) ORDER BY t LIMIT 5000`;
  const { results } = await env.DB.prepare(q).bind(since, ...colls, ...own).all();
  return results.map(r => ({ p: r.path, t: r.t, d: r.del ? null : JSON.parse(r.data) }));
}

async function putDoc(env, path, data, del, by) {
  const t = Date.now();
  await env.DB.prepare('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,?5,?6) ON CONFLICT(path) DO UPDATE SET data=?3, t=?4, del=?5, by_user=?6')
    .bind(path, path.split('/')[0], data, t, del ? 1 : 0, by).run();
  return t;
}
async function readDoc(env, path) {
  const r = await env.DB.prepare('SELECT data FROM docs WHERE path=?1 AND del=0').bind(path).first();
  return r ? JSON.parse(r.data || 'null') : null;
}

// ---------- trusted members publish their own photo posts without waiting for review ----------
// Only memories and "spotted today" photos from people 16+ that don't suggest a new place.
// Competition entries, job proofs and new places always go to the team (payments, points, map changes).
const AUTO_KINDS = ['memory', 'spotted'], AUTO_MAX_HOUR = 20;
const WIGAN_LAT = [53.35, 53.75], WIGAN_LNG = [-2.95, -2.3];
const within = (v, [a, b]) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const str = (v, n) => String(v ?? '').slice(0, n);
export async function publishOwn(env, me, body) {
  if (!me) return fail(401, 'Sign in first.');
  const k = String(body.k || '');
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(k)) return fail(400, 'Unknown post.');
  const trust = await readDoc(env, 'trust/' + me.id);
  if (!trust || trust.on !== true) return fail(403, 'Your posts are checked by the team first.');
  const susp = await readDoc(env, 'susp/' + me.id);
  if (susp && susp.on && (!susp.until || susp.until > Date.now())) return fail(403, 'Your account is suspended.');
  const sub = ((await readDoc(env, 'inbox/' + me.id))?.subs || []).find(x => x && x.k === k);
  if (!sub) return fail(404, 'Unknown post.');
  if (!AUTO_KINDS.includes(sub.kind) || sub.age === 'u16' || sub.newPlace) return fail(403, 'This post needs a check by the team.');
  if (await readDoc(env, 'reviews/' + k)) return fail(409, 'This post has already been reviewed.');
  if (!await limit(env.DB, 'pub:' + me.id, AUTO_MAX_HOUR, 3600e3)) return fail(429, 'Lots of posts this hour. The rest will be checked by the team.');
  const own = within(sub.lat, WIGAN_LAT) && within(sub.lng, WIGAN_LNG);
  const near = within(+body.lat, WIGAN_LAT) && within(+body.lng, WIGAN_LNG);
  const t = Date.now();
  const post = {
    kind: sub.kind, place: str(sub.place, 60), comp: '', task: null, title: str(sub.title, 120), year: str(sub.year, 20),
    story: str(sub.story, 3000), tags: Array.isArray(sub.tags) ? sub.tags.slice(0, 10).map(x => str(x, 40)) : [],
    by: str(sub.name, 80).trim().split(/\s+/)[0].slice(0, 20), img: str(sub.img, 300),
    more: Array.isArray(sub.more) ? sub.more.slice(0, 10).map(x => str(x, 300)) : [], hash: str(sub.hash, 80),
    lat: own ? sub.lat : near ? +body.lat : null, lng: own ? sub.lng : near ? +body.lng : null, auto: true, t,
  };
  await putDoc(env, 'posts/' + k, JSON.stringify(post), false, me.id);
  await putDoc(env, 'reviews/' + k, JSON.stringify({ status: 'approved', reason: '', auto: true, t }), false, me.id);
  return json({ ok: true, t });
}

async function writeDoc(env, me, body, del) {
  const path = String(body.p || '');
  if (!me) return fail(401, 'Sign in first.');
  if (!allowed(path, 'write', me)) return fail(403, 'You can\'t change that.');
  if (!await limit(env.DB, 'w:' + me.id, 120, 60e3)) return fail(429, 'Too many changes at once. Please wait a minute.');
  const data = del ? null : JSON.stringify(body.d ?? null);
  if (data && data.length > MAX_DOC) return fail(413, 'That\'s too big to save.');
  return json({ ok: true, t: await putDoc(env, path, data, del, me.id) });
}

async function upload(req, env, me) {
  if (!me) return fail(401, 'Sign in first.');
  const type = (req.headers.get('content-type') || '').split(';')[0];
  if (!/^image\/(jpeg|png|webp|gif)$/.test(type)) return fail(415, 'Only photos can be uploaded.');
  if (!await limit(env.DB, 'up:' + me.id, 30, 3600e3)) return fail(429, 'Too many photos this hour. Please try later.');
  const buf = new Uint8Array(await req.arrayBuffer());
  if (!buf.length || buf.length > MAX_FILE) return fail(413, 'That photo is too big.');
  const id = 'f' + rand(12).replace(/[-_]/g, 'x');
  await env.DB.prepare('INSERT INTO files(id,owner,type,data,created_at) VALUES(?1,?2,?3,?4,?5)').bind(id, me.id, type, buf, Date.now()).run();
  return json({ ok: true, id, url: '/api/file/' + id });
}

async function getFile(env, id) {
  const row = /^f[A-Za-z0-9]{10,20}$/.test(id) && await env.DB.prepare('SELECT type, data FROM files WHERE id=?1').bind(id).first();
  if (!row) return new Response('Not found', { status: 404 });
  // Larger media (our social Reels) is stored in pieces: "<id>.001", "<id>.002"… after the first row.
  const { results: rest = [] } = row.type.startsWith('video/') ? await env.DB.prepare("SELECT data FROM files WHERE id > ?1 || '.' AND id < ?1 || '/' ORDER BY id").bind(id).all() : {};
  const parts = [row.data, ...rest.map(r => r.data)].map(d => new Uint8Array(d));
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => (all.set(p, at), at + p.length), 0);
  return new Response(all, { headers: { 'content-type': row.type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}

// ---------- news feed (16+): status updates, up to 4 photos, hashtags, comments ----------
const NEWS_KINDS = ['update', 'views', 'day', 'news', 'pics'], NEWS_TEXT = 1000, NEWS_COMMENT = 500, NEWS_PICS = 4;
// Posts and comments are deleted after 7 days to keep stored data small. After TRUST_AFTER approved posts a member is trusted.
const NEWS_KEEP_MS = 7 * 864e5, TRUST_AFTER = 2;
const NEWS_POSTS_HOUR = 10, NEWS_COMMENTS_HOUR = 40, FILE_URL = /^\/api\/file\/(f[A-Za-z0-9]{10,20})$/;
export const hashtags = text => [...new Set((String(text).match(/#[A-Za-z0-9_]{2,30}/g) || []).map(t => t.slice(1).toLowerCase()))].slice(0, 10);
async function newsWho(env, me) {
  if (!me) return [null, fail(401, 'Sign in first.')];
  if (!me.adult) return [null, fail(403, 'The news feed is for members aged 16 and over.')];
  const susp = await readDoc(env, 'susp/' + me.id);
  if (susp && susp.on && (!susp.until || susp.until > Date.now())) return [null, fail(403, 'Your account is suspended.')];
  const prof = await readDoc(env, 'prof/' + me.id);
  const by = str(prof?.first || prof?.name || 'Member', 80).trim().split(/\s+/)[0].slice(0, 20) || 'Member';
  return [by, null];
}
const newId = p => p + rand(9).replace(/[-_]/g, 'x');
// delete news posts, their photos and comments once they are 7 days old,
// unless an admin kept the post longer (until) or for good (forever)
const NEWS_EXPIRED = "coll='news' AND del=0 AND COALESCE(json_extract(data,'$.forever'),0) != 1 AND MAX(json_extract(data,'$.t') + ?1, COALESCE(json_extract(data,'$.until'),0)) < ?2";
export async function newsCleanup(env, now = Date.now()) {
  const old = (await env.DB.prepare('SELECT path, data FROM docs WHERE ' + NEWS_EXPIRED).bind(NEWS_KEEP_MS, now).all()).results || [];
  const files = old.flatMap(r => { try { return (JSON.parse(r.data).imgs || []).map(u => FILE_URL.exec(String(u))?.[1]).filter(Boolean); } catch { return []; } });
  for (const id of files) await env.DB.prepare('DELETE FROM files WHERE id=?1').bind(id).run();
  const posts = old.map(r => r.path.split('/')[1]);
  await env.DB.prepare('UPDATE docs SET data=NULL, del=1, t=?2 WHERE ' + NEWS_EXPIRED.replace('?2', '?3')).bind(NEWS_KEEP_MS, now, now).run();
  // comments go with their post
  await env.DB.prepare("UPDATE docs SET data=NULL, del=1, t=?1 WHERE coll='ncom' AND del=0 AND json_extract(data,'$.post') NOT IN (SELECT substr(path,6) FROM docs WHERE coll='news' AND del=0)").bind(now).run();
  return { posts: posts.length, files: files.length };
}
const isTrusted = async (env, id) => (await readDoc(env, 'trust/' + id))?.on === true;
export async function newsPost(env, me, body) {
  const [by, err] = await newsWho(env, me); if (err) return err;
  const text = str(body.text, NEWS_TEXT + 1).trim(), kind = NEWS_KINDS.includes(body.kind) ? body.kind : 'update';
  const imgs = Array.isArray(body.imgs) ? body.imgs.map(String) : [];
  if (text.length > NEWS_TEXT) return fail(400, 'Keep it under ' + NEWS_TEXT + ' characters.');
  if (imgs.length > NEWS_PICS) return fail(400, 'Up to ' + NEWS_PICS + ' photos per post.');
  if (!text && !imgs.length) return fail(400, 'Write something or add a photo.');
  const ids = imgs.map(u => FILE_URL.exec(u)?.[1]);
  if (ids.some(x => !x)) return fail(400, 'Those photos weren\'t uploaded here.');
  if (ids.length) {
    const { results = [] } = await env.DB.prepare(`SELECT id FROM files WHERE owner=?1 AND id IN (${ids.map((_, i) => '?' + (i + 2)).join(',')})`).bind(me.id, ...ids).all();
    if (results.length !== new Set(ids).size) return fail(403, 'You can only post your own photos.');
  }
  if (!await limit(env.DB, 'news:' + me.id, NEWS_POSTS_HOUR, 3600e3)) return fail(429, 'That\'s a lot of posts this hour. Please try again later.');
  await newsCleanup(env);
  const k = newId('n'), t = Date.now(), post = { uid: me.id, by, kind, text, tags: hashtags(text), imgs, t };
  if (me.admin || await isTrusted(env, me.id)) {
    await putDoc(env, 'news/' + k, JSON.stringify(post), false, me.id);
    return json({ ok: true, id: k, t });
  }
  const q = (await readDoc(env, 'newsq/' + me.id)) || {};
  const subs = (Array.isArray(q.subs) ? q.subs : []).filter(x => x && t - x.t < NEWS_KEEP_MS);
  if (subs.length >= NEWS_POSTS_HOUR) return fail(429, 'You have lots of posts waiting for approval. Please wait for those first.');
  await putDoc(env, 'newsq/' + me.id, JSON.stringify({ ...q, subs: subs.concat([{ k, ...post }]) }), false, me.id);
  return json({ ok: true, id: k, t, pending: true });
}
export async function newsComment(env, me, body) {
  const [by, err] = await newsWho(env, me); if (err) return err;
  const post = str(body.post, 40), text = str(body.text, NEWS_COMMENT + 1).trim();
  if (!/^n[A-Za-z0-9]{5,30}$/.test(post) || !await readDoc(env, 'news/' + post)) return fail(404, 'That post has gone.');
  if (!text) return fail(400, 'Write a comment first.');
  if (text.length > NEWS_COMMENT) return fail(400, 'Keep comments under ' + NEWS_COMMENT + ' characters.');
  await newsCleanup(env);
  if (!await limit(env.DB, 'ncom:' + me.id, NEWS_COMMENTS_HOUR, 3600e3)) return fail(429, 'That\'s a lot of comments this hour. Please try again later.');
  const k = newId('c'), t = Date.now();
  await putDoc(env, 'ncom/' + k, JSON.stringify({ post, uid: me.id, by, text, t }), false, me.id);
  return json({ ok: true, id: k, t });
}
// an admin approves or turns down a waiting post; after TRUST_AFTER approvals the member is trusted
export async function newsReview(env, me, body) {
  if (!me || !me.admin) return fail(403, 'Only admins can approve posts.');
  const who = str(body.uid, 60), k = str(body.k, 40);
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(who)) return fail(400, 'Unknown member.');
  const q = await readDoc(env, 'newsq/' + who), subs = Array.isArray(q?.subs) ? q.subs : [], item = subs.find(x => x && x.k === k);
  if (!item) return fail(404, 'That post isn\'t waiting any more.');
  const left = subs.filter(x => x !== item), ok = body.ok === true, approved = (+q.approved || 0) + (ok ? 1 : 0);
  if (ok) { const { k: _k, ...post } = item; await putDoc(env, 'news/' + k, JSON.stringify(post), false, who); }
  await putDoc(env, 'newsq/' + who, JSON.stringify({ ...q, subs: left, approved }), false, me.id);
  let trusted = false;
  if (ok && approved >= TRUST_AFTER && !await isTrusted(env, who)) {
    await putDoc(env, 'trust/' + who, JSON.stringify({ on: true, auto: true, by: 'After ' + TRUST_AFTER + ' approved posts', t: Date.now() }), false, me.id);
    trusted = true;
  }
  return json({ ok: true, approved, trusted });
}
export async function newsDelete(env, me, body) {
  if (!me) return fail(401, 'Sign in first.');
  const path = str(body.p, 60);
  if (!/^(news|ncom)\/[A-Za-z0-9]{5,40}$/.test(path)) return fail(400, 'Unknown post.');
  const row = await env.DB.prepare('SELECT by_user, data FROM docs WHERE path=?1 AND del=0').bind(path).first();
  if (!row) return fail(404, 'That post has gone.');
  let author = row.by_user; try { author = JSON.parse(row.data).uid || author; } catch {}
  if (author !== me.id && !me.admin) return fail(403, 'You can only remove your own posts.');
  return json({ ok: true, t: await putDoc(env, path, null, true, me.id) });
}

// ---------- Stripe payments: adventure passes and business listings switch on as soon as Stripe confirms ----------
// Env: STRIPE_WEBHOOK_SECRET (secret, from the Stripe webhook endpoint for /api/stripe/webhook).
// Stripe Payment Links carry client_reference_id: "<user id>.p.<pass id>" for an adventure pass,
// or the business application key ("b...") for a listing. Each Stripe event is handled once (payev/<event id>).
const STRIPE_TOLERANCE_S = 300, YEAR_PENCE = 5000;
const hexOf = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
export async function stripeSigOk(raw, header, secret, now = Date.now()) {
  if (!header || !secret || typeof raw !== 'string') return false;
  const parts = header.split(',').map(x => x.split('=')), t = parts.find(x => x[0] === 't')?.[1], sigs = parts.filter(x => x[0] === 'v1').map(x => x[1] || '');
  if (!t || !/^\d+$/.test(t) || !sigs.length || Math.abs(now / 1000 - Number(t)) > STRIPE_TOLERANCE_S) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = hexOf(await crypto.subtle.sign('HMAC', key, enc.encode(t + '.' + raw)));
  return sigs.some(s => sameStr(s, want));
}
// Same rule as the app's addPlan: extend from the paid-until date, or from today if it has run out.
export function extendPaid(from, plan, today = new Date().toISOString().slice(0, 10)) {
  const base = /^\d{4}-\d\d-\d\d$/.test(from || '') && from >= today ? from : today;
  const d = new Date(base + 'T12:00:00Z');
  if (plan === 'year') d.setUTCFullYear(d.getUTCFullYear() + 1); else d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}
async function payBiz(env, key, pence, sub) {
  const b = await readDoc(env, 'biz/' + key);
  if (!b) return 'no listing ' + key;
  const plan = pence >= YEAR_PENCE ? 'year' : 'month';
  await putDoc(env, 'biz/' + key, JSON.stringify({ ...b, paidUntil: extendPaid(b.paidUntil, plan), hidden: false, ...(sub ? { sub } : {}), t: Date.now() }), false, 'stripe');
  return 'listing ' + key + ' +1 ' + plan;
}
async function payPass(env, uid, passId, pence, ref) {
  const user = await env.DB.prepare('SELECT id FROM users WHERE id=?1').bind(uid).first();
  const pass = await readDoc(env, 'passes/' + passId);
  if (!user || !pass) return 'unknown member or pass';
  if (+pass.pence > 0 && pence < +pass.pence) return 'paid less than the pass price';
  const own = (await readDoc(env, 'pown/' + uid)) || {}, list = Array.isArray(own.list) ? own.list : [];
  if (list.some(x => x && x.id === passId)) return 'already owned ' + passId;
  await putDoc(env, 'pown/' + uid, JSON.stringify({ list: [...list, { id: passId, t: Date.now(), ref }] }), false, 'stripe');
  return 'pass ' + passId;
}
const PASS_REF = /^(u[A-Za-z0-9]{4,40})\.p\.([A-Za-z0-9_-]{1,60})$/, BIZ_REF = /^b[A-Za-z0-9_.-]{1,99}$/, SUB_RE = /^sub_[A-Za-z0-9]{4,100}$/;
async function stripeWebhook(req, env) {
  const raw = await req.text();
  if (!env.STRIPE_WEBHOOK_SECRET) return fail(503, 'Payments aren\'t switched on yet.');
  if (!await stripeSigOk(raw, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET)) return fail(400, 'Bad signature.');
  let ev; try { ev = JSON.parse(raw); } catch { return fail(400, 'Bad request.'); }
  if (!/^evt_[A-Za-z0-9]{1,100}$/.test(String(ev?.id || ''))) return fail(400, 'Not an event.');
  const logPath = 'payev/' + ev.id, now = Date.now();
  const claim = await env.DB.prepare("INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,'payev',?2,?3,0,'stripe') ON CONFLICT(path) DO NOTHING RETURNING path")
    .bind(logPath, JSON.stringify({ type: String(ev.type).slice(0, 60), result: 'processing', t: now }), now).first();
  if (!claim) return json({ ok: true, duplicate: true });
  try {
    const o = ev.data?.object || {}, sub = SUB_RE.test(String(o.subscription || '')) ? o.subscription : '';
    let result = 'ignored';
    if (ev.type === 'checkout.session.completed' && o.payment_status === 'paid') {
      const ref = String(o.client_reference_id || ''), pence = +o.amount_total || 0, pm = PASS_REF.exec(ref);
      result = pm ? await payPass(env, pm[1], pm[2], pence, String(o.id || '').slice(0, 100)) : BIZ_REF.test(ref) ? await payBiz(env, ref, pence, sub) : 'no reference';
    } else if (ev.type === 'invoice.paid' && o.billing_reason === 'subscription_cycle' && sub) {
      const row = await env.DB.prepare("SELECT path FROM docs WHERE coll='biz' AND del=0 AND json_extract(data,'$.sub')=?1").bind(sub).first();
      result = row ? await payBiz(env, row.path.slice(4), +o.amount_paid || 0, sub) : 'no listing for subscription';
    }
    await putDoc(env, logPath, JSON.stringify({ type: String(ev.type).slice(0, 60), result, pence: +(o.amount_total ?? o.amount_paid) || 0, t: Date.now() }), false, 'stripe');
    return json({ ok: true, result });
  } catch (e) {
    await env.DB.prepare('DELETE FROM docs WHERE path=?1').bind(logPath).run();
    throw e;
  }
}

// ---------- router ----------
function sameOrigin(req) {
  if (req.headers.get('x-magpye') !== '1') return false;
  const o = req.headers.get('origin');
  return !o || o === new URL(req.url).origin;
}

// ---------- live event listings near a place (Ticketmaster, Skiddle), cached 3 hours per spot ----------
const EV_TTL = 3 * 3600e3, EV_RADIUS_MI = 15, EV_MAX = 40;
const inUK = (lat, lng) => lat > 49.8 && lat < 60.95 && lng > -8.7 && lng < 1.9;
const clean = (v, n = 140) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const httpsOnly = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || '')) ? String(u) : '';
const isoDay = d => /^\d{4}-\d\d-\d\d/.test(String(d || '')) ? String(d).slice(0, 10) : '';
export function fromTicketmaster(j) {
  return (j?._embedded?.events || []).map(e => { const v = e._embedded?.venues?.[0] || {};
    return { title: clean(e.name, 120), date: isoDay(e.dates?.start?.localDate), time: clean(e.dates?.start?.localTime, 5), where: clean([v.name, v.city?.name].filter(Boolean).join(', ')), link: httpsOnly(e.url), src: 'Ticketmaster' }; });
}
export function fromSkiddle(j) {
  return (j?.results || []).map(e => ({ title: clean(e.eventname, 120), date: isoDay(e.date || e.startdate), time: clean(e.openingtimes?.doorsopen, 5), where: clean([e.venue?.name, e.venue?.town].filter(Boolean).join(', ')), link: httpsOnly(e.link), src: 'Skiddle' }));
}
async function getJson(u) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
  try { const r = await fetch(u, { signal: c.signal, headers: { accept: 'application/json' } }); if (!r.ok) throw new Error('status ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
async function listEvents(req, env, url) {
  const lat = Math.round(Number(url.searchParams.get('lat')) * 100) / 100, lng = Math.round(Number(url.searchParams.get('lng')) * 100) / 100;
  if (!url.searchParams.get('lat') || !Number.isFinite(lat) || !Number.isFinite(lng) || !inUK(lat, lng)) return fail(400, 'Pick a place in the UK.');
  const feeds = [
    env.TICKETMASTER_KEY && ['Ticketmaster', `https://app.ticketmaster.com/discovery/v2/events.json?apikey=${encodeURIComponent(env.TICKETMASTER_KEY)}&latlong=${lat},${lng}&radius=${EV_RADIUS_MI}&unit=miles&countryCode=GB&sort=date,asc&size=25`, fromTicketmaster],
    env.SKIDDLE_KEY && ['Skiddle', `https://www.skiddle.com/api/v1/events/search/?api_key=${encodeURIComponent(env.SKIDDLE_KEY)}&latitude=${lat}&longitude=${lng}&radius=${EV_RADIUS_MI}&order=date&limit=25`, fromSkiddle],
  ].filter(Boolean);
  const sources = feeds.map(f => f[0]);
  if (!feeds.length) return json({ ok: true, events: [], sources });
  const key = 'ev:' + lat + ',' + lng, now = Date.now();
  const hit = await env.DB.prepare('SELECT at, data FROM events_cache WHERE key=?1').bind(key).first();
  if (hit && now - hit.at < EV_TTL) return json({ ok: true, events: JSON.parse(hit.data), sources });
  const ip = await sha(req.headers.get('cf-connecting-ip') || 'local');
  if (!await limit(env.DB, 'ev:ip:' + ip, 60, 3600e3)) return json({ ok: true, events: hit ? JSON.parse(hit.data) : [], sources });
  const today = new Date(now).toISOString().slice(0, 10), seen = new Set(), out = [];
  for (const [name, u, map] of feeds) {
    try { for (const e of map(await getJson(u))) { const k = (e.title + e.date).toLowerCase(); if (e.title && e.date >= today && e.link && !seen.has(k)) { seen.add(k); out.push(e); } } }
    catch (e) { await logErr(env, 'events-' + name, e && e.message); }
  }
  out.sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
  const list = out.slice(0, EV_MAX);
  await env.DB.prepare('INSERT INTO events_cache(key,at,data) VALUES(?1,?2,?3) ON CONFLICT(key) DO UPDATE SET at=?2, data=?3').bind(key, now, JSON.stringify(list)).run();
  return json({ ok: true, events: list, sources });
}

// ---------- public calendar feeds: passed through untouched (cached), the visitor's browser reads them ----------
// Only these feeds are allowed, so this can't be used to fetch anything else.
export const FEEDS = {
  'wigan-libraries': 'https://calendar.google.com/calendar/ical/ktdj787rgahs2scast0j40ra6c%40group.calendar.google.com/public/basic.ics',
};
async function feed(env, id) {
  const u = Object.hasOwn(FEEDS, id) ? FEEDS[id] : null;
  if (!u) return fail(404, 'Not found.');
  let r;
  try { r = await fetch(u, { cf: { cacheTtl: 21600, cacheEverything: true } }); }
  catch (e) { await logErr(env, 'feed-' + id, e && e.message); r = null; }
  if (!r || !r.ok) { if (r) await logErr(env, 'feed-' + id, 'status ' + r.status); return fail(502, 'That calendar isn\'t available right now. Please try again later.'); }
  return new Response(r.body, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'public, max-age=1800' } });
}

// ---------- social post click counts ----------
// Links in our social posts carry ?s=<code>. Count one visit per code per day (no cookies, no personal data),
// then send the visitor on to the clean address. Link-preview robots are not counted.
const VISIT_RE = /^[a-z0-9]{2,12}$/, BOT_RE = /bot|crawl|spider|facebookexternalhit|preview|slurp|curl|wget/i;
export async function countVisit(req, env, url) {
  const s = (url.searchParams.get('s') || '').toLowerCase();
  if (req.method !== 'GET' || !VISIT_RE.test(s)) return null;
  const clean = new URL(url); clean.searchParams.delete('s');
  if (env.DB && !BOT_RE.test(req.headers.get('user-agent') || '')) {
    try {
      const ip = await sha(req.headers.get('cf-connecting-ip') || 'local');
      if (await limit(env.DB, 'hitip:' + ip, 30, 3600e3)) await limit(env.DB, 'hit:' + s + ':' + new Date().toISOString().slice(0, 10), 1e12, 1e15);
    } catch (e) { await logErr(env, 'visit', e && e.message); }
  }
  return new Response(null, { status: 302, headers: { location: clean.pathname + clean.search + clean.hash, 'cache-control': 'no-store' } });
}
async function visitCounts(env, me) {
  if (!me || !me.admin) return fail(403, 'Only staff can see this.');
  const { results } = await env.DB.prepare("SELECT key, n FROM rate_limits WHERE key LIKE 'hit:%' ORDER BY key").all();
  return json({ ok: true, visits: (results || []).map(r => { const [, code, day] = r.key.split(':'); return { code, day, n: r.n }; }) });
}

export async function handleApi(req, env) {
  const url = new URL(req.url), p = url.pathname, method = req.method;
  if (!env.DB) return fail(503, 'The database isn\'t connected yet.');
  try {
    if (method === 'GET' && p === '/api/auth/link') return authLink(env, url);
    if (method === 'GET' && p.startsWith('/api/file/')) return getFile(env, p.slice(10));
    if (method === 'GET' && p === '/api/events') return listEvents(req, env, url);
    if (method === 'GET' && p.startsWith('/api/feed/')) return feed(env, p.slice(10));
    if (method === 'POST' && p === '/api/stripe/webhook') return stripeWebhook(req, env);
    if (method !== 'GET' && !sameOrigin(req)) return fail(403, 'Request refused.');
    const me = await whoAmI(req, env);
    if (method === 'GET' && p === '/api/me') return json(me ? { ok: true, signedIn: true, id: me.id, email: me.email, admin: me.admin, owner: me.owner } : { ok: true, signedIn: false });
    if (method === 'GET' && p === '/api/visits') return visitCounts(env, me);
    if (method === 'GET' && p === '/api/sync') { const since = Math.max(0, +url.searchParams.get('since') || 0); return json({ ok: true, now: Date.now(), docs: await sync(env, me, since) }); }
    if (method === 'POST' && p === '/api/file') return upload(req, env, me);
    const body = method === 'GET' ? {} : await req.json().catch(() => ({}));
    if (method === 'POST' && p === '/api/auth/start') return authStart(req, env, body);
    if (method === 'POST' && p === '/api/auth/verify') return authVerify(env, body);
    if (method === 'POST' && p === '/api/auth/logout') return logout(req, env);
    if (method === 'POST' && p === '/api/publish') return publishOwn(env, me, body);
    if (method === 'POST' && p === '/api/news/post') return newsPost(env, me, body);
    if (method === 'POST' && p === '/api/news/comment') return newsComment(env, me, body);
    if (method === 'POST' && p === '/api/news/delete') return newsDelete(env, me, body);
    if (method === 'POST' && p === '/api/news/review') return newsReview(env, me, body);
    if (method === 'PUT' && p === '/api/doc') return writeDoc(env, me, body, false);
    if (method === 'DELETE' && p === '/api/doc') return writeDoc(env, me, body, true);
    return fail(404, 'Not found.');
  } catch (e) {
    await logErr(env, 'api ' + p, e && (e.stack || e.message));
    return fail(500, 'Something went wrong. Please try again.');
  }
}
