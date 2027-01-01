import { createHash } from 'node:crypto';
// Tests for the website API: email sign-in, sessions, access rules, sync and uploads.
// Run: node --test sidequest/server/web-api.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { openLocal } from './d1-local.mjs';
import { sync, SOC_TT, SOC_STEPS_PER_TICK, r2Delete, AI_PEND, YT_QUOTA_MSG, socRetry, socNextFree, ytChannels, cleanStory, liText, secCount, autoDraw, scanEmail, secEvent, secSweep, secSelfCheck, SEC_SWEEP_MS, handleApi, anClean, anPrivate, allowed, fromTicketmaster, fromSkiddle, countVisit, extendPaid, hashtags, ytTags, capTags, ageFrom, scanText, scanImage, scanDoc, stripJpegMeta, remindSweep, insightsSweep, isoWeek, netSites, NET_DEFAULT, socialSweep, socCheck, SOC_IG, SOC_FB, SOC_FBM, leadSweep, LI_UPLOAD_URL , CHAT_LIMITS, CHAT_OFF, CHAT_MODEL, chatPick, chatWords, chatNet } from './web-api.js';

const ORIGIN = 'https://themagpyemap.co.uk';
// the smallest bytes that look like a real JPEG: start marker, one header block, then the picture data
const JPG = [0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9];
function setup() {
  const env = { DB: openLocal(':memory:', ['./schema-web.sql']), RESEND_API_KEY: 'test', OWNER_EMAILS: 'boss@example.org' };
  const mail = [];
  globalThis.fetch = async (url, opt) => { mail.push(JSON.parse(opt.body)); return new Response('{}', { status: 200 }); };
  const call = async (method, p, { body, cookie, headers = {} } = {}) => {
    const h = { 'x-magpye': '1', origin: ORIGIN, ...headers };
    if (cookie) h.cookie = cookie;
    if (body !== undefined && !(body instanceof Uint8Array)) h['content-type'] = 'application/json';
    const r = await handleApi(new Request(ORIGIN + p, { method, headers: h, body: body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body) }), env);
    const text = await r.text();
    let j = null; try { j = JSON.parse(text); } catch {}
    return { status: r.status, j, r, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const signIn = async email => {
    await call('POST', '/api/auth/start', { body: { email } });
    const code = mail.at(-1).subject.slice(0, 6);
    return (await call('POST', '/api/auth/verify', { body: { email, code } })).cookie;
  };
  return { env, mail, call, signIn };
}

test('sign-in by code creates a session and /api/me knows who you are', async () => {
  const { call, mail } = setup();
  assert.equal((await call('GET', '/api/me')).j.signedIn, false);
  const s = await call('POST', '/api/auth/start', { body: { email: 'Sam@Example.org' } });
  assert.equal(s.status, 200);
  assert.equal(mail.length, 1);
  assert.deepEqual(mail[0].to, ['sam@example.org']);
  const code = mail[0].subject.slice(0, 6);
  assert.match(code, /^\d{6}$/);
  const v = await call('POST', '/api/auth/verify', { body: { email: 'sam@example.org', code } });
  assert.equal(v.status, 200);
  assert.match(v.r.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
  const me = await call('GET', '/api/me', { cookie: v.cookie });
  assert.equal(me.j.signedIn, true);
  assert.equal(me.j.email, 'sam@example.org');
  assert.equal(me.j.admin, false);
});

test('a wrong code is refused and five wrong tries lock the code', async () => {
  const { call, mail } = setup();
  await call('POST', '/api/auth/start', { body: { email: 'a@example.org' } });
  const code = mail[0].subject.slice(0, 6), wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/api/auth/verify', { body: { email: 'a@example.org', code: wrong } })).status, 400);
  const late = await call('POST', '/api/auth/verify', { body: { email: 'a@example.org', code } });
  assert.equal(late.status, 400);
  assert.match(late.j.error, /expired/);
});

test('the one-tap link signs in once, then stops working', async () => {
  const { call, mail } = setup();
  await call('POST', '/api/auth/start', { body: { email: 'b@example.org' } });
  const link = new URL(mail[0].text.match(/https:\S+/)[0]);
  const first = await call('GET', link.pathname + link.search);
  assert.equal(first.status, 302);
  assert.equal(first.r.headers.get('location'), '/#me');
  assert.match(first.cookie, /^__Host-mm_sid=/);
  const again = await call('GET', link.pathname + link.search);
  assert.equal(again.r.headers.get('location'), '/#signin-expired');
});

test('sign-in emails are rate limited per address', async () => {
  const { call } = setup();
  for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/api/auth/start', { body: { email: 'c@example.org' } })).status, 200);
  assert.equal((await call('POST', '/api/auth/start', { body: { email: 'c@example.org' } })).status, 429);
});

test('without the email key, sign-in says it is not switched on yet', async () => {
  const { env, call } = setup();
  delete env.RESEND_API_KEY;
  const r = await call('POST', '/api/auth/start', { body: { email: 'd@example.org' } });
  assert.equal(r.status, 503);
});

test('if the email service refuses, the message says so with its code', async () => {
  const { call } = setup();
  globalThis.fetch = async () => new Response('{"message":"nope"}', { status: 403 });
  const r = await call('POST', '/api/auth/start', { body: { email: 'f@example.org' } });
  assert.equal(r.status, 502);
  assert.match(r.j.error, /code 403/);
});

test('requests from other sites are refused', async () => {
  const { call } = setup();
  assert.equal((await call('POST', '/api/auth/start', { body: { email: 'e@example.org' }, headers: { 'x-magpye': '' } })).status, 403);
  assert.equal((await call('POST', '/api/auth/start', { body: { email: 'e@example.org' }, headers: { origin: 'https://evil.example' } })).status, 403);
});

test('access rules: own docs, admin-only docs and public docs', () => {
  const user = { id: 'u1', owner: false, admin: false }, admin = { id: 'a1', owner: false, admin: true }, owner = { id: 'o1', owner: true, admin: true };
  assert.equal(allowed('board/u1', 'write', user), true);
  // prospect and sales tracker: staff only, even for a member whose id matches the deal id
  assert.equal(allowed('deal/u1', 'read', user), false);
  assert.equal(allowed('deal/u1', 'write', user), false);
  assert.equal(allowed('deal/d1', 'read', null), false);
  assert.equal(allowed('deal/d1', 'read', admin), true);
  assert.equal(allowed('deal/d1', 'write', admin), true);
  assert.equal(allowed('board/u2', 'write', user), false);
  assert.equal(allowed('board/u2', 'read', null), true);
  assert.equal(allowed('memb/u1', 'read', user), true);
  assert.equal(allowed('memb/u1', 'write', user), false);
  // member profiles: a member can send their own for checking, but only staff can make it public
  assert.equal(allowed('pq/u1', 'write', user), true);
  assert.equal(allowed('pq/u2', 'write', user), false);
  assert.equal(allowed('pq/u2', 'read', user), false);
  assert.equal(allowed('pubp/u1', 'write', user), false);
  assert.equal(allowed('pubp/u1', 'read', null), true);
  assert.equal(allowed('xplus/u1', 'read', user), true);
  assert.equal(allowed('xplus/u1', 'write', user), false);
  assert.equal(allowed('xp/u1', 'write', user), true);
  assert.equal(allowed('xp/u2', 'read', user), false);
  assert.equal(allowed('xpset/gem', 'write', user), false);
  assert.equal(allowed('memb/u1', 'write', admin), true);
  assert.equal(allowed('flags/u2', 'read', user), false);
  assert.equal(allowed('staff/a1', 'write', admin), true);
  assert.equal(allowed('staff/u1', 'write', admin), false);
  assert.equal(allowed('staff/u1', 'write', owner), true);
  assert.equal(allowed('staff/u1', 'write', user), false);
  assert.equal(allowed('prof/u9', 'read', admin), false);
  assert.equal(allowed('prof/u9', 'read', owner), true);
  // messages: the team writes to a member; the member replies in their own thread
  assert.equal(allowed('msgs/u1', 'read', user), true);
  assert.equal(allowed('msgs/u1', 'write', user), false);
  assert.equal(allowed('msgs/u1', 'write', admin), true);
  assert.equal(allowed('reply/u1', 'write', user), true);
  assert.equal(allowed('reply/u2', 'write', user), false);
  assert.equal(allowed('reply/u2', 'read', user), false);
  assert.equal(allowed('reply/u2', 'read', admin), true);
  assert.equal(allowed('nope/x', 'read', owner), false);
  assert.equal(allowed('board/../x', 'read', owner), false);
});

test('writes, deletes and sync respect who can see what', async () => {
  const { call, signIn } = setup();
  const sam = await signIn('sam@example.org'), boss = await signIn('boss@example.org');
  const samId = (await call('GET', '/api/me', { cookie: sam })).j.id;
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'board/' + samId, d: { pts: 10 } } })).status, 200);
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'memb/' + samId, d: { on: true } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'stats/' + samId, d: { v: [1] } } })).status, 200);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'memb/' + samId, d: { on: true } } })).status, 200);
  assert.equal((await call('PUT', '/api/doc', { body: { p: 'board/x', d: {} } })).status, 401);

  const guest = (await call('GET', '/api/sync?since=0')).j.docs.map(d => d.p);
  assert.ok(guest.includes('board/' + samId));
  assert.ok(!guest.includes('stats/' + samId));
  const own = (await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs.map(d => d.p);
  assert.ok(own.includes('stats/' + samId) && own.includes('memb/' + samId));
  const all = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.map(d => d.p);
  assert.ok(all.includes('stats/' + samId));

  const t = (await call('GET', '/api/sync?since=0', { cookie: sam })).j.now;
  assert.equal((await call('DELETE', '/api/doc', { cookie: sam, body: { p: 'board/' + samId } })).status, 200);
  const later = (await call('GET', '/api/sync?since=' + (t - 1), { cookie: sam })).j.docs;
  assert.deepEqual(later.find(d => d.p === 'board/' + samId).d, null);
});

test('an owner can make someone a moderator, who then gets admin access', async () => {
  const { call, signIn } = setup();
  const mod = await signIn('mod@example.org'), boss = await signIn('boss@example.org');
  const modId = (await call('GET', '/api/me', { cookie: mod })).j.id;
  assert.equal((await call('GET', '/api/me', { cookie: mod })).j.admin, false);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'staff/' + modId, d: { role: 'moderator' } } })).status, 200);
  assert.equal((await call('GET', '/api/me', { cookie: mod })).j.admin, true);
  assert.equal((await call('GET', '/api/me', { cookie: mod })).j.owner, false);
});

test('photo upload stores the image and serves it back', async () => {
  const { call, signIn } = setup();
  const sam = await signIn('sam@example.org');
  const img = new Uint8Array(JPG);
  assert.equal((await call('POST', '/api/file', { body: img, headers: { 'content-type': 'image/jpeg' } })).status, 401);
  const up = await call('POST', '/api/file', { cookie: sam, body: img, headers: { 'content-type': 'image/jpeg' } });
  assert.equal(up.status, 200);
  const got = await call('GET', up.j.url);
  assert.equal(got.status, 200);
  assert.equal(got.r.headers.get('content-type'), 'image/jpeg');
  const bad = await call('POST', '/api/file', { cookie: sam, body: img, headers: { 'content-type': 'text/html' } });
  assert.equal(bad.status, 415);
});

test('sign out ends the session', async () => {
  const { call, signIn } = setup();
  const sam = await signIn('sam@example.org');
  await call('POST', '/api/auth/logout', { cookie: sam });
  assert.equal((await call('GET', '/api/me', { cookie: sam })).j.signedIn, false);
});

test('events: no keys gives an empty list; bad places are refused', async () => {
  const { call } = setup();
  const r = await call('GET', '/api/events?lat=53.54&lng=-2.63');
  assert.equal(r.status, 200); assert.deepEqual(r.j.events, []);
  assert.equal((await call('GET', '/api/events?lat=48.85&lng=2.35')).status, 400);
  assert.equal((await call('GET', '/api/events')).status, 400);
});

test('events: listings from both feeds are merged, cleaned, sorted and cached', async () => {
  const { env, call } = setup();
  env.TICKETMASTER_KEY = 'tm'; env.SKIDDLE_KEY = 'sk';
  const y = new Date().getFullYear() + 1, hits = [];
  globalThis.fetch = async u => { hits.push(String(u));
    if (String(u).includes('ticketmaster')) return new Response(JSON.stringify({ _embedded: { events: [{ name: 'Big Gig', url: 'https://tm.example/1', dates: { start: { localDate: y + '-03-02', localTime: '19:30:00' } }, _embedded: { venues: [{ name: 'Arena', city: { name: 'Wigan' } }] } }, { name: 'Bad link', url: 'javascript:alert(1)', dates: { start: { localDate: y + '-01-01' } } }] } }));
    return new Response(JSON.stringify({ results: [{ eventname: 'Club <b>Night</b>', link: 'https://sk.example/2', date: y + '-02-01', venue: { name: 'The Venue', town: 'Wigan' } }, { eventname: 'Old', link: 'https://sk.example/3', date: '2001-01-01' }] }));
  };
  const r = await call('GET', '/api/events?lat=53.5449&lng=-2.6321');
  assert.equal(r.status, 200);
  assert.deepEqual(r.j.events.map(e => e.title), ['Club <b>Night</b>', 'Big Gig']);
  assert.equal(r.j.events[1].where, 'Arena, Wigan'); assert.equal(r.j.events[1].time, '19:30');
  assert.equal(hits.length, 2);
  await call('GET', '/api/events?lat=53.54&lng=-2.63');
  assert.equal(hits.length, 2, 'second ask is served from the cache');
});

test('events: a feed that fails is logged and the other still shows', async () => {
  const { env, call } = setup();
  env.TICKETMASTER_KEY = 'tm'; env.SKIDDLE_KEY = 'sk';
  const y = new Date().getFullYear() + 1;
  globalThis.fetch = async u => String(u).includes('ticketmaster') ? new Response('no', { status: 500 }) : new Response(JSON.stringify({ results: [{ eventname: 'Quiz', link: 'https://sk.example/q', date: y + '-05-05' }] }));
  const r = await call('GET', '/api/events?lat=53.54&lng=-2.63');
  assert.deepEqual(r.j.events.map(e => e.title), ['Quiz']);
  const log = await env.DB.prepare("SELECT where_ FROM error_log").all();
  assert.equal(log.results[0].where_, 'events-Ticketmaster');
});

test('events: feed mappers ignore missing fields', () => {
  assert.deepEqual(fromTicketmaster({}), []); assert.deepEqual(fromSkiddle(null), []);
  assert.equal(fromSkiddle({ results: [{}] })[0].title, '');
});

test('feeds: a known calendar is passed through; anything else is refused', async () => {
  const { env, call } = setup(); const asked = [];
  globalThis.fetch = async u => { asked.push(String(u)); return new Response('BEGIN:VCALENDAR\r\nEND:VCALENDAR', { status: 200 }); };
  const r = await call('GET', '/api/feed/wigan-libraries');
  assert.equal(r.status, 200); assert.match(r.r.headers.get('content-type'), /text\/calendar/);
  assert.match(asked[0], /^https:\/\/calendar\.google\.com\/calendar\/ical\//);
  assert.equal((await call('GET', '/api/feed/constructor')).status, 404);
  assert.equal((await call('GET', '/api/feed/https%3A%2F%2Fevil.example')).status, 404);
  globalThis.fetch = async () => new Response('nope', { status: 500 });
  assert.equal((await call('GET', '/api/feed/wigan-libraries')).status, 502);
  assert.equal(asked.length, 1);
  assert.ok((await env.DB.prepare('SELECT where_ FROM error_log').all()).results.some(x => x.where_ === 'feed-wigan-libraries'));
});

test('staff notes: admins and moderators only; members never see them', () => {
  const user = { id: 'u1', owner: false, admin: false }, mod = { id: 'm1', owner: false, admin: true };
  assert.equal(allowed('notes/u1', 'read', user), false);
  assert.equal(allowed('notes/u1', 'write', user), false);
  assert.equal(allowed('notes/u1', 'read', mod), true);
  assert.equal(allowed('notes/u1', 'write', mod), true);
});

test('trusted posting: only the main admin grants it; a trusted member\'s own photo goes live, others still wait', async () => {
  const { call, signIn } = setup();
  const boss = await signIn('boss@example.org'), sam = await signIn('sam@example.org');
  const samId = (await call('GET', '/api/me', { cookie: sam })).j.id;
  const sub = (k, extra = {}) => ({ k, kind: 'memory', place: 'pier', title: 'Old pier ' + k, story: 'Grandad', name: 'Sam Smith', email: 'sam@example.org', age: '16', img: '/api/file/fabcdefghijkl', more: [], t: 1, ...extra });
  await call('PUT', '/api/doc', { cookie: sam, body: { p: 'inbox/' + samId, d: { subs: [sub('a1'), sub('a2', { kind: 'comp' }), sub('a3', { age: 'u16' }), sub('a4', { newPlace: { name: 'x' } })] } } });
  // not trusted yet
  assert.equal((await call('POST', '/api/publish', { cookie: sam, body: { k: 'a1' } })).status, 403);
  // a member can't make themselves trusted
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'trust/' + samId, d: { on: true } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'trust/' + samId, d: { on: true, t: 1 } } })).status, 200);
  const ok = await call('POST', '/api/publish', { cookie: sam, body: { k: 'a1', lat: 53.54, lng: -2.63 } });
  assert.equal(ok.status, 200);
  const docs = (await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs;
  const post = docs.find(d => d.p === 'posts/a1').d, rev = docs.find(d => d.p === 'reviews/a1').d;
  assert.equal(rev.status, 'approved'); assert.equal(rev.auto, true);
  assert.equal(post.by, 'Sam'); assert.equal(post.lat, 53.54);
  assert.ok(!JSON.stringify(post).includes('example.org'), 'no email in the public post');
  // twice, or other kinds, or under 16, or a new place: refused
  assert.equal((await call('POST', '/api/publish', { cookie: sam, body: { k: 'a1' } })).status, 409);
  for (const k of ['a2', 'a3', 'a4']) assert.equal((await call('POST', '/api/publish', { cookie: sam, body: { k } })).status, 403, k);
  assert.equal((await call('POST', '/api/publish', { cookie: sam, body: { k: 'nope' } })).status, 404);
  // suspended: refused
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'susp/' + samId, d: { on: true } } });
  await call('PUT', '/api/doc', { cookie: sam, body: { p: 'inbox/' + samId, d: { subs: [sub('a5')] } } });
  assert.equal((await call('POST', '/api/publish', { cookie: sam, body: { k: 'a5' } })).status, 403);
});

test('hidden layers: only staff and members the main admin approves get them; the main admin decides', async () => {
  const { call, signIn, env } = setup();
  const boss = await signIn('boss@example.org'), sam = await signIn('sam@example.org'), mo = await signIn('mo@example.org');
  const id = async c => (await call('GET', '/api/me', { cookie: c })).j.id;
  const samId = await id(sam), moId = await id(mo);
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'staff/' + moId, d: { role: 'moderator' } } });
  assert.equal((await call('PUT', '/api/doc', { cookie: mo, body: { p: 'hlay/l1', d: { name: 'Private sites' } } })).status, 200);
  assert.equal((await call('PUT', '/api/doc', { cookie: mo, body: { p: 'hpois/p1', d: { name: 'Shelter', layer: 'l1', lat: 53.5, lng: -2.6 } } })).status, 200);
  const sees = async c => (await call('GET', '/api/sync?since=0', { cookie: c })).j.docs.some(d => d.p === 'hpois/p1');
  assert.equal(await sees(sam), false);
  assert.equal(await sees(null), false);
  // a member asks; they can't approve themselves; a moderator can't approve
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'haccreq/' + samId, d: { why: 'walks' } } })).status, 200);
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'hacc/' + samId, d: { on: true } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: mo, body: { p: 'hacc/' + samId, d: { on: true } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'hacc/' + samId, d: { on: true } } })).status, 200);
  assert.equal(await sees(sam), true);
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'hpois/p2', d: { name: 'x' } } })).status, 403, 'approved members read only');
  // suspended: access stops
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'susp/' + samId, d: { on: true } } });
  assert.equal(await sees(sam), false);
  // moderators can't approve or take down posts: only the main admin
  assert.equal((await call('PUT', '/api/doc', { cookie: mo, body: { p: 'reviews/k1', d: { status: 'approved' } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: mo, body: { p: 'posts/k1', d: { title: 'x' } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: mo, body: { p: 'recs/k1', d: { v: 'ok' } } })).status, 200);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'reviews/k1', d: { status: 'approved' } } })).status, 200);
});

test('social links count one visit per code and day, skip robots, and only staff can read the counts', async () => {
  const { env, call, signIn } = setup();
  const go = (q, ua = 'Mozilla/5.0 (iPhone) Instagram 300') => countVisit(new Request(ORIGIN + '/places/mesnes-park/' + q, { headers: { 'user-agent': ua, 'cf-connecting-ip': '1.2.3.4' } }), env, new URL(ORIGIN + '/places/mesnes-park/' + q));
  const r = await go('?s=p05');
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), '/places/mesnes-park/');
  await go('?s=p05&x=1');
  await go('?s=p05', 'facebookexternalhit/1.1');
  assert.equal(await go('?s=bad code!'), null);
  assert.equal(await go(''), null);
  assert.equal((await call('GET', '/api/visits')).status, 403);
  const member = await signIn('someone@example.org');
  assert.equal((await call('GET', '/api/visits', { cookie: member })).status, 403);
  const boss = await signIn('boss@example.org');
  const v = (await call('GET', '/api/visits', { cookie: boss })).j.visits;
  assert.equal(v.length, 1);
  assert.equal(v[0].code, 'p05');
  assert.equal(v[0].n, 2);
});

test('a video stored in numbered pieces is served whole', async () => {
  const { env, call } = setup();
  const ins = (id, type, bytes) => env.DB.prepare("INSERT INTO files(id,owner,type,data,created_at) VALUES(?1,'social',?2,?3,1)").bind(id, type, new Uint8Array(bytes)).run();
  await ins('fwk1p99reel', 'video/mp4', [1, 2]);
  await ins('fwk1p99reel.002', 'video/mp4', [5]);
  await ins('fwk1p99reel.001', 'video/mp4', [3, 4]);
  await ins('fwk1p99reelx', 'video/mp4', [9]);
  const r = await handleApi(new Request(ORIGIN + '/api/file/fwk1p99reel'), env);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'video/mp4');
  assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [1, 2, 3, 4, 5]);
  assert.equal((await call('GET', '/api/file/fwk1p99reel.001')).status, 404);
});

test('staff can upload a video in pieces; members cannot', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), sam = await signIn('sam@example.org');
  const vid = { 'content-type': 'video/mp4' };
  assert.equal((await call('POST', '/api/file', { cookie: sam, body: new Uint8Array([1, 2]), headers: vid })).status, 415);
  const first = await call('POST', '/api/file', { cookie: boss, body: new Uint8Array([1, 2]), headers: vid });
  assert.equal(first.status, 200);
  const more = { ...vid, 'x-file-id': first.j.id };
  assert.equal((await call('POST', '/api/file', { cookie: boss, body: new Uint8Array([3, 4]), headers: { ...more, 'x-part': '1' } })).status, 200);
  assert.equal((await call('POST', '/api/file', { cookie: boss, body: new Uint8Array([5]), headers: { ...more, 'x-part': '2' } })).status, 200);
  assert.equal((await call('POST', '/api/file', { cookie: boss, body: new Uint8Array([9]), headers: { ...more, 'x-part': '30' } })).status, 400);
  assert.equal((await call('POST', '/api/file', { cookie: boss, body: new Uint8Array([9]), headers: { ...vid, 'x-file-id': 'fnothereatall', 'x-part': '1' } })).status, 404);
  const got = await handleApi(new Request(ORIGIN + first.j.url), env);
  assert.equal(got.headers.get('content-type'), 'video/mp4');
  assert.deepEqual([...new Uint8Array(await got.arrayBuffer())], [1, 2, 3, 4, 5]);
});

// ---------- Stripe webhook: adventure passes and business listings ----------
async function stripeCall(env, event, secret = 'whsec_test', t = Math.floor(Date.now() / 1000)) {
  const raw = JSON.stringify(event), k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(t + '.' + raw)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const r = await handleApi(new Request(ORIGIN + '/api/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${sig}`, 'content-type': 'application/json' }, body: raw }), env);
  return { status: r.status, j: await r.json() };
}
const doc = async (env, p) => { const r = await env.DB.prepare('SELECT data FROM docs WHERE path=?1 AND del=0').bind(p).first(); return r ? JSON.parse(r.data) : null; };
const put = (env, p, d) => env.DB.prepare('INSERT INTO docs(path,coll,data,t) VALUES(?1,?2,?3,?4)').bind(p, p.split('/')[0], JSON.stringify(d), Date.now()).run();
const paid = (id, ref, pence, extra = {}) => ({ id, type: 'checkout.session.completed', data: { object: { id: 'cs_' + id, payment_status: 'paid', client_reference_id: ref, amount_total: pence, ...extra } } });

test('webhook refuses when payments are off or the signature is wrong', async () => {
  const { env } = setup();
  assert.equal((await stripeCall(env, paid('evt_a1', 'x', 1))).status, 503);
  env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  assert.equal((await stripeCall(env, paid('evt_a1', 'x', 1), 'whsec_wrong')).status, 400);
  assert.equal((await stripeCall(env, paid('evt_a1', 'x', 1), 'whsec_test', Math.floor(Date.now() / 1000) - 3600)).status, 400);
});

test('a paid pass unlocks once, and never for less than its price', async () => {
  const { env, call, signIn } = setup();
  env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  const c = await signIn('walker@example.org'), me = (await call('GET', '/api/me', { cookie: c })).j.id;
  await put(env, 'passes/pits', { name: 'Pit Heritage Trail', pence: 300, stops: ['astley'] });
  assert.equal((await stripeCall(env, paid('evt_p0', me + '.p.pits', 100))).j.result, 'paid less than the pass price');
  assert.equal(await doc(env, 'pown/' + me), null);
  assert.equal((await stripeCall(env, paid('evt_p1', me + '.p.pits', 300))).j.result, 'pass pits');
  assert.equal((await stripeCall(env, paid('evt_p1', me + '.p.pits', 300))).j.duplicate, true);
  assert.equal((await stripeCall(env, paid('evt_p2', me + '.p.pits', 300))).j.result, 'already owned pits');
  assert.deepEqual((await doc(env, 'pown/' + me)).list.map(x => x.id), ['pits']);
  assert.equal((await stripeCall(env, paid('evt_p3', 'unobody.p.pits', 300))).j.result, 'unknown member or pass');
  // members can read their own passes but can't give themselves one
  assert.equal((await call('PUT', '/api/doc', { cookie: c, body: { p: 'pown/' + me, d: { list: [{ id: 'free' }] } } })).status, 403);
  assert.ok((await call('GET', '/api/sync?since=0', { cookie: c })).j.docs.some(d => d.p === 'pown/' + me));
});

test('every confirmed payment gets a code in the member\'s history and the payment log', async () => {
  const { env, call, signIn } = setup();
  env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  const c = await signIn('buyer@example.org'), me = (await call('GET', '/api/me', { cookie: c })).j.id;
  await put(env, 'passes/pits', { name: 'Pit Heritage Trail', pence: 300, stops: ['astley'] });
  await stripeCall(env, paid('evt_r1', me + '.p.pits', 300));
  const jr = await stripeCall(env, paid('evt_r2', 'jcert-pye-m1abc', 3499, { customer_details: { email: 'Buyer@example.org' } }));
  assert.equal(jr.j.result, 'paid job cs_evt_r2');
  const list = (await doc(env, 'rcpt/' + me)).list;
  assert.equal(list.length, 2);
  for (const x of list) assert.match(x.code, /^MAG-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.notEqual(list[0].code, list[1].code);
  assert.deepEqual(list.map(x => x.item), ['Surname certificate', 'Explorer pass']);
  // the same code is on the paid job and in the payment log, so staff can check it
  assert.equal((await doc(env, 'pjob/cs_evt_r2')).code, list[0].code);
  assert.equal((await doc(env, 'payev/evt_r2')).code, list[0].code);
  // a failed payment gets no code
  await stripeCall(env, paid('evt_r3', me + '.p.pits', 100));
  assert.equal((await doc(env, 'payev/evt_r3')).code, '');
  assert.equal((await doc(env, 'rcpt/' + me)).list.length, 2);
  // members can read their own history but can't write a code into it
  assert.ok((await call('GET', '/api/sync?since=0', { cookie: c })).j.docs.some(d => d.p === 'rcpt/' + me));
  assert.equal((await call('PUT', '/api/doc', { cookie: c, body: { p: 'rcpt/' + me, d: { list: [{ code: 'MAG-FAKE-FAKE' }] } } })).status, 403);
  const other = await signIn('nosy@example.org');
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: other })).j.docs.some(d => d.p === 'rcpt/' + me));
});

test('a paid listing goes live, and monthly renewals extend it', async () => {
  const { env } = setup();
  env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  await put(env, 'biz/bcafe1', { name: 'Pier Café', hidden: false, paidUntil: '' });
  const r = await stripeCall(env, paid('evt_b1', 'bcafe1', 1000, { subscription: 'sub_abc123' }));
  assert.equal(r.j.result, 'listing bcafe1 +1 month');
  const b = await doc(env, 'biz/bcafe1');
  assert.equal(b.sub, 'sub_abc123');
  assert.ok(b.paidUntil > new Date().toISOString().slice(0, 10));
  const renew = { id: 'evt_b2', type: 'invoice.paid', data: { object: { billing_reason: 'subscription_cycle', subscription: 'sub_abc123', amount_paid: 1000 } } };
  assert.equal((await stripeCall(env, renew)).j.result, 'listing bcafe1 +1 month');
  assert.ok((await doc(env, 'biz/bcafe1')).paidUntil > b.paidUntil);
  assert.equal((await stripeCall(env, paid('evt_b3', 'bcafe1', 10000))).j.result, 'listing bcafe1 +1 year');
  // newer Stripe API versions put the invoice's subscription under parent.subscription_details
  const renew2 = { id: 'evt_b4', type: 'invoice.paid', data: { object: { billing_reason: 'subscription_cycle', amount_paid: 1000, parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_abc123' } } } } };
  assert.equal((await stripeCall(env, renew2)).j.result, 'listing bcafe1 +1 month');
});

test('extendPaid adds from the paid-until date, or from today once it has run out', () => {
  assert.equal(extendPaid('2027-01-10', 'month', '2026-12-05'), '2027-02-10');
  assert.equal(extendPaid('2026-11-01', 'year', '2026-12-05'), '2027-12-05');
  assert.equal(extendPaid('', 'month', '2026-12-05'), '2027-01-05');
});

test('news feed: only people 16+ can read, post and comment; authors and admins can remove', async () => {
  const { call, signIn } = setup();
  const sam = await signIn('sam@example.org'), kid = await signIn('kid@example.org'), ann = await signIn('ann@example.org'), boss = await signIn('boss@example.org');
  const id = async c => (await call('GET', '/api/me', { cookie: c })).j.id;
  const samId = await id(sam), kidId = await id(kid), annId = await id(ann);
  await call('PUT', '/api/doc', { cookie: sam, body: { p: 'mem/' + samId, d: { age: '16' } } });
  await call('PUT', '/api/doc', { cookie: sam, body: { p: 'prof/' + samId, d: { first: 'Sam', name: 'Sam Smith', dob: '1990-02-03' } } });
  await call('PUT', '/api/doc', { cookie: kid, body: { p: 'mem/' + kidId, d: { age: 'u16' } } });
  // says 16+ but the date of birth says otherwise
  await call('PUT', '/api/doc', { cookie: ann, body: { p: 'mem/' + annId, d: { age: '16' } } });
  await call('PUT', '/api/doc', { cookie: ann, body: { p: 'prof/' + annId, d: { first: 'Ann', dob: new Date().getUTCFullYear() - 12 + '-01-01' } } });

  assert.equal((await call('POST', '/api/news/post', { body: { text: 'hi' } })).status, 401);
  assert.equal((await call('POST', '/api/news/post', { cookie: kid, body: { text: 'hi' } })).status, 403);
  assert.equal((await call('POST', '/api/news/post', { cookie: ann, body: { text: 'hi' } })).status, 403);
  assert.equal((await call('POST', '/api/news/post', { cookie: sam, body: { text: '' } })).status, 400);
  assert.equal((await call('POST', '/api/news/post', { cookie: sam, body: { text: 'x'.repeat(1001) } })).status, 400);
  assert.equal((await call('POST', '/api/news/post', { cookie: sam, body: { imgs: ['https://evil.example/a.jpg'] } })).status, 400);

  const img = new Uint8Array(JPG);
  const mine = (await call('POST', '/api/file', { cookie: sam, body: img, headers: { 'content-type': 'image/jpeg' } })).j.url;
  const theirs = (await call('POST', '/api/file', { cookie: kid, body: img, headers: { 'content-type': 'image/jpeg' } })).j.url;
  assert.equal((await call('POST', '/api/news/post', { cookie: sam, body: { text: 'a', imgs: [theirs] } })).status, 403);
  assert.equal((await call('POST', '/api/news/post', { cookie: sam, body: { text: 'a', imgs: [mine, mine, mine, mine, mine] } })).status, 400);

  // the first posts wait for an admin; other members can't see them
  const r = await call('POST', '/api/news/post', { cookie: sam, body: { kind: 'day', text: 'Lovely walk at the #WiganPier today #Canal #canal', imgs: [mine], uid: 'someoneelse' } });
  assert.equal(r.status, 200);
  assert.equal(r.j.pending, true);
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs.some(d => d.p === 'news/' + r.j.id));
  assert.equal((await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs.find(d => d.p === 'newsq/' + samId).d.subs.length, 1);
  assert.equal((await call('POST', '/api/news/review', { cookie: sam, body: { uid: samId, k: r.j.id, ok: true } })).status, 403);
  const rv = await call('POST', '/api/news/review', { cookie: boss, body: { uid: samId, k: r.j.id, ok: true } });
  assert.equal(rv.status, 200);
  assert.equal(rv.j.trusted, false);
  // turned down: never appears
  const no = await call('POST', '/api/news/post', { cookie: sam, body: { text: 'Not this one' } });
  assert.equal((await call('POST', '/api/news/review', { cookie: boss, body: { uid: samId, k: no.j.id, ok: false } })).status, 200);
  assert.equal((await call('POST', '/api/news/review', { cookie: boss, body: { uid: samId, k: no.j.id, ok: true } })).status, 404);
  // second approved post: the member becomes trusted, and the next post goes live straight away
  const two = await call('POST', '/api/news/post', { cookie: sam, body: { text: 'Second #hello' } });
  assert.equal((await call('POST', '/api/news/review', { cookie: boss, body: { uid: samId, k: two.j.id, ok: true } })).j.trusted, true);
  const live = await call('POST', '/api/news/post', { cookie: sam, body: { text: 'Now live' } });
  assert.equal(live.j.pending, undefined);
  assert.ok((await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs.some(d => d.p === 'news/' + live.j.id && d.d));
  const post = (await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs.find(d => d.p === 'news/' + r.j.id).d;
  assert.equal(post.uid, samId);
  assert.equal(post.by, 'Sam');
  assert.equal(post.kind, 'day');
  assert.deepEqual(post.tags, ['wiganpier', 'canal']);
  assert.deepEqual(post.imgs, [mine]);

  // under 16s, people not signed in and the 12-year-old never get the feed
  for (const c of [kid, ann, undefined]) assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: c })).j.docs.some(d => d.p.startsWith('news/')));
  // writing straight to the collection is refused for members
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'news/nfake1', d: { uid: kidId, text: 'x' } } })).status, 403);

  const c = await call('POST', '/api/news/comment', { cookie: sam, body: { post: r.j.id, text: 'Gorgeous!' } });
  assert.equal(c.status, 200);
  assert.equal((await call('POST', '/api/news/comment', { cookie: kid, body: { post: r.j.id, text: 'hi' } })).status, 403);
  assert.equal((await call('POST', '/api/news/comment', { cookie: sam, body: { post: 'nmissing1', text: 'hi' } })).status, 404);

  // a suspended member can't post
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'susp/' + samId, d: { on: true } } });
  assert.equal((await call('POST', '/api/news/post', { cookie: sam, body: { text: 'again' } })).status, 403);
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'susp/' + samId, d: { on: false } } });

  // only the author or an admin can remove
  assert.equal((await call('POST', '/api/news/delete', { cookie: kid, body: { p: 'news/' + r.j.id } })).status, 403);
  assert.equal((await call('POST', '/api/news/delete', { cookie: sam, body: { p: 'ncom/' + c.j.id } })).status, 200);
  assert.equal((await call('POST', '/api/news/delete', { cookie: boss, body: { p: 'news/' + r.j.id } })).status, 200);
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs.some(d => d.p === 'news/' + r.j.id && d.d));
});

test('news feed: posts, their photos and comments are deleted after 7 days', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org');
  const img = new Uint8Array(JPG);
  const url = (await call('POST', '/api/file', { cookie: boss, body: img, headers: { 'content-type': 'image/jpeg' } })).j.url;
  const old = await call('POST', '/api/news/post', { cookie: boss, body: { text: 'old', imgs: [url] } });
  await call('POST', '/api/news/comment', { cookie: boss, body: { post: old.j.id, text: 'old comment' } });
  const fresh = await call('POST', '/api/news/post', { cookie: boss, body: { text: 'fresh' } });
  const { newsCleanup } = await import('./web-api.js');
  const r = await newsCleanup(env, Date.now() + 7 * 864e5 - 1000);
  assert.deepEqual(r, { posts: 0, files: 0 });
  // move the first post back 8 days
  await env.DB.prepare("UPDATE docs SET data=json_set(data,'$.t',?1) WHERE path=?2").bind(Date.now() - 8 * 864e5, 'news/' + old.j.id).run();
  assert.deepEqual(await newsCleanup(env), { posts: 1, files: 1 });
  const docs = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs;
  assert.equal(docs.find(d => d.p === 'news/' + old.j.id).d, null);
  assert.ok(!docs.some(d => d.p.startsWith('ncom/') && d.d));
  assert.ok(docs.find(d => d.p === 'news/' + fresh.j.id).d);
  assert.equal((await call('GET', url)).status, 404);
  // an admin can keep a post longer, or for good
  const kept = await call('POST', '/api/news/post', { cookie: boss, body: { text: 'kept a month' } });
  const ever = await call('POST', '/api/news/post', { cookie: boss, body: { text: 'kept for good' } });
  const all = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs;
  const doc = k => all.find(d => d.p === 'news/' + k).d;
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'news/' + kept.j.id, d: { ...doc(kept.j.id), until: Date.now() + 37 * 864e5 } } });
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'news/' + ever.j.id, d: { ...doc(ever.j.id), forever: true } } });
  assert.deepEqual(await newsCleanup(env, Date.now() + 20 * 864e5), { posts: 1, files: 0 });
  assert.deepEqual(await newsCleanup(env, Date.now() + 40 * 864e5), { posts: 1, files: 0 });
  assert.deepEqual(await newsCleanup(env, Date.now() + 4000 * 864e5), { posts: 0, files: 0 });
});

test('news feed helpers: hashtags and age from date of birth', () => {
  assert.deepEqual(hashtags('#One two #one #Three_3 # #x'), ['one', 'three_3']);
  const now = new Date(Date.UTC(2026, 11, 5));
  assert.equal(ageFrom('2010-12-05', now), 16);
  assert.equal(ageFrom('2010-12-06', now), 15);
  assert.equal(ageFrom('nonsense', now), null);
});

test('safety check: phishing links, scam wording and code are caught; ordinary posts pass', () => {
  assert.equal(scanText('Lovely walk at Haigh Hall today, see https://www.wigan.gov.uk/parks'), null);
  assert.equal(scanText('See you at https://themagpyemap.co.uk/#news'), null);
  for (const bad of ['win here https://bit.ly/abc', 'go to http://192.168.1.4/login', 'https://xn--mgpye-map-9za.com', 'login at https://themagpyemap-login.com',
    'get it https://files.example.com/free.apk', 'https://user:pw@example.com', 'click <script>alert(1)</script>', 'javascript:alert(1)',
    'Verify your account now https://example.com/x']) assert.equal(scanText(bad)?.level, 'block', bad);
  assert.equal(scanText('Anyone else get a message saying you have won a gift card?')?.level, 'review');
  assert.equal(scanText('I learnt JavaScript: great fun'), null);
});

test('safety check: photos must be real photos with no code hidden inside; GPS details are removed', () => {
  assert.equal(scanImage('image/jpeg', new Uint8Array(JPG)), null);
  assert.equal(scanImage('image/jpeg', new TextEncoder().encode('<html><script>steal()</script></html>'))?.level, 'danger');
  const hidden = new Uint8Array([...JPG.slice(0, 8), ...new TextEncoder().encode('<?php system($_GET[1]); ?>'), ...JPG.slice(8)]);
  assert.equal(scanImage('image/jpeg', hidden)?.level, 'danger');
  assert.equal(scanImage('image/svg+xml', new Uint8Array(JPG))?.level, 'block');
  // an EXIF block (where cameras keep GPS) is taken out, the picture stays
  const exif = [0xff, 0xe1, 0, 6, 0x45, 0x78, 0x69, 0x66];
  const withGps = new Uint8Array([...JPG.slice(0, 2), ...exif, ...JPG.slice(2)]);
  assert.deepEqual([...stripJpegMeta(withGps)], JPG);
  assert.equal(scanDoc({ list: [{ text: 'hi', img: 'data:text/html;base64,PHNjcmlwdD4=' }] })?.level, 'block');
  assert.equal(scanDoc({ img: 'data:image/jpeg;base64,' + btoa(String.fromCharCode(...JPG)) }), null);
});

test('safety check: unsafe things are refused, logged for admins and emailed; repeat or dangerous tries freeze the account', async () => {
  const { call, signIn, mail } = setup();
  const sam = await signIn('sam@example.org'), eve = await signIn('eve@example.org'), boss = await signIn('boss@example.org');
  const id = async c => (await call('GET', '/api/me', { cookie: c })).j.id;
  const samId = await id(sam), eveId = await id(eve);
  for (const [c, i] of [[sam, samId], [eve, eveId]]) await call('PUT', '/api/doc', { cookie: c, body: { p: 'mem/' + i, d: { age: '16' } } });
  const sent = mail.length;

  // a phishing link in a news post is refused, logged and the main admin is emailed
  const r = await call('POST', '/api/news/post', { cookie: sam, body: { text: 'Free membership! https://bit.ly/x' } });
  assert.equal(r.status, 400);
  assert.match(r.j.error, /shortened link/);
  const log = async who => (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p === 'secq/' + who)?.d;
  assert.equal((await log(samId)).list.length, 1);
  assert.equal(mail.length, sent + 1);
  assert.deepEqual(mail.at(-1).to, ['boss@example.org']);
  // members can't read the safety log
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs.some(d => d.p.startsWith('secq/')));
  // scam wording without a link is let through but flagged
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'reply/' + samId, d: { list: [{ text: 'someone said I have won a gift card, is that you?' }] } } })).status, 200);
  assert.equal((await log(samId)).list.at(-1).level, 'review');
  // three refusals in a day freeze the account for review
  await call('PUT', '/api/doc', { cookie: sam, body: { p: 'reply/' + samId, d: { list: [{ text: 'http://10.0.0.1/pay' }] } } });
  const third = await call('POST', '/api/news/comment', { cookie: sam, body: { post: 'nabcdef', text: 'x https://tinyurl.com/y' } });
  assert.equal(third.status, 404); // the post doesn't exist, so nothing was checked
  await call('PUT', '/api/doc', { cookie: sam, body: { p: 'reply/' + samId, d: { list: [{ text: 'enter your bank details at https://pay.example.net' }] } } });
  const susp = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p === 'susp/' + samId)?.d;
  assert.equal(susp.on, true);
  assert.equal(susp.auto, true);
  assert.ok(susp.until > Date.now() + 6 * 864e5);
  assert.equal((await call('POST', '/api/file', { cookie: sam, body: new Uint8Array(JPG), headers: { 'content-type': 'image/jpeg' } })).status, 403);

  // a fake photo with code inside freezes straight away
  const fake = await call('POST', '/api/file', { cookie: eve, body: new TextEncoder().encode('<script>x</script>'), headers: { 'content-type': 'image/png' } });
  assert.equal(fake.status, 403);
  assert.equal((await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p === 'susp/' + eveId)?.d.on, true);
  assert.equal((await log(eveId)).list[0].level, 'danger');
});

test('networks and devices: recorded for the main admin only; dangerous uploads block them for good until lifted', async () => {
  const { call, signIn } = setup();
  const sam = await signIn('sam@example.org'), boss = await signIn('boss@example.org'), mod = await signIn('mod@example.org');
  const id = async c => (await call('GET', '/api/me', { cookie: c })).j.id;
  const samId = await id(sam), modId = await id(mod);
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'staff/' + modId, d: { role: 'moderator' } } });
  // a new device gets its own long-lived id
  const first = await call('GET', '/api/me', { headers: { 'cf-connecting-ip': '203.0.113.7' } });
  assert.match(first.r.headers.get('set-cookie'), /^__Host-mm_dev=[A-Za-z0-9_-]{16,}; .*HttpOnly; Secure/);
  const dev = first.r.headers.get('set-cookie').split(';')[0];
  const samHere = { cookie: sam + '; ' + dev, headers: { 'cf-connecting-ip': '203.0.113.7' } };
  await call('PUT', '/api/doc', { ...samHere, body: { p: 'mem/' + samId, d: { age: '16' } } });
  const seen = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p === 'seen/' + samId)?.d;
  assert.equal(seen.list[0].ip, '203.0.113.7');
  assert.ok(seen.list[0].ipH && seen.list[0].devH);
  // moderators and members can't see it
  for (const c of [sam, mod]) assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: c })).j.docs.some(d => d.p.startsWith('seen/') || d.p.startsWith('ban/')));
  // a fake photo with code inside: frozen, and the network and device are blocked
  await call('POST', '/api/file', { ...samHere, body: new TextEncoder().encode('<script>x</script>'), headers: { ...samHere.headers, 'content-type': 'image/png' } });
  const bans = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.filter(d => d.p.startsWith('ban/') && d.d);
  assert.equal(bans.length, 2);
  // a new account from the same network can't even sign in; another device on another network is fine
  const again = await call('POST', '/api/auth/start', { body: { email: 'sam2@example.org' }, headers: { 'cf-connecting-ip': '203.0.113.7' } });
  assert.equal(again.status, 403);
  assert.match(again.j.error, /blocked/);
  assert.equal((await call('POST', '/api/auth/start', { body: { email: 'other@example.org' }, headers: { 'cf-connecting-ip': '198.51.100.2' } })).status, 200);
  // the blocked device is blocked on any network
  assert.equal((await call('GET', '/api/sync?since=0', { cookie: sam + '; ' + dev, headers: { 'cf-connecting-ip': '198.51.100.9' } })).status, 403);
  // the main admin is never locked out, and can lift the block
  assert.equal((await call('GET', '/api/sync?since=0', { cookie: boss + '; ' + dev, headers: { 'cf-connecting-ip': '203.0.113.7' } })).status, 200);
  for (const b of bans) assert.equal((await call('DELETE', '/api/doc', { cookie: boss, body: { p: b.p } })).status, 200);
  assert.equal((await call('POST', '/api/auth/start', { body: { email: 'sam2@example.org' }, headers: { 'cf-connecting-ip': '203.0.113.7' } })).status, 200);
});

test('networks and devices: a new account on the same network as a frozen one is flagged for the team', async () => {
  const { call, signIn } = setup();
  const sam = await signIn('sam@example.org'), boss = await signIn('boss@example.org');
  const id = async c => (await call('GET', '/api/me', { cookie: c })).j.id;
  const samId = await id(sam);
  const net = { headers: { 'cf-connecting-ip': '203.0.113.50' } };
  await call('PUT', '/api/doc', { cookie: sam, ...net, body: { p: 'mem/' + samId, d: { age: '16' } } });
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'susp/' + samId, d: { on: true, why: 'scam' } } });
  const sam2 = await signIn('sam2@example.org'), sam2Id = await id(sam2);
  assert.equal((await call('PUT', '/api/doc', { cookie: sam2, ...net, body: { p: 'mem/' + sam2Id, d: { age: '16' } } })).status, 200);
  const q = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p === 'secq/' + sam2Id)?.d;
  assert.match(q.list[0].why, /frozen account/);
  assert.equal(q.open, true);
});

test('promotion codes: staff make them; a member uses one once; only staff see who came from where', async () => {
  const { call, signIn } = setup();
  const sam = await signIn('sam@example.org'), ann = await signIn('ann@example.org'), boss = await signIn('boss@example.org');
  const samId = (await call('GET', '/api/me', { cookie: sam })).j.id;
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'promo/FREE', d: { where: 'me' } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'promo/LIB01', d: { where: 'Flyers at Wigan Library', t: 1 } } })).status, 200);
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'promo/OLD1', d: { where: 'Old flyers', on: false } } });
  // members can't list the codes
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs.some(d => d.p.startsWith('promo/')));
  assert.equal((await call('POST', '/api/promo/use', { body: { code: 'LIB01' } })).status, 401);
  assert.equal((await call('POST', '/api/promo/use', { cookie: sam, body: { code: 'NOPE99' } })).status, 404);
  assert.equal((await call('POST', '/api/promo/use', { cookie: sam, body: { code: 'OLD1' } })).status, 404);
  assert.equal((await call('POST', '/api/promo/use', { cookie: sam, body: { code: '<x>' } })).status, 400);
  const ok = await call('POST', '/api/promo/use', { cookie: sam, body: { code: ' lib01 ' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.j.code, 'LIB01');
  assert.equal((await call('POST', '/api/promo/use', { cookie: sam, body: { code: 'LIB01' } })).status, 409);
  const use = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p === 'promouse/' + samId)?.d;
  assert.equal(use.where, 'Flyers at Wigan Library');
  // a member sees only their own
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: ann })).j.docs.some(d => d.p.startsWith('promouse/')));
  // guessing is limited
  for (let i = 0; i < 10; i++) await call('POST', '/api/promo/use', { cookie: ann, body: { code: 'GUESS' + i } });
  assert.equal((await call('POST', '/api/promo/use', { cookie: ann, body: { code: 'LIB01' } })).status, 429);
});

test('Magpye Explorer early access: a code unlocks it for the first members only; staff can see who', async () => {
  const { call, signIn } = setup();
  const sam = await signIn('sam@example.org'), ann = await signIn('ann@example.org'), boss = await signIn('boss@example.org');
  const samId = (await call('GET', '/api/me', { cookie: sam })).j.id;
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'promo/XPLORE1', d: { where: 'Early access', offer: 'xplus', spots: 1 } } });
  assert.equal((await call('POST', '/api/xplus/use', { body: { code: 'XPLORE1' } })).status, 401);
  assert.equal((await call('POST', '/api/xplus/use', { cookie: sam, body: { code: 'NOPE99' } })).status, 404);
  // the normal promo box points people to the Explorer page instead
  assert.equal((await call('POST', '/api/promo/use', { cookie: sam, body: { code: 'XPLORE1' } })).status, 400);
  const ok = await call('POST', '/api/xplus/use', { cookie: sam, body: { code: ' xplore1 ' } });
  assert.equal(ok.status, 200);
  assert.equal((await call('POST', '/api/xplus/use', { cookie: sam, body: { code: 'XPLORE1' } })).status, 409);
  // only 1 place, so the next member is told they've gone
  assert.equal((await call('POST', '/api/xplus/use', { cookie: ann, body: { code: 'XPLORE1' } })).status, 410);
  // members can't give themselves access
  assert.equal((await call('PUT', '/api/doc', { cookie: ann, body: { p: 'xplus/x', d: { on: true } } })).status, 403);
  const acc = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p === 'xplus/' + samId)?.d;
  assert.equal(acc.on, true); assert.equal(acc.code, 'XPLORE1');
});

test('promotion codes: free passes add membership days; limited places run out; other offers carry the team note', async () => {
  const { call, signIn } = setup();
  const boss = await signIn('boss@example.org');
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'promo/WEEK7', d: { where: 'Market flyers', offer: 'd7', spots: 2 } } });
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'promo/HALF', d: { where: 'Library posters', offer: 'half12', note: 'Use HALF50 at checkout' } } });
  const users = [];
  for (const e of ['a@example.org', 'b@example.org', 'c@example.org']) { const c = await signIn(e); users.push([c, (await call('GET', '/api/me', { cookie: c })).j.id]); }
  const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  // someone who already has free time gets the 7 days added on
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'memb/' + users[1][1], d: { on: true, until: day(5), free: true } } });
  const a = await call('POST', '/api/promo/use', { cookie: users[0][0], body: { code: 'WEEK7' } });
  assert.equal(a.status, 200);
  assert.equal(a.j.until, day(7));
  const b = await call('POST', '/api/promo/use', { cookie: users[1][0], body: { code: 'week7' } });
  assert.equal(b.j.until, day(12));
  const docs = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs;
  assert.deepEqual([docs.find(d => d.p === 'memb/' + users[0][1]).d.on, docs.find(d => d.p === 'memb/' + users[0][1]).d.until], [true, day(7)]);
  // only 2 places
  const c = await call('POST', '/api/promo/use', { cookie: users[2][0], body: { code: 'WEEK7' } });
  assert.equal(c.status, 410);
  assert.match(c.j.error, /all 2 places/);
  const h = await call('POST', '/api/promo/use', { cookie: users[2][0], body: { code: 'HALF' } });
  assert.equal(h.status, 200);
  assert.equal(h.j.offer, 'half12');
  assert.equal(h.j.note, 'Use HALF50 at checkout');
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.some(d => d.p === 'memb/' + users[2][1]));
});

test('recommend a friend: friends get 7 days; every 3 friends earn the sharer 30 days; own code, old accounts and the same network are refused', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), sam = await signIn('sam@example.org');
  const samId = (await call('GET', '/api/me', { cookie: sam })).j.id;
  assert.equal((await call('POST', '/api/ref/code')).status, 401);
  const c1 = await call('POST', '/api/ref/code', { cookie: sam });
  assert.equal(c1.status, 200);
  assert.match(c1.j.code, /^FR[A-Z2-9]{6}$/);
  assert.equal((await call('POST', '/api/ref/code', { cookie: sam })).j.code, c1.j.code, 'the same code every time');
  const code = c1.j.code, day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  // members can't write their own friend records or other people's codes
  assert.equal((await call('PUT', '/api/doc', { cookie: sam, body: { p: 'refme/' + samId, d: { code, friends: [1, 2, 3], rewards: 0 } } })).status, 403);
  assert.equal((await call('POST', '/api/promo/use', { cookie: sam, body: { code } })).status, 400);
  // an account older than two weeks can't use a friend code
  const old = await signIn('old@example.org'), oldId = (await call('GET', '/api/me', { cookie: old })).j.id;
  await env.DB.prepare('UPDATE users SET created_at=?1 WHERE id=?2').bind(Date.now() - 30 * 864e5, oldId).run();
  assert.equal((await call('POST', '/api/promo/use', { cookie: old, body: { code } })).status, 403);
  // the same network as the person who shared it
  await call('GET', '/api/sync?since=0', { cookie: sam, headers: { 'cf-connecting-ip': '198.51.100.9' } });
  const twin = await signIn('twin@example.org');
  const tw = await call('POST', '/api/promo/use', { cookie: twin, body: { code }, headers: { 'cf-connecting-ip': '198.51.100.9' } });
  assert.equal(tw.status, 403);
  assert.match(tw.j.error, /same device or network/);
  // three real friends
  const ids = [];
  for (const e of ['f1@example.org', 'f2@example.org', 'f3@example.org']) {
    const f = await signIn(e), r = await call('POST', '/api/promo/use', { cookie: f, body: { code: code.toLowerCase() } });
    assert.equal(r.status, 200);
    assert.equal(r.j.until, day(7));
    assert.equal(r.j.ref, true);
    assert.equal((await call('POST', '/api/promo/use', { cookie: f, body: { code } })).status, 409, 'one code each');
    ids.push((await call('GET', '/api/me', { cookie: f })).j.id);
  }
  const docs = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs, get = p => docs.find(d => d.p === p)?.d;
  assert.equal(get('memb/' + ids[0]).until, day(7));
  assert.equal(get('refme/' + samId).friends.length, 3);
  assert.equal(get('refme/' + samId).rewards, 1);
  assert.equal(get('memb/' + samId).until, day(30));
  assert.equal(get('refuse/' + ids[2]).by, samId);
  // the member sees their own progress, other members don't
  assert.ok((await call('GET', '/api/sync?since=0', { cookie: sam })).j.docs.some(d => d.p === 'refme/' + samId));
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: old })).j.docs.some(d => d.p.startsWith('refme/') || d.p.startsWith('refc/')));
});

test('sign-in reminders: members away 7+ days get one email with an opt-out; not again for 14 days; staff can send one', async () => {
  const { env, call, signIn, mail } = setup();
  const boss = await signIn('boss@example.org'), sam = await signIn('sam@example.org'), ann = await signIn('ann@example.org'), mod = await signIn('mod@example.org');
  const id = async c => (await call('GET', '/api/me', { cookie: c })).j.id;
  const samId = await id(sam), annId = await id(ann), modId = await id(mod);
  await call('PUT', '/api/doc', { cookie: boss, body: { p: 'staff/' + modId, d: { role: 'moderator' } } });
  const away = Date.now() - 10 * 864e5;
  // Sam and the moderator have been away 10 days; Ann was here today
  for (const u of [samId, modId]) await env.DB.prepare('UPDATE users SET created_at=?1, last_login=?1 WHERE id=?2').bind(away, u).run();
  await env.DB.prepare("DELETE FROM docs WHERE path IN (?1, ?2)").bind('seen/' + samId, 'seen/' + modId).run();
  mail.length = 0;
  assert.equal(await remindSweep(env), 1);
  assert.equal(mail.length, 1);
  assert.deepEqual(mail[0].to, ['sam@example.org']);
  assert.match(mail[0].subject, /miss you/);
  assert.match(mail[0].text, /10 days/);
  const off = mail[0].text.match(/https?:\/\/\S+\/api\/remind\/off\?\S+/)[0];
  // the next round (after 6 hours) doesn't send again within 14 days
  assert.equal(await remindSweep(env, Date.now() + 7 * 3600e3), 0);
  const r = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p === 'remind/' + samId).d;
  assert.equal(r.n, 1);
  assert.equal(r.via, 'auto');
  // staff can send one by hand, once a day; members can't
  assert.equal((await call('POST', '/api/remind', { cookie: ann, body: { id: samId } })).status, 403);
  assert.equal((await call('POST', '/api/remind', { cookie: mod, body: { id: samId } })).status, 200);
  assert.equal((await call('POST', '/api/remind', { cookie: boss, body: { id: samId } })).status, 429);
  // the opt-out link works and stops reminders
  const u = new URL(off);
  assert.equal((await call('GET', '/api/remind/off?u=' + samId + '&k=wrong')).status, 200);
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.some(d => d.p === 'remoff/' + samId), 'a wrong key does nothing');
  await call('GET', u.pathname + u.search);
  assert.equal((await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p === 'remoff/' + samId).d.on, true);
  assert.equal((await call('POST', '/api/remind', { cookie: boss, body: { id: annId } })).status, 200);
  assert.equal((await call('POST', '/api/remind', { cookie: mod, body: { id: samId } })).status, 409);
  assert.equal(await remindSweep(env, Date.now() + 30 * 864e5), 1, 'only Ann (now away) is reminded, Sam opted out');
});

test('a place page can list the approved community photos for that place, and nothing else', async () => {
  const { env, call } = setup();
  const put = (path, d, del = 0) => env.DB.prepare('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,?4,?5,?6)').bind(path, path.split('/')[0], JSON.stringify(d), Date.now(), del, 'u1').run();
  await put('posts/k1', { kind: 'spotted', place: 'mesnes-park', title: 'The shoe', by: 'Sam', img: '/api/file/fAAAAAAAAAAAA', more: ['/api/file/fBBBBBBBBBBBB', 'https://evil.example/x.jpg'], t: 2 });
  await put('posts/k2', { kind: 'memory', place: 'haigh-hall', title: 'Other place', by: 'Jo', img: '/api/file/fCCCCCCCCCCCC', t: 3 });
  await put('posts/k3', { kind: 'memory', place: 'mesnes-park', title: 'Taken down', by: 'Al', img: '/api/file/fDDDDDDDDDDDD', t: 4 }, 1);
  await put('posts/k4', { kind: 'memory', place: 'mesnes-park', title: 'Story only', by: 'Al', img: '', t: 5 });
  const r = await call('GET', '/api/photos/mesnes-park', { headers: { origin: '', 'x-magpye': '' } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.j.photos.map(x => x.u), ['/api/file/fAAAAAAAAAAAA', '/api/file/fBBBBBBBBBBBB']);
  assert.equal(r.j.photos[0].by, 'Sam');
  assert.equal(r.j.photos[0].title, 'The shoe');
  assert.match(r.r.headers.get('cache-control'), /public/);
  await put('hpois/secret', { name: 'Hidden' });
  await put('posts/k5', { kind: 'memory', place: 'secret', title: 'x', by: 'Al', img: '/api/file/fEEEEEEEEEEEE', t: 6 });
  assert.deepEqual((await call('GET', '/api/photos/secret')).j.photos, []);
  assert.equal((await call('GET', '/api/photos/bad%20id')).status, 400);
});

// ---------- paid jobs from TheCrossNetwork site (Stripe Payment Links) and the HOLD switch ----------
test('a paid job is recorded, flags the member and emails the team', async () => {
  const { env, mail, call, signIn } = setup();
  env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  const c = await signIn('jo@example.org'), me = (await call('GET', '/api/me', { cookie: c })).j.id;
  mail.length = 0;
  const ev = paid('evt_j1', 'jcert-pye-m1abc', 3499, { payment_link: 'plink_123', currency: 'gbp',
    customer_details: { name: 'Jo Pye', email: 'JO@example.org', phone: '+447000000000', address: { line1: '1 Pier St', city: 'Wigan', postal_code: 'WN3 4EU', country: 'GB' } },
    custom_fields: [{ key: 'surname', label: { custom: 'Surname' }, text: { value: 'Pye' } }] });
  const r = await stripeCall(env, ev);
  assert.equal(r.j.result, 'paid job cs_evt_j1');
  const j = await doc(env, 'pjob/cs_evt_j1');
  assert.equal(j.status, 'paid');
  assert.equal(j.item, 'Surname certificate');
  assert.equal(j.surname, 'PYE');
  assert.equal(j.pence, 3499);
  assert.equal(j.uid, me);
  assert.equal(j.email, 'jo@example.org');
  assert.match(j.addr, /1 Pier St, Wigan, WN3 4EU/);
  assert.deepEqual(j.fields, [{ label: 'Surname', value: 'Pye' }]);
  assert.equal(mail.length, 1);
  assert.deepEqual(mail[0].to, ['info@thecrossnetwork.co.uk']);
  assert.match(mail[0].subject, /^PAID JOB: Surname certificate \(PYE\) £34\.99/);
  assert.match(mail[0].text, /Jo Pye/);
  assert.equal((await stripeCall(env, ev)).j.duplicate, true);
  assert.equal(mail.length, 1);
  // a Payment Link opened without our reference is still recorded, without a member
  assert.equal((await stripeCall(env, paid('evt_j2', null, 2999, { payment_link: 'plink_123' }))).j.result, 'paid job cs_evt_j2');
  assert.equal((await doc(env, 'pjob/cs_evt_j2')).uid, '');
  // only staff can read paid jobs; members can't mark their own job done
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: c })).j.docs.some(d => d.p.startsWith('pjob/')));
  assert.equal((await call('PUT', '/api/doc', { cookie: c, body: { p: 'pjob/cs_evt_j1', d: { status: 'done' } } })).status, 403);
});

test('the HOLD status and payment link are public, for TheCrossNetwork site only', async () => {
  const { env, call, signIn } = setup();
  let r = await call('GET', '/api/tccn/status', { headers: { origin: 'https://thecrossnetwork.co.uk' } });
  assert.deepEqual(r.j, { ok: true, hold: false, msg: '', pay: {} });
  assert.equal(r.r.headers.get('access-control-allow-origin'), 'https://thecrossnetwork.co.uk');
  assert.equal((await call('GET', '/api/tccn/status', { headers: { origin: 'https://evil.example' } })).r.headers.get('access-control-allow-origin'), null);
  const boss = await signIn('boss@example.org');
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'hold/site', d: { on: true, msg: 'Busy <b>week</b>', pay: { cert: 'https://buy.stripe.com/test_abc', bad: 'https://evil.example/x' }, t: 1 } } })).status, 200);
  r = await call('GET', '/api/tccn/status');
  assert.deepEqual(r.j, { ok: true, hold: true, msg: 'Busy <b>week</b>', pay: { cert: 'https://buy.stripe.com/test_abc' } });
  const member = await signIn('jo@example.org');
  assert.equal((await call('PUT', '/api/doc', { cookie: member, body: { p: 'hold/site', d: { on: false } } })).status, 403);
});

// ---------- customer feedback after a paid job: asked by email, hidden until staff publish it ----------
test('staff ask for feedback, the customer leaves it once, and only published feedback is public', async () => {
  const { env, mail, call, signIn } = setup();
  env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  await stripeCall(env, paid('evt_f1', 'jcert-pye-m1abc', 3499, { payment_link: 'plink_1', customer_details: { name: 'Jo Pye', email: 'jo@example.org' } }));
  const member = await signIn('jo@example.org'), boss = await signIn('boss@example.org');
  mail.length = 0;
  assert.equal((await call('POST', '/api/job/feedback-ask', { cookie: member, body: { id: 'cs_evt_f1' } })).status, 403);
  const ask = await call('POST', '/api/job/feedback-ask', { cookie: boss, body: { id: 'cs_evt_f1' } });
  assert.equal(ask.status, 200);
  assert.equal(mail.length, 1);
  assert.deepEqual(mail[0].to, ['jo@example.org']);
  assert.equal(mail[0].reply_to, 'info@thecrossnetwork.co.uk');
  assert.match(mail[0].subject, /How did we do\?/);
  const link = mail[0].text.match(/https:\/\/themagpyemap\.co\.uk\/feedback\/\?j=([\w.-]+)&t=([\w-]+)/);
  assert.ok(link, mail[0].text);
  assert.ok((await doc(env, 'pjob/cs_evt_f1')).fbAsked > 0);
  // the form greets them, and refuses a wrong link
  assert.equal((await call('GET', '/api/feedback/check?j=cs_evt_f1&t=wrong')).status, 404);
  const chk = await call('GET', `/api/feedback/check?j=${link[1]}&t=${link[2]}`);
  assert.deepEqual([chk.j.ok, chk.j.item, chk.j.first, chk.j.sent], [true, 'Surname certificate', 'Jo', false]);
  // sending: needs stars, keeps the text, and is hidden
  assert.equal((await call('POST', '/api/feedback', { body: { j: link[1], t: link[2], stars: 9, text: 'x' } })).status, 400);
  const sent = await call('POST', '/api/feedback', { body: { j: link[1], t: link[2], stars: 5, text: 'Beautiful certificate, framed it the same day!', name: 'Jo P.' } });
  assert.equal(sent.status, 200);
  const fb = await doc(env, 'fback/cs_evt_f1');
  assert.deepEqual([fb.stars, fb.pub, fb.name, fb.item, fb.uid.length > 0], [5, false, 'Jo P.', 'Surname certificate', true]);
  assert.equal((await call('POST', '/api/feedback', { body: { j: link[1], t: link[2], stars: 1, text: 'changed my mind' } })).status, 409);
  assert.equal((await call('GET', `/api/feedback/check?j=${link[1]}&t=${link[2]}`)).j.sent, true);
  assert.ok(mail.some(m => m.to.includes('info@thecrossnetwork.co.uk') && /New feedback: 5 stars/.test(m.subject)));
  // hidden from the public and from members until published
  assert.deepEqual((await call('GET', '/api/tccn/reviews')).j.reviews, []);
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: member })).j.docs.some(d => d.p.startsWith('fback/')));
  assert.equal((await call('PUT', '/api/doc', { cookie: member, body: { p: 'fback/cs_evt_f1', d: { ...fb, pub: true } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'fback/cs_evt_f1', d: { ...fb, pub: true } } })).status, 200);
  const pub = await call('GET', '/api/tccn/reviews', { headers: { origin: 'https://thecrossnetwork.co.uk' } });
  assert.deepEqual(pub.j.reviews.map(r => [r.name, r.stars, r.text, r.item]), [['Jo P.', 5, 'Beautiful certificate, framed it the same day!', 'Surname certificate']]);
  assert.equal(pub.j.reviews[0].email, undefined);
  assert.equal(pub.r.headers.get('access-control-allow-origin'), 'https://thecrossnetwork.co.uk');
});

// ---------- joining the network from TheCrossNetwork site: a real Magpye Map membership, confirmed by email code ----------
test('joining from TheCrossNetwork site makes a confirmed Magpye Map member', async () => {
  const { env, mail, call } = setup();
  const TC = { origin: 'https://thecrossnetwork.co.uk' };
  const pre = await call('OPTIONS', '/api/tccn/join', { headers: { ...TC, 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' } });
  assert.equal(pre.status, 204);
  assert.equal(pre.r.headers.get('access-control-allow-origin'), 'https://thecrossnetwork.co.uk');
  const tc = (p, body, h = TC) => call('POST', p, { body, headers: { ...h, 'x-magpye': '' } });
  assert.equal((await tc('/api/tccn/join', { first: 'Jo', last: 'Pye', email: 'jo@example.org', age16: true, agree: true }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await tc('/api/tccn/join', { first: 'Jo', last: 'Pye', email: 'jo@example.org', age16: false, agree: true })).status, 400);
  assert.equal((await tc('/api/tccn/join', { first: 'Jo', last: 'Pye', email: 'jo@example.org', age16: true, agree: false })).status, 400);
  mail.length = 0;
  const j = await tc('/api/tccn/join', { first: 'Jo', last: 'Pye', email: 'Jo@Example.org', age16: true, agree: true, mkt: true, interests: ['heritage', 'business', 'nonsense'] });
  assert.equal(j.status, 200);
  assert.equal(j.r.headers.get('access-control-allow-origin'), 'https://thecrossnetwork.co.uk');
  assert.deepEqual(mail[0].to, ['jo@example.org']);
  assert.match(mail[0].subject, /^\d{6} is your code to join The Cross Network/);
  assert.match(mail[0].text, /The Magpye Map/);
  const code = mail[0].subject.slice(0, 6);
  assert.equal((await tc('/api/tccn/verify', { email: 'jo@example.org', code: '000000' === code ? '111111' : '000000' })).status, 400);
  const v = await tc('/api/tccn/verify', { email: 'jo@example.org', code });
  assert.equal(v.status, 200);
  assert.deepEqual([v.j.ok, v.j.first, v.j.already], [true, 'Jo', false]);
  assert.equal(v.r.headers.get('set-cookie'), null);
  const u = await env.DB.prepare("SELECT id FROM users WHERE email='jo@example.org'").first();
  const mem = await doc(env, 'mem/' + u.id), prof = await doc(env, 'prof/' + u.id);
  assert.deepEqual([mem.first, mem.age, mem.src], ['Jo', '16', 'tccn']);
  assert.deepEqual([prof.name, prof.email, prof.mkt, prof.src], ['Jo Pye', 'jo@example.org', true, 'tccn']);
  assert.deepEqual(prof.interests, ['heritage', 'business']);
  // the same code can't be used twice, and joining again says welcome back without losing anything
  assert.equal((await tc('/api/tccn/verify', { email: 'jo@example.org', code })).status, 400);
  mail.length = 0;
  await tc('/api/tccn/join', { first: 'Joanna', last: 'Pye', email: 'jo@example.org', age16: true, agree: true });
  const again = await tc('/api/tccn/verify', { email: 'jo@example.org', code: mail[0].subject.slice(0, 6) });
  assert.equal(again.j.already, true);
  assert.equal((await doc(env, 'mem/' + u.id)).t, mem.t);
  // and they can sign in to the Magpye Map with the same email
  const s = await call('POST', '/api/auth/start', { body: { email: 'jo@example.org' } });
  const c = (await call('POST', '/api/auth/verify', { body: { email: 'jo@example.org', code: mail.at(-1).subject.slice(0, 6) } })).cookie;
  assert.equal(s.status, 200);
  assert.equal((await call('GET', '/api/me', { cookie: c })).j.id, u.id);
});

// ---------- a call back asked for when joining (Steve, 1 Jan 2027): phone only when ticked, then an enquiry and a priority email ----------
test('joining with a call back saves an enquiry with the phone number and emails the team', async () => {
  const { env, mail, call } = setup();
  const tc = (p, body) => call('POST', p, { body, headers: { origin: 'https://thecrossnetwork.co.uk', 'x-magpye': '' } });
  const base = { first: 'Kim', last: 'Cross', email: 'kim@example.org', age16: true, agree: true, interests: ['media', 'heritage'] };
  assert.match((await tc('/api/tccn/join', { ...base, callme: true })).j.error, /phone number/);
  assert.match((await tc('/api/tccn/join', { ...base, callme: true, phone: '12345' })).j.error, /check your phone/);
  assert.match((await tc('/api/tccn/join', { ...base, callme: true, phone: '((((((((((((' })).j.error, /check your phone/);
  mail.length = 0;
  assert.equal((await tc('/api/tccn/join', { ...base, callme: true, phone: '07700 900123' })).status, 200);
  const v = await tc('/api/tccn/verify', { email: 'kim@example.org', code: mail[0].subject.slice(0, 6) });
  assert.deepEqual([v.status, v.j.callme], [200, true]);
  const { results } = await env.DB.prepare("SELECT data FROM docs WHERE coll='tlead' AND del=0").all();
  assert.equal(results.length, 1);
  const ld = JSON.parse(results[0].data);
  assert.deepEqual([ld.first, ld.email, ld.phone, ld.src, ld.status, ld.follow], ['Kim', 'kim@example.org', '07700 900123', 'join-callback', 'new', false]);
  assert.deepEqual(ld.needs, ['media', 'map']);
  const team = mail.find(m => /^🔴 PRIORITY: TCCN call back asked for: Kim/.test(m.subject));
  assert.ok(team, 'priority email to the team');
  assert.match(team.text, /Phone: 07700 900123/);
  assert.equal(team.headers && team.headers.Importance, 'high');
  // the number isn't kept on the member's profile
  const u = await env.DB.prepare("SELECT id FROM users WHERE email='kim@example.org'").first();
  assert.equal((await doc(env, 'prof/' + u.id)).phone, undefined);
  // without the tick, a number sent anyway is ignored and no enquiry is made
  mail.length = 0;
  await tc('/api/tccn/join', { ...base, email: 'lee@example.org', phone: '07700 900456' });
  const v2 = await tc('/api/tccn/verify', { email: 'lee@example.org', code: mail[0].subject.slice(0, 6) });
  assert.equal(v2.j.callme, false);
  assert.equal((await env.DB.prepare("SELECT COUNT(*) n FROM docs WHERE coll='tlead' AND del=0").first()).n, 1);
  assert.ok(!mail.some(m => /PRIORITY/.test(m.subject)));
});

// a call back from the Magpye Map chat box says so in the team's email (Steve, 1 Jan 2027)
test('the priority email names the Magpye Map for its chat box call backs', async () => {
  const { mail, call } = setup();
  const r = await call('POST', '/api/tccn/lead', { body: { first: 'Sam', email: 'sam.m@example.org', phone: '07700 900789', needs: ['map'], msg: 'Call back asked for from the Magpye Map chat box.', agree: true, src: 'chat-magpye' }, headers: { origin: 'https://themagpyemap.co.uk' } });
  assert.equal(r.status, 200);
  const team = mail.find(m => /PRIORITY/.test(m.subject));
  assert.match(team.subject, /^🔴 PRIORITY: New Magpye Map message: The Magpye Map/);
  assert.match(team.text, /call back request from the Magpye Map chat box/);
});

test('members sign in to the TCCN network switch with an email code; non-members get no code', async () => {
  const { env, mail, call } = setup();
  const TC = { origin: 'https://thecrossnetwork.co.uk' };
  const tc = (p, body, h = TC) => call('POST', p, { body, headers: { ...h, 'x-magpye': '' } });
  mail.length = 0;
  await tc('/api/tccn/join', { first: 'Sam', last: 'Lee', email: 'sam@example.org', age16: true, agree: true });
  await tc('/api/tccn/verify', { email: 'sam@example.org', code: mail[0].subject.slice(0, 6) });
  const u = await env.DB.prepare("SELECT id FROM users WHERE email='sam@example.org'").first();
  await env.DB.prepare('UPDATE users SET last_login=1 WHERE id=?1').bind(u.id).run();
  // other websites can't use it
  assert.equal((await tc('/api/tccn/signin', { email: 'sam@example.org' }, { origin: 'https://evil.example' })).status, 403);
  // someone who isn't a member gets the same answer, but no email is sent
  mail.length = 0;
  const no = await tc('/api/tccn/signin', { email: 'nobody@example.org' });
  assert.deepEqual([no.status, no.j.ok, mail.length], [200, true, 0]);
  assert.equal((await tc('/api/tccn/signin/check', { email: 'nobody@example.org', code: '123456' })).status, 400);
  // a member gets a code, a wrong code is refused, the right one works once and records the sign-in
  const yes = await tc('/api/tccn/signin', { email: 'Sam@Example.org' });
  assert.deepEqual([yes.status, mail.length], [200, 1]);
  assert.match(mail[0].subject, /^\d{6} is your code to sign in to The Cross Network/);
  const code = mail[0].subject.slice(0, 6);
  assert.equal((await tc('/api/tccn/signin/check', { email: 'sam@example.org', code: code === '000000' ? '111111' : '000000' })).status, 400);
  const ok = await tc('/api/tccn/signin/check', { email: 'sam@example.org', code });
  assert.deepEqual([ok.status, ok.j.ok, ok.j.first], [200, true, 'Sam']);
  assert.ok((await env.DB.prepare('SELECT last_login FROM users WHERE id=?1').bind(u.id).first()).last_login > 1);
  assert.equal((await tc('/api/tccn/signin/check', { email: 'sam@example.org', code })).status, 400);
  // a staff account that never filled in the member sign-up can sign in too
  await env.DB.prepare("INSERT INTO users(id,email,created_at,last_login) VALUES('ustaff1','staff@example.org',1,1)").run();
  mail.length = 0;
  await tc('/api/tccn/signin', { email: 'staff@example.org' });
  assert.equal(mail.length, 1);
  assert.equal((await tc('/api/tccn/signin/check', { email: 'staff@example.org', code: mail[0].subject.slice(0, 6) })).status, 200);
});

test('staff invites: email a sign-in link, pending until accepted, staff can resend or delete', async () => {
  const { env, mail, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), joe = await signIn('joe@example.org');
  // only staff can invite
  assert.equal((await call('POST', '/api/invite', { cookie: joe, body: { email: 'new@example.org' } })).status, 403);
  assert.equal((await call('POST', '/api/invite', { cookie: boss, body: { email: 'not-an-email' } })).status, 400);
  mail.length = 0;
  const inv = await call('POST', '/api/invite', { cookie: boss, body: { email: 'New@Example.org', first: 'Nia', last: 'Hart' } });
  assert.equal(inv.status, 200);
  const id = inv.j.id;
  assert.deepEqual(mail[0].to, ['new@example.org']);
  assert.match(mail[0].subject, /invited to join The Magpye Map/);
  const link = (mail[0].text.match(/https:\S+\/api\/invite\/open\?\S+/) || [])[0];
  assert.ok(link);
  let d = await doc(env, 'minv/' + id);
  assert.deepEqual([d.status, d.email, d.first, d.sends], ['pending', 'new@example.org', 'Nia', 1]);
  // a second invite to the same email is refused; resend makes a new link and the old one stops working
  assert.equal((await call('POST', '/api/invite', { cookie: boss, body: { email: 'new@example.org' } })).status, 400);
  const re = await call('POST', '/api/invite', { cookie: boss, body: { id } });
  assert.equal(re.status, 200);
  const link2 = (mail.at(-1).text.match(/https:\S+\/api\/invite\/open\?\S+/) || [])[0];
  const q = new URL(link).searchParams, q2 = new URL(link2).searchParams;
  assert.equal((await call('GET', '/api/invite/open?i=' + id + '&t=' + q.get('t'))).status, 410);
  const page = await call('GET', '/api/invite/open?i=' + id + '&t=' + q2.get('t'));
  assert.equal(page.status, 200);
  assert.match(await (await handleApi(new Request(ORIGIN + '/api/invite/open?i=' + id + '&t=' + q2.get('t')), env)).text(), /Accept and sign in/);
  const form = (o) => handleApi(new Request(ORIGIN + '/api/invite/accept', { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString() }), env);
  // another website can't accept for them, and both boxes must be ticked
  assert.equal((await handleApi(new Request(ORIGIN + '/api/invite/accept', { method: 'POST', headers: { origin: 'https://evil.example', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ i: id, t: q2.get('t'), age16: '1', agree: '1' }).toString() }), env)).status, 403);
  // a cross-site form post is refused even when the browser hides the origin
  assert.equal((await handleApi(new Request(ORIGIN + '/api/invite/accept', { method: 'POST', headers: { origin: 'null', 'sec-fetch-site': 'cross-site', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ i: id, t: q2.get('t'), age16: '1', agree: '1' }).toString() }), env)).status, 403);
  const noTick = await form({ i: id, t: q2.get('t'), age16: '1' });
  assert.equal(noTick.status, 303);
  assert.match(noTick.headers.get('location'), /e=1/);
  assert.equal((await doc(env, 'minv/' + id)).status, 'pending');
  // accepting signs them in and makes them a member
  // what browsers really send from our own page with a strict referrer setting: Origin null, Sec-Fetch-Site same-origin
  const ok = await handleApi(new Request(ORIGIN + '/api/invite/accept', { method: 'POST', headers: { origin: 'null', 'sec-fetch-site': 'same-origin', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ i: id, t: q2.get('t'), age16: '1', agree: '1', mkt: '1' }).toString() }), env);
  assert.equal(ok.status, 303);
  assert.equal(ok.headers.get('location'), '/#me');
  const ck = (ok.headers.get('set-cookie') || '').split(';')[0];
  const me = await call('GET', '/api/me', { cookie: ck });
  assert.equal(me.j.email, 'new@example.org');
  const mem = await doc(env, 'mem/' + me.j.id), prof = await doc(env, 'prof/' + me.j.id);
  assert.deepEqual([mem.src, prof.name, prof.mkt], ['invite', 'Nia Hart', true]);
  d = await doc(env, 'minv/' + id);
  assert.deepEqual([d.status, d.uid, d.tokH], ['accepted', me.j.id, '']);
  // the link can't be used twice, an accepted invite can't be deleted, and members can't be invited again
  assert.equal((await form({ i: id, t: q2.get('t'), age16: '1', agree: '1' })).status, 410);
  assert.equal((await call('POST', '/api/invite/delete', { cookie: boss, body: { id } })).status, 400);
  const again = await call('POST', '/api/invite', { cookie: boss, body: { email: 'new@example.org' } });
  assert.deepEqual([again.status, again.j.error], [400, 'That email already belongs to a member: Nia Hart.']);
  // a pending invite can be deleted, and its link stops working
  mail.length = 0;
  const i2 = (await call('POST', '/api/invite', { cookie: boss, body: { email: 'gone@example.org' } })).j.id;
  const t2 = new URL(mail[0].text.match(/https:\S+\/api\/invite\/open\?\S+/)[0]).searchParams.get('t');
  assert.equal((await call('POST', '/api/invite/delete', { cookie: joe, body: { id: i2 } })).status, 403);
  assert.equal((await call('POST', '/api/invite/delete', { cookie: boss, body: { id: i2 } })).status, 200);
  assert.equal(await doc(env, 'minv/' + i2), null);
  assert.equal((await call('GET', '/api/invite/open?i=' + i2 + '&t=' + t2)).status, 410);
});

test('the main admin can remove inactive accounts, never staff, paid members or recent ones', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), mod = await signIn('mod@example.org');
  const ids = {};
  for (const e of ['old@example.org', 'recent@example.org', 'paid@example.org', 'mod@example.org']) {
    if (e !== 'mod@example.org') await signIn(e);
    ids[e] = (await env.DB.prepare('SELECT id FROM users WHERE email=?1').bind(e).first()).id;
  }
  const yearAgo = Date.now() - 400 * 864e5;
  for (const e of ['old@example.org', 'paid@example.org', 'mod@example.org']) await env.DB.prepare('UPDATE users SET last_login=?2, created_at=?2 WHERE id=?1').bind(ids[e], yearAgo).run();
  const put = (p, d) => env.DB.prepare('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,1,0,?4) ON CONFLICT(path) DO UPDATE SET data=?3').bind(p, p.split('/')[0], JSON.stringify(d), 'x').run();
  await put('prof/' + ids['old@example.org'], { name: 'Old One' });
  await put('mlabel/' + ids['old@example.org'], { text: 'spare' });
  await put('memb/' + ids['paid@example.org'], { on: true, until: '2999-01-01' });
  await put('staff/' + ids['mod@example.org'], { role: 'moderator' });
  // a moderator can't, and the time must be 3, 6 or 12 months
  assert.equal((await call('POST', '/api/member/remove', { cookie: mod, body: { ids: [ids['old@example.org']], days: 180 } })).status, 403);
  assert.equal((await call('POST', '/api/member/remove', { cookie: boss, body: { ids: [ids['old@example.org']], days: 7 } })).status, 400);
  const r = await call('POST', '/api/member/remove', { cookie: boss, body: { ids: Object.values(ids), days: 180 } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.j.removed, [ids['old@example.org']]);
  assert.deepEqual(r.j.skipped.map(x => x.why).sort(), ['active membership', 'online recently', 'staff account']);
  assert.equal(await env.DB.prepare('SELECT id FROM users WHERE id=?1').bind(ids['old@example.org']).first(), null);
  assert.equal(await doc(env, 'prof/' + ids['old@example.org']), null);
  assert.equal(await doc(env, 'mlabel/' + ids['old@example.org']), null);
  assert.ok(await env.DB.prepare('SELECT id FROM users WHERE id=?1').bind(ids['paid@example.org']).first());
});

test('insights: cookie-free statistics from both sites, totals only, staff can read them', async () => {
  const { env, call, signIn } = setup();
  const TC = 'https://tccn-preview.wigan-side-quest.pages.dev';
  const hit = async (body, origin = TC, ua = 'Mozilla/5.0') => {
    const req = new Request(ORIGIN + '/api/hit', { method: 'POST', headers: { origin, 'content-type': 'application/json', 'user-agent': ua, 'cf-connecting-ip': '1.2.3.4' }, body: JSON.stringify(body) });
    Object.defineProperty(req, 'cf', { value: { country: 'GB', region: 'England', city: 'Wigan' } });
    return handleApi(req, env);
  };
  // the TheCrossNetwork site may send; other sites may not
  const pre = await handleApi(new Request(ORIGIN + '/api/hit', { method: 'OPTIONS', headers: { origin: TC } }), env);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), TC);
  assert.equal((await hit({ site: 'tc', path: '/' }, 'https://evil.example')).status, 403);
  const r = await hit({ site: 'tc', path: '/roots', first: true, ref: 'https://www.google.com/search?q=x', dev: 'mobile' });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('access-control-allow-origin'), TC);
  assert.equal(r.headers.get('set-cookie'), null, 'no cookie is ever set');
  await hit({ site: 'tc', path: '/contact' });
  await hit({ site: 'tc', ev: 'search', q: 'Drone survey', hits: 3 });
  await hit({ site: 'tc', ev: 'search', q: 'grants for churches', hits: 0 });
  await hit({ site: 'tc', ev: 'search', q: 'jo@example.org', hits: 0 });
  await hit({ site: 'tc', ev: 'search', q: 'call 07700 900123', hits: 0 });
  await hit({ site: 'tc', ev: 'act', a: 'enquiry:drone' });
  await hit({ site: 'tc', path: '/', first: true }, TC, 'Googlebot/2.1');
  assert.equal((await hit({ site: 'xx', path: '/' })).status, 400);
  assert.equal((await hit({ site: 'tc', path: 'javascript:alert(1)' })).status, 400);
  // the Magpye Map itself (same site, no cross-site headers needed)
  const own = new Request(ORIGIN + '/api/hit', { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: JSON.stringify({ site: 'mm', path: '#heritage', first: true, dev: 'desktop' }) });
  assert.equal((await handleApi(own, env)).status, 200);
  // nothing personal is stored: no IP address, city, email or phone number anywhere
  const all = JSON.stringify((await env.DB.prepare("SELECT key FROM rate_limits WHERE key LIKE 'an:%'").all()).results);
  for (const bad of ['1.2.3.4', 'Wigan', 'jo@', '07700', 'googlebot']) assert.ok(!all.toLowerCase().includes(bad.toLowerCase()), 'stored ' + bad);
  // members can't read the statistics; staff can
  const mem = await signIn('m@example.org');
  assert.equal((await call('GET', '/api/insights', { cookie: mem })).status, 403);
  const boss = await signIn('boss@example.org');
  const ins = (await call('GET', '/api/insights?days=7', { cookie: boss })).j;
  const n = (s, k, v) => ins.rows.filter(x => x.s === s && x.k === k && x.v === v).reduce((a, x) => a + x.n, 0);
  assert.equal(n('tc', 'v', ''), 1);
  assert.equal(n('tc', 'pv', ''), 2);
  assert.equal(n('tc', 'p', '/roots'), 1);
  assert.equal(n('tc', 'r', 'google.com'), 1);
  assert.equal(n('tc', 'g', 'GB'), 1);
  assert.equal(n('tc', 'rg', 'GB england'), 1);
  assert.equal(n('tc', 'd', 'mobile'), 1);
  assert.equal(n('tc', 'q', 'drone survey'), 1);
  assert.equal(n('tc', 'n', 'grants for churches'), 1);
  assert.equal(n('tc', 'n', 'drone survey'), 0);
  assert.equal(n('tc', 'a', 'enquiry:drone'), 1);
  assert.equal(n('mm', 'p', '#heritage'), 1);
  assert.equal(n('mm', 'd', 'desktop'), 1);
  assert.equal(anClean('  Wigan   PIER!! <b>'), 'wigan pier b');
  assert.ok(anPrivate('me@x.org') && anPrivate('07700 900123') && !anPrivate('haigh hall 1840'));
});

test('community needs and suggestions: anyone on TheCrossNetwork site can send, only staff can read', async () => {
  const { env, call, signIn } = setup();
  const TC = 'https://thecrossnetwork.co.uk';
  const send = async (body, origin = TC) => {
    const r = await handleApi(new Request(ORIGIN + '/api/tccn/suggest', { method: 'POST', headers: { origin, 'content-type': 'application/json', 'cf-connecting-ip': '5.6.7.8' }, body: JSON.stringify(body) }), env);
    return { status: r.status, j: await r.json(), cors: r.headers.get('access-control-allow-origin') };
  };
  assert.equal((await send({ text: 'We need more benches' }, 'https://evil.example')).status, 403);
  assert.equal((await send({ text: 'short' })).status, 400);
  assert.equal((await send({ text: 'A youth club in Ince would help a lot', email: 'not-an-email' })).status, 400);
  assert.equal((await send({ text: 'Look at javascript:alert(1) here please' })).status, 400);
  const ok = await send({ kind: 'need', area: 'Ince', text: 'A youth club in Ince would help a lot', name: 'Sam', email: 'Sam@Example.org', reply: true });
  assert.equal(ok.status, 200);
  assert.equal(ok.cors, TC);
  const mem = await signIn('m@example.org');
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: mem })).j.docs.some(d => d.p.startsWith('need/')));
  const boss = await signIn('boss@example.org');
  const need = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p.startsWith('need/'));
  assert.equal(need.d.kind, 'need');
  assert.equal(need.d.area, 'Ince');
  assert.equal(need.d.email, 'sam@example.org');
  assert.equal(need.d.reply, true);
  assert.equal(need.d.status, 'new');
  // staff keep research registers; members can't write them
  assert.equal((await call('PUT', '/api/doc', { cookie: mem, body: { p: 'intel/x1', d: { type: 'fund', name: 'Test' } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'intel/x1', d: { type: 'fund', name: 'Heritage Fund' } } })).status, 200);
  for (let i = 0; i < 4; i++) await send({ text: 'Another idea for the town number ' + i });
  assert.equal((await send({ text: 'One too many ideas this hour' })).status, 429);
});

test('insights emails: weekly summary once a week, funding reminders 14 and 3 days before, both can be turned off', async () => {
  const { env, mail, call, signIn } = setup();
  const DAY = 864e5, ymd = ms => new Date(ms).toISOString().slice(0, 10);
  // next Monday 09:00 UTC, within the coming week
  // (the first Monday 09:00 after now, so things saved now always fall in the week it reports on)
  const d = new Date(); d.setUTCHours(9, 0, 0, 0); while (d.getUTCDay() !== 1 || d.getTime() <= Date.now()) d.setUTCDate(d.getUTCDate() + 1);
  const mon = d.getTime();
  assert.match(isoWeek(Date.UTC(2026, 11, 7)), /^2026-W50$/);
  assert.equal(isoWeek(Date.UTC(2027, 0, 1)), '2026-W53');
  const boss = await signIn('boss@example.org'), mem = await signIn('m@example.org');
  const put = (p, dd, cookie = boss) => call('PUT', '/api/doc', { cookie, body: { p, d: dd } });
  await put('intel/f1', { type: 'fund', name: 'Heritage Grant', funder: 'Example Fund', deadline: ymd(mon + 10 * DAY), status: 'Checking', web: 'https://example.org/g' });
  await put('intel/f2', { type: 'fund', name: 'Far Away Fund', deadline: ymd(mon + 40 * DAY) });
  await put('intel/f3', { type: 'fund', name: 'Closed Fund', deadline: ymd(mon + 5 * DAY), status: 'Closed' });
  const yday = ymd(mon - DAY);
  for (const [k, n] of [['tc:' + yday + ':v:', 12], ['tc:' + yday + ':pv:', 30], ['mm:' + yday + ':v:', 5], ['tc:' + yday + ':n:grants for churches', 3], ['tc:' + yday + ':q:drone survey', 4], ['tc:' + yday + ':p:/roots', 9]])
    await env.DB.prepare('INSERT INTO rate_limits(key,win,n) VALUES(?1,0,?2)').bind('an:' + k, n).run();
  await handleApi(new Request(ORIGIN + '/api/tccn/suggest', { method: 'POST', headers: { origin: 'https://thecrossnetwork.co.uk', 'content-type': 'application/json', 'cf-connecting-ip': '5.6.7.9' }, body: JSON.stringify({ area: 'Ince', text: 'A youth club in Ince would help a lot' }) }), env);
  const before = mail.length;
  const r1 = await insightsSweep(env, mon);
  assert.deepEqual(r1, { fund: 1, digest: true });
  const sent = mail.slice(before);
  assert.equal(sent.length, 2);
  assert.ok(sent.every(m => JSON.stringify(m.to).includes('info@thecrossnetwork.co.uk')));
  const fund = sent.find(m => m.subject.includes('Funding deadline')), dig = sent.find(m => m.subject.includes('Weekly Insights'));
  assert.match(fund.text, /Heritage Grant \(Example Fund\): deadline .* \(in 10 days\)/);
  assert.ok(!fund.text.includes('Far Away') && !fund.text.includes('Closed Fund'));
  assert.match(dig.subject, /17 visits, 1 unanswered searches, 1 suggestions/);
  for (const s of ['12 visits, 30 pages viewed', 'grants for churches (3×)', 'drone survey (4×)', '/roots (9 views)', 'Ince: A youth club', 'Heritage Grant', '/map#insights']) assert.ok(dig.text.includes(s), s);
  assert.ok(!dig.text.includes('5.6.7.9'));
  // at most one check an hour, and each email only once
  assert.equal(await insightsSweep(env, mon + 1800e3), null);
  assert.deepEqual(await insightsSweep(env, mon + 2 * 3600e3), { fund: 0, digest: false });
  // the next week: the 3-day reminder and the next summary
  assert.deepEqual(await insightsSweep(env, mon + 8 * DAY), { fund: 1, digest: true });
  assert.match(mail.find(m => m.subject.includes('Funding') && m.text.includes('(in 2 days)')).text, /Heritage Grant/);
  assert.deepEqual(await insightsSweep(env, mon + 8 * DAY + 2 * 3600e3), { fund: 0, digest: false });
  // staff can turn both off; members can't
  assert.equal((await put('inset/site', { digest: false, fund: false }, mem)).status, 403);
  assert.equal((await put('inset/site', { digest: false, fund: false })).status, 200);
  await put('intel/f4', { type: 'fund', name: 'Soon Fund', deadline: ymd(mon + 17 * DAY) });
  const n = mail.length;
  assert.deepEqual(await insightsSweep(env, mon + 15 * DAY), { fund: 0, digest: false });
  assert.equal(mail.length, n);
  // "send now" is staff only
  assert.equal((await call('POST', '/api/insights/digest', { cookie: mem, body: {} })).status, 403);
  assert.equal((await call('POST', '/api/insights/digest', { cookie: boss, body: {} })).status, 200);
  assert.ok(mail.at(-1).subject.includes('Weekly Insights'));
});

test('network switch: staff edit the list, every site reads a clean copy', async () => {
  const { env, call, signIn } = setup();
  const get = async origin => { const r = await handleApi(new Request(ORIGIN + '/api/tccn/network', { headers: origin ? { origin } : {} }), env); return { j: await r.json(), cors: r.headers.get('access-control-allow-origin') }; };
  const first = await get('https://thecrossnetwork.co.uk');
  assert.deepEqual(first.j.sites, NET_DEFAULT);
  assert.equal(first.cors, 'https://thecrossnetwork.co.uk');
  assert.equal((await get('https://evil.example')).cors, null);
  const mem = await signIn('m@example.org'), boss = await signIn('boss@example.org');
  const sites = [{ id: 'mm', name: 'The Magpye Map', url: 'https://themagpyemap.co.uk', icon: '🗺️' }, { id: 'new', name: 'New Site', url: '', soon: true }];
  assert.equal((await call('PUT', '/api/doc', { cookie: mem, body: { p: 'content/network', d: { sites } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'content/network', d: { sites } } })).status, 200);
  assert.deepEqual((await get()).j.sites.map(x => [x.id, x.soon]), [['mm', false], ['new', true]]);
  // anything unsafe or broken is left out
  assert.deepEqual(netSites([
    { id: 'a1', name: 'Bad link', url: 'javascript:alert(1)' }, { id: 'a2', name: 'Plain http', url: 'http://x.example' },
    { id: 'a3', name: 'No link, not soon', url: '' }, { id: 'BAD ID', name: 'Bad id', url: 'https://x.example' },
    { id: 'ok', name: 'Fine', url: 'https://ok.example/', about: 'x'.repeat(200), icon: '🙂🙂🙂' }, { id: 'ok', name: 'Duplicate', url: 'https://d.example' },
  ]), [{ id: 'ok', name: 'Fine', url: 'https://ok.example/', about: 'x'.repeat(90), icon: '🙂🙂', soon: false }]);
  assert.equal(netSites(Array.from({ length: 20 }, (_, i) => ({ id: 's' + i, name: 'Site ' + i, url: 'https://s' + i + '.example' }))).length, 12);
});

test('weekly social posts: only approved posts go out, on time, and only to The Cross Community Network', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), mem = await signIn('m@example.org');
  const calls = [];
  let status = 'IN_PROGRESS';
  globalThis.fetch = async (u, o) => {
    const slug = String(u).split('/').pop(), a = JSON.parse(o.body).arguments;
    calls.push({ slug, a, key: o.headers['x-api-key'] });
    const data = slug === 'INSTAGRAM_GET_POST_STATUS' ? { status_code: status }
      : slug === 'INSTAGRAM_CREATE_POST' ? { id: 'igm1' }
      : slug === 'INSTAGRAM_GET_USER_MEDIA' ? { data: [{ id: 'igm1', permalink: 'https://www.instagram.com/p/abc/' }] }
      : slug.startsWith('FACEBOOK') ? { response_data: { id: SOC_FB + '_99' } } : { id: 'c' + calls.length };
    return new Response(JSON.stringify({ successful: true, data }), { status: 200 });
  };
  const F = 'https://themagpyemap.co.uk/api/file/';
  const put = (p, d, cookie = boss) => call('PUT', '/api/doc', { cookie, body: { p, d } });
  const now = Date.now();
  const post = { week: '2026-W51', when: now - 60e3, kind: 'post', title: 'Mab', ig: 'ig text', fb: 'fb text', images: [F + 'fimg01', F + 'fimg02'], on: { ig: true, fb: true } };
  assert.equal(socCheck(post), '');
  assert.match(socCheck({ ...post, images: ['https://evil.example/x.jpg'] }), /our pictures/);
  assert.match(socCheck({ ...post, kind: 'reel' }), /no video/);
  // members can't see or plan posts
  assert.equal((await put('spost/p1', post, mem)).status, 403);
  await put('spost/p1', post);
  await put('spost/p2', { ...post, title: 'Later', when: now + 3600e3, ok: true });
  // no key: nothing happens
  assert.deepEqual(await socialSweep(env, now), { off: true });
  env.COMPOSIO_API_KEY = 'ak_test';
  // not approved yet: nothing is posted
  await socialSweep(env, now);
  assert.equal(calls.length, 0);
  await put('spost/p1', { ...post, ok: true });
  const r1 = await socialSweep(env, now + 61e3);
  assert.equal(r1.did, 2);
  const ig = calls.filter(c => c.slug.startsWith('INSTAGRAM')), fb = calls.filter(c => c.slug.startsWith('FACEBOOK'));
  assert.ok(ig.every(c => !('ig_user_id' in c.a) || c.a.ig_user_id === SOC_IG));
  assert.ok(fb.length === 1 && fb[0].a.page_id === SOC_FB && fb[0].a.url === F + 'fimg01' && fb[0].a.message.startsWith('fb text') && (fb[0].a.message.match(/#\w+/g) || []).length <= 5);
  assert.equal(ig.filter(c => c.slug === 'INSTAGRAM_CREATE_MEDIA_CONTAINER' && c.a.is_carousel_item).length, 2);
  assert.ok(calls.every(c => c.key === 'ak_test'));
  // the later post isn't touched, and Instagram is still processing
  assert.ok(!calls.some(c => JSON.stringify(c.a).includes('Later')));
  let d = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs;
  let p1 = d.find(x => x.p === 'spost/p1').d;
  assert.equal(p1.res.ig.st, 'wait');
  assert.equal(p1.res.fb.st, 'done');
  assert.ok(d.some(x => x.p === 'snote/p1-fb' && x.d.ok && /facebook\.com/.test(x.d.link)));
  // next tick: Instagram finished, so it publishes; Facebook isn't posted twice
  status = 'FINISHED';
  const before = calls.length;
  await socialSweep(env, now + 125e3);
  const more = calls.slice(before);
  assert.ok(more.some(c => c.slug === 'INSTAGRAM_CREATE_POST' && c.a.ig_user_id === SOC_IG));
  assert.ok(!more.some(c => c.slug.startsWith('FACEBOOK')));
  d = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs;
  p1 = d.find(x => x.p === 'spost/p1').d;
  assert.equal(p1.res.ig.st, 'done');
  assert.equal(d.find(x => x.p === 'snote/p1-ig').d.link, 'https://www.instagram.com/p/abc/');
  // a failing platform is retried, then marked failed with a notice
  await put('spost/p3', { ...post, title: 'Broken', kind: 'reel', video: F + 'fvid01', images: [], ok: true, on: { ig: false, fb: true } });
  globalThis.fetch = async () => new Response(JSON.stringify({ successful: false, error: 'Page not allowed' }), { status: 200 });
  for (let i = 1; i <= 3; i++) await socialSweep(env, now + 200e3 + i * 61e3);
  d = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs;
  assert.equal(d.find(x => x.p === 'spost/p3').d.res.fb.st, 'fail');
  assert.match(d.find(x => x.p === 'snote/p3-fb').d.msg, /Facebook post failed: Page not allowed/);
  // the clock endpoint works from outside, without a sign-in
  const t = await handleApi(new Request(ORIGIN + '/api/social/tick', { method: 'POST' }), env);
  assert.equal(t.status, 200);
});

test('LinkedIn: only posts ticked for LinkedIn go there; videos upload natively; staff-only connect', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), mem = await signIn('m@example.org');
  const calls = [];
  globalThis.fetch = async (u, o) => {
    const url = String(u), slug = url.split('/').pop().split('?')[0], b = o && typeof o.body === 'string' ? JSON.parse(o.body) : {}, a = b.arguments || null;
    // LinkedIn's own video upload: the parts go straight to its upload addresses
    if (url.startsWith('https://www.linkedin.com/dms-uploads/')) { calls.push({ slug: 'LIPUT', url, bytes: [...new Uint8Array(o.body)] }); return new Response('', { status: 200, headers: { etag: 'e-' + url.slice(-2) } }); }
    if (slug === 'proxy') {
      const e = b.endpoint; calls.push({ slug: 'LI ' + e.replace('https://api.linkedin.com', '').split('?action=').join(' '), b });
      if (e.endsWith('/v2/userinfo')) return new Response(JSON.stringify({ status: 200, data: { sub: 'abc' } }));
      if (e.includes('initializeUpload')) return new Response(JSON.stringify({ status: 200, data: { value: { video: 'urn:li:video:V1', uploadToken: '', uploadInstructions: [
        { uploadUrl: 'https://www.linkedin.com/dms-uploads/u1', firstByte: 0, lastByte: 1 }, { uploadUrl: 'https://www.linkedin.com/dms-uploads/u2', firstByte: 2, lastByte: 3 }] } } }));
      if (e.includes('finalizeUpload')) return new Response(JSON.stringify({ status: 200, data: {} }));
      if (e.endsWith('/rest/posts')) return new Response(JSON.stringify({ status: 201, data: {}, headers: { 'x-restli-id': 'urn:li:share:77' } }));
    }
    calls.push({ slug, a, url });
    if (url.includes('/connected_accounts?')) return new Response(JSON.stringify({ items: [{ id: 'ca_li', toolkit: { slug: 'linkedin' }, status: 'ACTIVE' }] }));
    if (url.includes('/auth_configs')) return new Response(JSON.stringify({ items: [{ id: 'ac_li' }] }));
    if (url.endsWith('/connected_accounts/link')) return new Response(JSON.stringify({ redirect_url: 'https://connect.composio.dev/link/x' }));
    const data = slug.startsWith('FACEBOOK') ? { response_data: { id: SOC_FB + '_9' } } : { id: 'c' + calls.length };
    return new Response(JSON.stringify({ successful: true, data }), { status: 200 });
  };
  env.COMPOSIO_API_KEY = 'ak_test';
  await env.DB.prepare('INSERT INTO files(id,owner,type,data,created_at) VALUES (?1,?2,?3,?4,?5)').bind('fvidli000001', 'social', 'video/mp4', new Uint8Array([9, 8, 7, 6]), Date.now()).run();
  const F = 'https://themagpyemap.co.uk/api/file/', now = Date.now();
  const put = (p, d) => call('PUT', '/api/doc', { cookie: boss, body: { p, d } });
  const reel = { week: '2026-W51', when: now - 60e3, kind: 'reel', title: 'Pier', fb: 'Wigan Pier \u2014 a \u201Cgem\u201D', video: F + 'fvidli000001', cover: F + 'fimg01', images: [], ok: true };
  await put('spost/a', { ...reel, on: { ig: false, fb: true } });
  await put('spost/b', { ...reel, title: 'Pier 2', on: { ig: false, fb: false, li: true } });
  await socialSweep(env, now + 61e3);
  // one post (only the ticked one): who am I, start the upload, send both parts, finish, then the post with the video
  assert.deepEqual(calls.filter(c => c.slug.startsWith('LI')).map(c => c.slug), ['LI /v2/userinfo', 'LI /rest/videos initializeUpload', 'LIPUT', 'LIPUT', 'LI /rest/videos finalizeUpload', 'LI /rest/posts']);
  const init = calls.find(c => c.slug === 'LI /rest/videos initializeUpload').b;
  assert.equal(init.body.initializeUploadRequest.owner, 'urn:li:person:abc');
  assert.equal(init.body.initializeUploadRequest.fileSizeBytes, 4);
  assert.deepEqual(calls.filter(c => c.slug === 'LIPUT').map(c => c.bytes), [[9, 8], [7, 6]], 'the video goes up in the parts LinkedIn asked for');
  assert.deepEqual(calls.find(c => c.slug === 'LI /rest/videos finalizeUpload').b.body.finalizeUploadRequest.uploadedPartIds, ['e-u1', 'e-u2']);
  const post = calls.find(c => c.slug === 'LI /rest/posts').b;
  assert.equal(post.body.content.media.id, 'urn:li:video:V1');
  assert.ok(post.body.commentary.startsWith('Wigan Pier, a "gem"') && (post.body.commentary.match(/\{hashtag/g) || []).length <= 5);
  assert.equal(post.body.author, 'urn:li:person:abc');
  assert.ok(post.parameters.some(x => x.name === 'LinkedIn-Version' && x.type === 'header'));
  const d = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs;
  assert.equal(d.find(x => x.p === 'spost/b').d.res.li.st, 'done');
  assert.ok(d.some(x => x.p === 'snote/b-li' && /Posted on LinkedIn/.test(x.d.msg) && /linkedin\.com/.test(x.d.link)));
  assert.equal(liText({ fb: 'a\u200Bb \u2013 c\u2026' }), 'ab - c...');
  // the video only goes to LinkedIn's own upload addresses, never a look-alike
  for (const u of ['https://www.linkedin.com/dms-uploads/x', 'https://api.linkedin.com/x']) assert.ok(LI_UPLOAD_URL.test(u), u);
  for (const u of ['https://evillinkedin.com/x', 'https://linkedin.com.evil.io/x', 'http://www.linkedin.com/x', 'https://x.linkedin.com@evil.io/']) assert.ok(!LI_UPLOAD_URL.test(u), u);
  // connect and status are staff only, and the sign-in link only goes back to the staff member who asked
  assert.equal((await call('GET', '/api/social/links', { cookie: mem })).status, 403);
  assert.equal((await call('POST', '/api/social/connect', { cookie: mem, body: { app: 'linkedin' } })).status, 403);
  assert.equal((await call('POST', '/api/social/connect', { cookie: boss, body: { app: 'gmail' } })).status, 400);
  assert.equal((await call('POST', '/api/social/connect', { cookie: boss, body: { app: 'youtube' } })).j.url, 'https://connect.composio.dev/link/x');
  assert.equal((await call('GET', '/api/social/links', { cookie: boss })).j.apps.linkedin, 'ACTIVE');
  const c = await call('POST', '/api/social/connect', { cookie: boss, body: { app: 'linkedin' } });
  assert.equal(c.j.url, 'https://connect.composio.dev/link/x');
  // people found for LinkedIn and the on/off switch are staff only
  assert.equal((await call('PUT', '/api/doc', { cookie: mem, body: { p: 'lcfg/site', d: { on: true } } })).status, 403);
  assert.equal((await put('lcfg/site', { on: true })).status, 200);
});

test('Muse submissions: key needed, saved as pending with private photos, only staff approve or reject', async () => {
  const { env, call, signIn } = setup();
  env.MAGPYE_AI_KEY = 'k'.repeat(64);
  const b64 = Buffer.from(Uint8Array.from(JPG)).toString('base64');
  const entry = { source: 'muse', title: 'All Saints Church, Wigan', place_name: 'All Saints Church, Wigan', category: 'heritage', summary: 'The Bradshaigh tombs.', body_markdown: '# Heading\n\nFirst **bold** paragraph.\n\nSecond paragraph.', photos: [{ filename: 'a.jpg', caption: 'Tomb', data_base64: b64, content_type: 'image/jpeg' }] };
  const send = (body, key = env.MAGPYE_AI_KEY) => call('POST', '/api/ai-submissions', { body, headers: { authorization: 'Bearer ' + key, origin: 'https://muse.example' } });
  // no key, or the wrong key, is refused without saying why
  assert.equal((await call('POST', '/api/ai-submissions', { body: entry, headers: { origin: 'https://muse.example' } })).status, 401);
  assert.equal((await send(entry, 'wrong')).status, 401);
  // bad entries are refused with a reason
  assert.equal((await send({ ...entry, body_markdown: '' })).status, 400);
  assert.equal((await send({ ...entry, photos: Array(11).fill(entry.photos[0]) })).status, 400);
  assert.equal((await send({ ...entry, photos: [{ ...entry.photos[0], content_type: 'image/gif' }] })).status, 400);
  assert.equal((await send({ ...entry, photos: [{ ...entry.photos[0], data_base64: Buffer.from('not a photo at all').toString('base64') }] })).status, 400);
  // a good entry is saved as pending, never published
  const ok = await send(entry);
  assert.equal(ok.status, 202);
  assert.equal(ok.j.status, 'pending');
  const id = ok.j.id;
  const boss = await signIn('boss@example.org'), member = await signIn('m@example.org');
  const docs = (await call('GET', '/api/sync', { cookie: boss })).j.docs;
  const sub = docs.find(d => d.p === 'aisub/' + id).d;
  assert.equal(sub.status, 'pending');
  assert.equal(sub.photos.length, 1);
  assert.ok(!docs.some(d => d.p === 'pois/' + id), 'nothing goes on the map before approval');
  assert.ok(docs.some(d => d.p.startsWith('ailog/') && d.d.ok === false), 'refused attempts are logged');
  // members can't see the queue or the private photo; staff can
  assert.ok(!(await call('GET', '/api/sync', { cookie: member })).j.docs.some(d => d.p.startsWith('aisub/')));
  assert.equal((await call('GET', sub.photos[0].url)).status, 404);
  assert.equal((await call('GET', sub.photos[0].url, { cookie: member })).status, 404);
  assert.equal((await call('GET', sub.photos[0].url, { cookie: boss })).status, 200);
  // members (and Muse, which has no sign-in) can't approve; approval needs a pin
  assert.equal((await call('POST', '/api/ai-submissions/decide', { body: { id, ok: true, lat: 53.5456, lng: -2.6329 }, cookie: member })).status, 403);
  assert.equal((await call('POST', '/api/ai-submissions/decide', { body: { id, ok: true }, cookie: boss })).status, 400);
  const ap = await call('POST', '/api/ai-submissions/decide', { body: { id, ok: true, lat: 53.5456, lng: -2.6329, name: 'All Saints Church' }, cookie: boss });
  assert.equal(ap.status, 200);
  const after = (await call('GET', '/api/sync', { cookie: member })).j.docs;
  const poi = after.find(d => d.p === 'pois/' + id).d;
  assert.equal(poi.name, 'All Saints Church');
  assert.deepEqual(poi.story, ['Heading', 'First bold paragraph.', 'Second paragraph.']);
  assert.equal(poi.img, sub.photos[0].url);
  assert.equal((await call('GET', sub.photos[0].url)).status, 200, 'photos are public once approved');
  assert.equal((await call('POST', '/api/ai-submissions/decide', { body: { id, ok: false }, cookie: boss })).status, 409);
  // rejecting deletes the photos
  const two = await send({ ...entry, title: 'Second' });
  const sub2 = (await call('GET', '/api/sync', { cookie: boss })).j.docs.find(d => d.p === 'aisub/' + two.j.id).d;
  assert.equal((await call('POST', '/api/ai-submissions/decide', { body: { id: two.j.id, ok: false, why: 'Duplicate' }, cookie: boss })).status, 200);
  assert.equal((await call('GET', sub2.photos[0].url, { cookie: boss })).status, 404);
  const rej = (await call('GET', '/api/sync', { cookie: boss })).j.docs.find(d => d.p === 'aisub/' + two.j.id).d;
  assert.equal(rej.status, 'rejected');
  assert.equal(rej.text, undefined);
});

test('AI helper access: rotating code (main admin only) gives a 1-hour pass, once; entries still wait for review', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), member = await signIn('m@example.org');
  const ext = { origin: 'https://bot.example' };
  // members can't see or turn on codes
  assert.equal((await call('GET', '/api/ai-access/code', { cookie: member })).status, 403);
  assert.equal((await call('POST', '/api/ai-access/on', { body: {}, cookie: member })).status, 403);
  // codes are off until the main admin turns them on
  const off = await call('GET', '/api/ai-access/code', { cookie: boss });
  assert.equal(off.j.on, false); assert.equal(off.j.code, '');
  assert.equal((await call('POST', '/api/ai-access', { body: { code: '123456' }, headers: ext })).status, 401);
  const on = await call('POST', '/api/ai-access/on', { body: {}, cookie: boss });
  assert.equal(on.j.on, true); assert.match(on.j.code, /^\d{6}$/);
  // a wrong code is refused; the right one gives a pass, once
  const wrong = on.j.code === '000000' ? '111111' : '000000';
  assert.equal((await call('POST', '/api/ai-access', { body: { code: wrong }, headers: ext })).status, 401);
  const got = await call('POST', '/api/ai-access', { body: { code: on.j.code, name: 'Helper bot' }, headers: ext });
  assert.equal(got.status, 200); assert.ok(got.j.token.length > 20);
  assert.equal((await call('POST', '/api/ai-access', { body: { code: on.j.code }, headers: ext })).status, 401, 'a code works only once');
  // the pass sends an entry that waits for review, credited to the helper
  const b64 = Buffer.from(Uint8Array.from(JPG)).toString('base64');
  const sent = await call('POST', '/api/ai-submissions', { body: { title: 'Bot place', body_markdown: 'Text.', photos: [{ data_base64: b64, content_type: 'image/jpeg' }] }, headers: { ...ext, authorization: 'Bearer ' + got.j.token } });
  assert.equal(sent.status, 202);
  const sub = (await call('GET', '/api/sync', { cookie: boss })).j.docs.find(d => d.p === 'aisub/' + sent.j.id).d;
  assert.equal(sub.status, 'pending'); assert.equal(sub.by, 'AI helper: Helper bot');
  // the secret and the passes never reach a browser
  assert.ok(!(await call('GET', '/api/sync', { cookie: boss })).j.docs.some(d => /^ai(sec|pass)\//.test(d.p)));
  // the admin sees the pass; it stops working after an hour, or when the admin ends access
  assert.equal((await call('GET', '/api/ai-access/code', { cookie: boss })).j.passes.length, 1);
  const realNow = Date.now; Date.now = () => realNow() + 3601e3;
  assert.equal((await call('POST', '/api/ai-submissions', { body: { title: 'Late', body_markdown: 'x' }, headers: { ...ext, authorization: 'Bearer ' + got.j.token } })).status, 401);
  Date.now = realNow;
  await call('POST', '/api/ai-access/off', { body: {}, cookie: boss });
  assert.equal((await call('POST', '/api/ai-submissions', { body: { title: 'After off', body_markdown: 'x' }, headers: { ...ext, authorization: 'Bearer ' + got.j.token } })).status, 401);
  assert.equal((await call('GET', '/api/ai-access/code', { cookie: boss })).j.on, false);
});

test('site security: email checks, foreign attempts, 10-minute sweep with automatic safety mode, daily self-check', async () => {
  const { env, mail, call, signIn } = setup();
  // dangerous or throwaway emails are refused before anything is sent, and logged
  assert.ok(scanEmail('a<script>@x.com')); assert.ok(scanEmail('x@mailinator.com')); assert.ok(scanEmail("o'neil--@x.com"));
  assert.equal(scanEmail('sam.smith@example.co.uk'), null);
  mail.length = 0;
  assert.equal((await call('POST', '/api/auth/start', { body: { email: 'bot@mailinator.com' } })).status, 400);
  assert.equal(mail.length, 0);
  let ev = await env.DB.prepare("SELECT data FROM docs WHERE coll='secev'").all();
  assert.equal(ev.results.length, 1); assert.match(ev.results[0].data, /throwaway/);
  const boss = await signIn('boss@example.org'), joe = await signIn('joe@example.org');
  // a sign-in attempt from abroad is logged but still allowed...
  assert.equal((await call('POST', '/api/auth/start', { body: { email: 'far@example.org' }, headers: { 'cf-ipcountry': 'FR' } })).status, 200);
  ev = await env.DB.prepare("SELECT data FROM docs WHERE coll='secev' AND data LIKE '%foreign%'").all();
  assert.equal(ev.results.length, 1); assert.match(ev.results[0].data, /"country":"FR"/);
  // ...until the main admin switches on "UK only"; only the main admin may change that
  assert.equal((await call('PUT', '/api/doc', { cookie: joe, body: { p: 'secstat/cfg', d: { foreignBlock: true } } })).status, 403);
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'secstat/cfg', d: { foreignBlock: true } } })).status, 200);
  assert.equal((await call('POST', '/api/auth/start', { body: { email: 'far@example.org' }, headers: { 'cf-ipcountry': 'FR' } })).status, 403);
  // staff aren't blocked when travelling
  assert.notEqual((await call('POST', '/api/invite', { cookie: boss, body: { email: 'pal@example.org' }, headers: { 'cf-ipcountry': 'ES' } })).status, 403);
  // the sweep: 5 blocked emails or photos in 10 minutes switches safety mode on and emails the main admin
  const now = Date.now(), before = now - SEC_SWEEP_MS;
  for (let i = 0; i < 5; i++) await secEvent(env, 'email', { why: 'test' }, before);
  mail.length = 0;
  const r = await secSweep(env, now);
  assert.equal(r.status, 'red');
  assert.ok(mail.some(m => /Safety mode switched on/.test(m.subject)));
  assert.equal(await secSweep(env, now + 1000), null, 'runs at most every 10 minutes');
  // in safety mode new uploads are paused for members, but staff carry on
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9]);
  assert.equal((await call('POST', '/api/file', { cookie: joe, body: jpg, headers: { 'content-type': 'image/jpeg' } })).status, 503);
  assert.equal((await call('POST', '/api/file', { cookie: boss, body: jpg, headers: { 'content-type': 'image/jpeg' } })).status, 200);
  // existing members can still sign in during safety mode
  assert.equal((await call('POST', '/api/auth/start', { body: { email: 'joe@example.org' } })).status, 200);
  // the main admin reopens the site
  assert.equal((await call('PUT', '/api/doc', { cookie: boss, body: { p: 'secstat/lock', d: { until: 0, liftedBy: 'boss' } } })).status, 200);
  assert.equal((await call('POST', '/api/file', { cookie: joe, body: jpg, headers: { 'content-type': 'image/jpeg' } })).status, 200);
  // the daily self-check
  const checks = secSelfCheck({ ...env, STRIPE_WEBHOOK_SECRET: 'whsec_x' });
  assert.ok(checks.every(c => c.ok), JSON.stringify(checks.filter(c => !c.ok)));
  assert.equal(secSelfCheck(env).find(c => /Payment/.test(c.name)).ok, false);
});

test('contacts import: event invites, decline stops future emails, details form, free draw gives 14 days', async () => {
  const { env, mail, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), joe = await signIn('joe@example.org');
  const contacts = [{ email: 'ann@example.org', first: 'Ann', last: 'Lee' }, { email: 'bob@example.org', first: 'Bob' }, { email: 'joe@example.org' }, { email: 'bad@mailinator.com' }, { email: 'nope' }, { email: 'ANN@example.org' }];
  assert.equal((await call('POST', '/api/invite/import', { cookie: joe, body: { contacts, consent: true } })).status, 403);
  assert.equal((await call('POST', '/api/invite/import', { cookie: boss, body: { contacts } })).status, 400, 'needs the consent tick');
  assert.equal((await call('POST', '/api/invite/import', { cookie: boss, body: { contacts: Array.from({ length: 21 }, (_, i) => ({ email: `p${i}@example.org` })), consent: true } })).status, 400);
  mail.length = 0;
  const r = await call('POST', '/api/invite/import', { cookie: boss, body: { contacts, consent: true } });
  assert.equal(r.status, 200); assert.equal(r.j.sent, 2);
  assert.deepEqual(r.j.skipped.map(x => x.why).sort(), ['already has an account', 'failed the safety check', 'listed twice', 'not a valid email'].sort());
  assert.equal(mail.length, 2); assert.match(mail[0].subject, /opening event/); assert.match(mail[0].text, /14-day trial/); assert.match(mail[0].text, /decline/);
  const links = m => ({ open: (m.text.match(/https:\S+\/api\/invite\/open\?\S+/) || [])[0], no: (m.text.match(/https:\S+\/api\/invite\/decline\?\S+/) || [])[0] });
  const ann = links(mail.find(m => m.to[0] === 'ann@example.org')), bob = links(mail.find(m => m.to[0] === 'bob@example.org'));
  // Bob declines: invite closed, and a later import skips him
  const dec = await call('GET', bob.no.replace(ORIGIN, ''));
  assert.equal(dec.status, 200); assert.match(await dec.r.text().catch(() => '') || 'ok', /ok|No problem/);
  const again = await call('POST', '/api/invite/import', { cookie: boss, body: { contacts: [{ email: 'bob@example.org' }], consent: true } });
  assert.equal(again.j.sent, 0); assert.match(again.j.skipped[0].why, /declined/);
  // Ann accepts with her details, which enters her into the draw
  const page = await call('GET', ann.open.replace(ORIGIN, ''));
  assert.equal(page.status, 200);
  const q = new URL(ann.open).searchParams, form = new URLSearchParams({ i: q.get('i'), t: q.get('t'), first: 'Annie', last: 'Lee', age16: '1', agree: '1' });
  const acc = await handleAcc(env, form);
  assert.equal(acc.status, 303);
  const inv = JSON.parse((await env.DB.prepare("SELECT data FROM docs WHERE coll='minv' AND data LIKE '%ann@example.org%'").first()).data);
  assert.equal(inv.status, 'accepted'); assert.equal(inv.first, 'Annie'); assert.ok(inv.draw);
  // only the main admin runs the draw; the winner gets 14 free days automatically
  assert.equal((await call('POST', '/api/invite/draw', { cookie: joe, body: {} })).status, 403);
  const d = await call('POST', '/api/invite/draw', { cookie: boss, body: {} });
  assert.equal(d.status, 200); assert.equal(d.j.email, 'ann@example.org'); assert.equal(d.j.entrants, 1);
  const memb = JSON.parse((await env.DB.prepare("SELECT data FROM docs WHERE path=?1").bind('memb/' + inv.uid).first()).data);
  assert.equal(memb.on, true); assert.equal(memb.until, d.j.until);
  assert.equal((await call('POST', '/api/invite/draw', { cookie: boss, body: {} })).status, 400, 'a winner is not drawn twice');
});
async function handleAcc(env, form) {
  return handleApi(new Request(ORIGIN + '/api/invite/accept', { method: 'POST', headers: { origin: ORIGIN, 'sec-fetch-site': 'same-origin', 'content-type': 'application/x-www-form-urlencoded' }, body: form.toString() }), env);
}

test('automatic weekly draw (Sundays from 8pm UK) emails the winner; unfinished sign-ups are listed for staff', async () => {
  const { env, mail, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), joe = await signIn('joe@example.org');
  // someone asks for a code and never enters it
  await call('POST', '/api/auth/start', { body: { email: 'lost@example.org' } });
  assert.equal((await call('GET', '/api/signup/stuck', { cookie: joe })).status, 403);
  const st = await call('GET', '/api/signup/stuck', { cookie: boss });
  assert.deepEqual(st.j.people.map(x => x.email), ['lost@example.org'], 'members who finished signing in are not listed');
  // staff can resend a fresh code or remove the unfinished sign-up
  assert.equal((await call('POST', '/api/signup/stuck', { cookie: joe, body: { email: 'lost@example.org', action: 'resend' } })).status, 403);
  mail.length = 0;
  assert.equal((await call('POST', '/api/signup/stuck', { cookie: boss, body: { email: 'lost@example.org', action: 'resend' } })).status, 200);
  assert.ok(mail.some(m => m.to[0] === 'lost@example.org' && /sign-in code/.test(m.subject)), 'a new code is emailed');
  assert.equal((await call('POST', '/api/signup/stuck', { cookie: boss, body: { email: 'joe@example.org', action: 'delete' } })).status, 404, 'real members cannot be removed this way');
  assert.equal((await call('POST', '/api/signup/stuck', { cookie: boss, body: { email: 'lost@example.org', action: 'delete' } })).status, 200);
  assert.equal((await call('GET', '/api/signup/stuck', { cookie: boss })).j.people.length, 0, 'removed from the list');
  // one entrant in the draw
  const uid = (await env.DB.prepare("SELECT id FROM users WHERE email='joe@example.org'").first()).id;
  await env.DB.prepare("INSERT INTO docs(path,coll,data,t,del,by_user) VALUES('minv/iAbCdEfGhIjKl','minv',?1,1,0,'t')").bind(JSON.stringify({ email: 'joe@example.org', first: 'Joe', kind: 'event', status: 'accepted', uid })).run();
  assert.equal(await autoDraw(env, Date.parse('2026-12-16T21:00:00Z')), null, 'not on a Wednesday');
  assert.equal(await autoDraw(env, Date.parse('2026-12-13T19:30:00Z')), null, 'not before 8pm on Sunday');
  mail.length = 0;
  const r = await autoDraw(env, Date.parse('2026-12-13T20:30:00Z'));
  assert.equal(r.email, 'joe@example.org');
  assert.ok(mail.some(m => m.to[0] === 'joe@example.org' && /won 14 days free/.test(m.subject)));
  assert.equal(await autoDraw(env, Date.parse('2026-12-13T22:00:00Z')), null, 'only once per Sunday');
  const memb = JSON.parse((await env.DB.prepare('SELECT data FROM docs WHERE path=?1').bind('memb/' + uid).first()).data);
  assert.equal(memb.on, true);
});

test('visitors abroad never switch safety mode on just by being abroad; signed-in members abroad are not even logged', async () => {
  const { env, call, signIn } = setup();
  const joe = await signIn('joe@example.org'), now = Date.now();
  for (let i = 0; i < 30; i++) await secEvent(env, 'foreign', { country: 'AU', path: '/api/auth/start' }, now - SEC_SWEEP_MS);
  const r = await secSweep(env, now);
  assert.equal(r.status, 'green'); assert.equal(r.why.length, 0);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9]);
  const before = (await env.DB.prepare("SELECT count(*) n FROM docs WHERE coll='secev'").first()).n;
  assert.equal((await call('POST', '/api/file', { cookie: joe, body: jpg, headers: { 'content-type': 'image/jpeg', 'cf-ipcountry': 'US' } })).status, 200);
  assert.equal((await env.DB.prepare("SELECT count(*) n FROM docs WHERE coll='secev'").first()).n, before);
  // but a flood of sign-in attempts from anywhere does switch it on
  for (let i = 0; i < 300; i++) await secCount(env, 'anon', now);
  const f = await secSweep(env, now + SEC_SWEEP_MS);
  assert.equal(f.status, 'red'); assert.match(f.why[0], /flood/);
});

test('security: a second safety trip in 24 hours stays on until 2 quiet hours, then lifts itself', async () => {
  const { env, mail: sent } = setup();
  {
    let t = Date.UTC(2026, 11, 14, 10);
    const flood = async at => { for (let i = 0; i < 300; i++) await secCount(env, 'anon', at); };
    await flood(t); t += SEC_SWEEP_MS; let r = await secSweep(env, t);
    assert.equal(r.status, 'red');
    let lock = JSON.parse((await env.DB.prepare("SELECT data FROM docs WHERE path='secstat/lock'").first()).data);
    assert.equal(lock.extended, false); assert.ok(lock.until - t <= 30 * 60e3);
    // second trip 3 hours later, same day: extended
    t += 3 * 3600e3; await flood(t); t += SEC_SWEEP_MS; r = await secSweep(env, t);
    lock = JSON.parse((await env.DB.prepare("SELECT data FROM docs WHERE path='secstat/lock'").first()).data);
    assert.equal(lock.extended, true); assert.ok(lock.until - t > 864e5);
    assert.ok(sent.some(m => /Extended safety mode/.test(m.subject)));
    // 1 quiet hour later: still on
    t += 3600e3; r = await secSweep(env, t);
    assert.equal(r.status, 'red');
    // 2 quiet hours after the last attack: lifts itself and emails
    t += 3600e3 + 1000; r = await secSweep(env, t);
    assert.equal(r.status, 'green');
    lock = JSON.parse((await env.DB.prepare("SELECT data FROM docs WHERE path='secstat/lock'").first()).data);
    assert.equal(lock.until, 0); assert.match(lock.liftedBy, /2 quiet hours/);
    assert.ok(sent.some(m => /open again/.test(m.subject)));
  }
});

test('From the archives: featured + top 6 for everyone, every article for paying members and staff', async () => {
  const { env, call, signIn } = setup();
  globalThis.MAGPYE_ARTICLES = [{ slug: 'a', t: 'Test article', cat: 'People', when: '1900', sum: 's', p: ['full text'], src: [] }];
  const boss = await signIn('boss@example.org'), free = await signIn('free@example.org'), trial = await signIn('trial@example.org'), paid = await signIn('paid@example.org');
  const idOf = async c => (await call('GET', '/api/me', { cookie: c })).j.id;
  const put = async (c, m) => env.DB.prepare("INSERT INTO docs (path, coll, data, t) VALUES (?1, 'memb', ?2, 0)").bind('memb/' + await idOf(c), JSON.stringify(m)).run();
  await put(trial, { on: true, until: '2099-01-01', free: true });
  await put(paid, { on: true });
  const v0 = await call('GET', '/api/articles');
  assert.equal(v0.status, 200, 'signed-out visitors can open the archives');
  assert.equal(v0.j.all, false); assert.equal(v0.j.articles[0].p[0], 'full text', 'one of the top 6, so visitors read it in full');
  // Steve (1 Jan 2027): visitors read the featured story and the top 6; the rest are previews with no text
  const many = Array.from({ length: 9 }, (_, i) => ({ slug: 's' + i, t: 'Story ' + i, cat: i < 5 ? 'People' : 'Sport', when: '1900', sum: 'sum ' + i, p: ['text ' + i], src: [], audio: 'fa0123456789abcdef'.slice(0, 16) }));
  many[8].feat = true; many[8].img = { src: '/img/arc/x.jpg', alt: 'x' };
  globalThis.MAGPYE_ARTICLES = many;
  const v = (await call('GET', '/api/articles')).j.articles, open = v.filter(a => !a.locked).map(a => a.slug);
  assert.deepEqual(open, ['s0', 's1', 's2', 's3', 's4', 's5', 's8'], 'the featured story plus the first 6 in page order are open');
  const lk = v.find(a => a.slug === 's6');
  assert.ok(lk.locked && lk.p.length === 0 && !lk.audio && lk.t === 'Story 6' && lk.sum === 'sum 6', 'others are previews: title and summary only');
  for (const c of [free, trial]) { const r = await call('GET', '/api/articles', { cookie: c }); assert.equal(r.status, 200); assert.equal(r.j.all, false, 'free members and free trial days get the same as visitors'); }
  const pa = await call('GET', '/api/articles', { cookie: paid });
  assert.ok(pa.j.all && pa.j.articles.every(a => !a.locked && a.p.length), 'paying members read every story');
  globalThis.MAGPYE_ARTICLES = [{ slug: 'a', t: 'Test article', cat: 'People', when: '1900', sum: 's', p: ['full text'], src: [] }];
  const p = await call('GET', '/api/articles', { cookie: paid });
  assert.equal(p.status, 200); assert.equal(p.j.articles[0].p[0], 'full text');
  assert.equal((await call('GET', '/api/articles', { cookie: boss })).status, 200, 'staff can read them');
  // stories waiting in arcq stay hidden; approved ones in arcp join the list, cleaned
  await env.DB.prepare("INSERT INTO docs (path, coll, data, t) VALUES ('arcq/x', 'arcq', ?1, 1)").bind(JSON.stringify({ slug: 'waiting', t: 'Waiting story', p: ['secret draft'] })).run();
  await env.DB.prepare("INSERT INTO docs (path, coll, data, t) VALUES ('arcp/y', 'arcp', ?1, 2)").bind(JSON.stringify({ slug: 'pit', t: 'Pit story', cat: 'Industry and work', p: ['<b>text</b>'], src: [['Film', 'javascript:alert(1)'], ['Wiki', 'https://en.wikipedia.org/wiki/X']], loc: { name: 'Westhoughton', lat: 53.55, lng: -2.52 }, evil: 1 })).run();
  const q = (await call('GET', '/api/articles', { cookie: paid })).j.articles;
  assert.ok(!q.some(a => a.slug === 'waiting'), 'pending stories are never sent');
  const pit = q.find(a => a.slug === 'pit');
  assert.ok(pit && pit.p[0] === '<b>text</b>' && !('evil' in pit), 'approved story is added, unknown fields dropped (text is escaped when shown)');
  assert.deepEqual(pit.src, [['Wiki', 'https://en.wikipedia.org/wiki/X']], 'only https sources are kept');
  assert.equal(pit.loc.name, 'Westhoughton');
  const good = cleanStory({ slug: 'x', t: 'X', p: ['y'], img: { src: 'https://upload.wikimedia.org/a.jpg', alt: 'a', credit: 'Me, CC BY-SA 4.0', link: 'https://commons.wikimedia.org/wiki/File:A.jpg' } });
  assert.equal(good.img.credit, 'Me, CC BY-SA 4.0', 'Commons pictures are kept with their credit');
  assert.equal(cleanStory({ slug: 'x', t: 'X', p: ['y'], img: { src: '/img/arc/x.jpg', credit: 'AI picture', ai: true } }).img.ai, true, 'AI pictures keep their AI label');
  assert.equal(cleanStory({ slug: 'x', t: 'X', p: ['y'], img: { src: 'https://evil.example/a.jpg' } }).img, undefined, 'pictures from other sites are dropped');
  await env.DB.prepare("INSERT INTO docs (path, coll, data, t) VALUES ('arcloc/a', 'arcloc', ?1, 3)").bind(JSON.stringify({ name: 'Wigan Pier', lat: 53.54, lng: -2.64 })).run();
  const pins = (await call('GET', '/api/articles/pins')).j.pins;
  assert.deepEqual(pins.map(x => x.slug).sort(), ['a', 'pit'], 'signed-out visitors get pins for located stories only');
  assert.ok(pins.every(x => !('p' in x)), 'pins never carry the full text');
  assert.equal(pins.find(x => x.slug === 'a').loc.name, 'Wigan Pier', 'a staff-set location is used');
  const mem = { id: 'm1', admin: false };
  assert.equal(allowed('arcq/x', 'read', mem), false, 'members cannot read waiting stories');
  assert.equal(allowed('arcp/y', 'read', mem), false, 'approved stories only reach members through /api/articles');
  delete globalThis.MAGPYE_ARTICLES;
});

test('widget feed: counts only, no names or emails', async () => {
  const { call, signIn } = setup();
  await signIn('one@example.org'); await signIn('two@example.org');
  const r = await call('GET', '/api/widget/today');
  assert.equal(r.status, 200);
  assert.equal(r.j.signups, 2); assert.equal(r.j.week.length, 7); assert.equal(r.j.week[6], 2);
  assert.equal(typeof r.j.members, 'number'); assert.equal(typeof r.j.waiting, 'number');
  assert.ok(!/@|example/.test(JSON.stringify(r.j)), 'no emails in the feed');
});

test('archive read-aloud audio: paying members and staff only, and iPhone range requests work', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), joe = await signIn('joe@example.org');
  const bytes = new Uint8Array(1000).map((_, i) => i % 256);
  await env.DB.prepare("INSERT INTO files(id,owner,type,data,created_at) VALUES('fa0123456789abcd','arcaudio','audio/mpeg',?1,1)").bind(bytes.subarray(0, 600)).run();
  await env.DB.prepare("INSERT INTO files(id,owner,type,data,created_at) VALUES('fa0123456789abcd.001','arcaudio','audio/mpeg',?1,1)").bind(bytes.subarray(600)).run();
  const get = async (cookie, range) => handleApi(new Request(ORIGIN + '/api/file/fa0123456789abcd', { headers: { ...(cookie ? { cookie } : {}), ...(range ? { range } : {}) } }), env);
  assert.equal((await get()).status, 404, 'not for visitors');
  assert.equal((await get(joe)).status, 404, 'not for free members');
  const full = await get(boss);
  assert.equal(full.status, 200); assert.equal((await full.arrayBuffer()).byteLength, 1000, 'pieces are joined');
  const part = await get(boss, 'bytes=0-1');
  assert.equal(part.status, 206); assert.equal(part.headers.get('content-range'), 'bytes 0-1/1000');
  assert.deepEqual([...new Uint8Array(await part.arrayBuffer())], [0, 1]);
  const tail = await get(boss, 'bytes=990-');
  assert.equal(tail.status, 206); assert.equal((await tail.arrayBuffer()).byteLength, 10);
});

test('TCCN enquiries: thank-you and team emails, opt-in follow-ups on day 2 and 7, stop link, staff-only', async () => {
  const { env, mail, call, signIn } = setup();
  const TC = 'https://thecrossnetwork.co.uk', DAY = 864e5;
  let ip = 10;
  const send = async (body, origin = TC) => {
    const r = await handleApi(new Request(ORIGIN + '/api/tccn/lead', { method: 'POST', headers: { origin, 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.' + (ip++) }, body: JSON.stringify(body) }), env);
    return { status: r.status, j: await r.json() };
  };
  const good = { first: 'Jo', email: 'Jo@Example.org', needs: ['websites', 'drone', 'nonsense'], when: 'month', src: '/web-design', msg: 'Need a site for my cafe', agree: true, follow: true };
  assert.equal((await send(good, 'https://evil.example')).status, 403);
  assert.equal((await send({ ...good, needs: [] })).status, 400);
  assert.equal((await send({ ...good, agree: false })).status, 400);
  assert.equal((await send({ ...good, email: 'nope' })).status, 400);
  assert.equal((await send({ ...good, msg: 'see javascript:alert(1)' })).status, 400);
  const before = mail.length;
  // honeypot: looks fine to the bot, saves nothing, sends nothing
  assert.equal((await send({ ...good, website: 'http://spam' })).status, 200);
  assert.equal(mail.length, before);
  const ok = await send(good);
  assert.equal(ok.status, 200);
  const sent = mail.slice(before);
  assert.equal(sent.length, 2);
  const thanks = sent.find(m => JSON.stringify(m.to).includes('jo@example.org')), team = sent.find(m => m.subject.includes('New TCCN enquiry'));
  // the team's copy is a priority email (Steve, 26 Dec 2026); the customer's thank-you is not
  assert.match(team.subject, /^🔴 PRIORITY/); assert.equal(team.headers && team.headers.Importance, 'high'); assert.ok(!thanks.headers);
  assert.match(thanks.text, /You asked about: A website, Drone and aerial work\./);
  assert.match(thanks.text, /api\/tccn\/lead\/stop\?i=l[a-z0-9]+&k=/);
  assert.ok(JSON.stringify(team.to).includes('info@thecrossnetwork.co.uk') && team.text.includes('Need a site for my cafe'));
  assert.match(team.text, /When: In the next month/); assert.match(team.text, /Came from: \/web-design/);
  // staff only
  const mem = await signIn('m@example.org'), boss = await signIn('boss@example.org');
  assert.ok(!(await call('GET', '/api/sync?since=0', { cookie: mem })).j.docs.some(d => d.p.startsWith('tlead/')));
  const lead = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(d => d.p.startsWith('tlead/'));
  assert.deepEqual(lead.d.needs, ['websites', 'drone']);
  assert.equal(lead.d.email, 'jo@example.org');
  assert.ok(!('stop' in lead.d));
  // follow-ups: nothing on day 1, the first on day 2, the second on day 7, then no more
  const t0 = lead.d.t, n0 = mail.length;
  assert.deepEqual(await leadSweep(env, t0 + DAY), { sent: 0 });
  assert.deepEqual(await leadSweep(env, t0 + 2 * DAY + 60e3), { sent: 1 });
  assert.equal(mail.at(-1).subject, 'A little more about what we can do');
  assert.match(mail.at(-1).text, /Drone and aerial work: Drone roof checks/);
  assert.equal(await leadSweep(env, t0 + 2 * DAY + 60e3), null); // at most one check an hour (same moment, so the same clock-hour window whatever the time of day)
  assert.deepEqual(await leadSweep(env, t0 + 7 * DAY + 60e3), { sent: 1 });
  assert.match(mail.at(-1).text, /last follow-up/);
  assert.deepEqual(await leadSweep(env, t0 + 9 * DAY), { sent: 0 });
  assert.equal(mail.length, n0 + 2);
  // without the tick, no follow-ups; the stop link works and a wrong one doesn't
  await send({ ...good, email: 'sam@example.org', follow: false });
  await send({ ...good, email: 'pat@example.org' });
  const stopUrl = mail.slice().reverse().find(m => JSON.stringify(m.to).includes('pat@example.org')).text.match(/https:\/\/themagpyemap\.co\.uk(\/api\/tccn\/lead\/stop\?\S+)/)[1];
  const bad = await handleApi(new Request(ORIGIN + stopUrl.replace(/k=[^&]+/, 'k=' + 'x'.repeat(24))), env);
  assert.equal(bad.status, 400);
  const good2 = await handleApi(new Request(ORIGIN + stopUrl), env);
  assert.equal(good2.status, 200);
  assert.match(await good2.text(), /won’t send you any more/);
  const n1 = mail.length;
  assert.deepEqual(await leadSweep(env, Date.now() + 3 * DAY), { sent: 0 });
  assert.equal(mail.length, n1);
  // one email can't flood the box
  await send({ ...good, email: 'lots@example.org' }); await send({ ...good, email: 'lots@example.org' }); await send({ ...good, email: 'lots@example.org' });
  assert.equal((await send({ ...good, email: 'lots@example.org' })).status, 429);
});

test('map messages: a new "Message us" message is emailed to the team as a priority email, only once', async () => {
  const { mail, call, signIn } = setup();
  const jo = await signIn('jo@example.org'), me = (await call('GET', '/api/me', { cookie: jo })).j;
  const uid = me.uid || me.id || (me.user && (me.user.uid || me.user.id));
  assert.ok(uid, 'signed-in id');
  const msg = { k: 'c1', type: 'contact', topic: 'drone', title: 'Book a drone operator', name: 'Jo', email: 'jo@example.org', note: 'Can you film our fun day?', t: Date.now() };
  const before = mail.length;
  assert.equal((await call('PUT', '/api/doc', { cookie: jo, body: { p: 'flags/' + uid, d: { items: [msg] } } })).status, 200);
  const sent = mail.slice(before);
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /^🔴 PRIORITY: New message from The Magpye Map: Book a drone operator/);
  assert.ok(JSON.stringify(sent[0].to).includes('info@thecrossnetwork.co.uk') && sent[0].text.includes('Can you film our fun day?'));
  assert.equal(sent[0].headers.Importance, 'high'); assert.equal(sent[0].reply_to, 'jo@example.org');
  // a line break in the title can't reach the subject line
  const b2 = mail.length;
  assert.equal((await call('PUT', '/api/doc', { cookie: jo, body: { p: 'flags/' + uid, d: { items: [msg, { ...msg, k: 'c2', title: 'Hi\r\nBcc: x@evil.example' }] } } })).status, 200);
  assert.ok(!/[\r\n]/.test(mail[b2].subject));
  // saving again (or adding a non-message report) doesn't email again
  const n = mail.length;
  assert.equal((await call('PUT', '/api/doc', { cookie: jo, body: { p: 'flags/' + uid, d: { items: [msg, { ...msg, k: 'c2' }, { k: 'p1', type: 'photo', t: Date.now() }] } } })).status, 200);
  assert.equal(mail.length, n);
});

test('The Magpye Map Facebook page gets only posts ticked for it, and nothing else', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org');
  const calls = [];
  globalThis.fetch = async (u, o) => {
    const slug = String(u).split('/').pop(), a = JSON.parse(o.body).arguments;
    calls.push({ slug, a });
    return new Response(JSON.stringify({ successful: true, data: { response_data: { id: a.page_id + '_7' } } }), { status: 200 });
  };
  env.COMPOSIO_API_KEY = 'ak_test';
  const F = 'https://themagpyemap.co.uk/api/file/', now = Date.now();
  const put = (p, d) => call('PUT', '/api/doc', { cookie: boss, body: { p, d } });
  const base = { week: '2026-W52', when: now - 60e3, kind: 'post', title: 'X', ig: 'i', fb: 'f', images: [F + 'fimg01'], ok: true };
  await put('spost/a', { ...base, title: 'Unticked', on: { ig: false, fb: false } });
  await put('spost/b', { ...base, title: 'Ticked', on: { ig: false, fb: false, fbm: true } });
  await socialSweep(env, now + 61e3);
  const pages = calls.filter(c => c.slug.startsWith('FACEBOOK')).map(c => c.a.page_id);
  assert.deepEqual(pages, [SOC_FBM], 'only the ticked post goes to The Magpye Map page');
  assert.equal(SOC_FBM, '1195424350512418');
});

test('posting does at most two platform steps per run, so it stays under Cloudflare\'s 50-call limit; the next run carries on', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org');
  const calls = [];
  globalThis.fetch = async (u, o) => {
    const slug = String(u).split('/').pop(), a = JSON.parse(o.body).arguments;
    calls.push({ slug, a });
    if (slug === 'proxy') return new Response(JSON.stringify({ error: { message: 'Too many subrequests.' } }), { status: 500 });
    if (String(u).includes('/connected_accounts?')) return new Response(JSON.stringify({ items: [{ id: 'ca_tt', toolkit: { slug: 'tiktok' }, status: 'ACTIVE' }] }));
    return new Response(JSON.stringify({ successful: true, data: { response_data: { id: a.page_id + '_7' } } }), { status: 200 });
  };
  env.COMPOSIO_API_KEY = 'ak_test';
  const F = 'https://themagpyemap.co.uk/api/file/', now = Date.now();
  const put = (p, d) => call('PUT', '/api/doc', { cookie: boss, body: { p, d } });
  await put('spost/three', { week: '2026-W52', when: now - 60e3, kind: 'post', title: 'Three', ig: 'i', fb: 'f', images: [F + 'fimg01'], ok: true, on: { ig: false, fb: true, fbm: true, yt: false } });
  await put('spost/four', { week: '2026-W52', when: now - 30e3, kind: 'post', title: 'Four', ig: 'i', fb: 'f', images: [F + 'fimg01'], ok: true, on: { ig: false, fb: true, yt: false } });
  const r1 = await socialSweep(env, now + 61e3);
  assert.equal(r1.did, SOC_STEPS_PER_TICK);
  assert.equal(r1.more, true);
  assert.equal(calls.filter(c => c.slug.startsWith('FACEBOOK')).length, 2, 'two steps in the first run');
  await socialSweep(env, now + 125e3);
  assert.equal(calls.filter(c => c.slug.startsWith('FACEBOOK')).length, 3, 'the next run carries on');
  // a failed TikTok check shows the real reason, not "isn't connected"
  await put('spost/tt', { week: '2026-W52', when: now + 126e3, kind: 'reel', title: 'TT', ig: 'i', fb: 'f', video: F + 'fvid0000001', cover: F + 'fimg01', ok: true, on: { ig: false, fb: false, tt: true, yt: false } });
  await socialSweep(env, now + 190e3);
  const tt = (await call('GET', '/api/sync?since=0', { cookie: boss })).j.docs.find(x => x.p === 'spost/tt').d.res.tt;
  assert.match(tt.err, /Couldn’t check TikTok just now/);
});

test('R2 storage: files whose contents moved to R2 are served from there, with iPhone-style ranges, and private ones stay private', async () => {
  const { env, call, signIn } = setup();
  const store = new Map();
  env.MEDIA = {
    async head(k) { return store.has(k) ? { size: store.get(k).length } : null; },
    async get(k, o = {}) { const b = store.get(k); if (!b) return null; const r = o.range ? b.slice(o.range.offset, o.range.offset + o.range.length) : b;
      return { body: new Response(r).body, async arrayBuffer() { return r.buffer.slice(r.byteOffset, r.byteOffset + r.length); } }; },
    async delete(ks) { for (const k of [].concat(ks)) store.delete(k); },
  };
  const bytes = new Uint8Array([10, 11, 12, 13, 14, 15, 16, 17]);
  store.set('fr2video00001', bytes); store.set('fr2private001', new Uint8Array([9, 9]));
  const ins = (id, owner, type) => env.DB.prepare('INSERT INTO files(id,owner,type,data,created_at) VALUES (?1,?2,?3,?4,?5)').bind(id, owner, type, new Uint8Array(0), Date.now()).run();
  await ins('fr2video00001', 'staff', 'video/mp4');
  await ins('fr2private001', AI_PEND + 'ai123', 'image/jpeg');
  const raw = (path, headers = {}) => handleApi(new Request(ORIGIN + path, { headers: { 'x-magpye': '1', origin: ORIGIN, ...headers } }), env);
  const full = await raw('/api/file/fr2video00001');
  assert.equal(full.status, 200);
  assert.deepEqual([...new Uint8Array(await full.arrayBuffer())], [...bytes]);
  const part = await raw('/api/file/fr2video00001', { range: 'bytes=2-4' });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), 'bytes 2-4/8');
  assert.deepEqual([...new Uint8Array(await part.arrayBuffer())], [12, 13, 14]);
  assert.equal((await call('GET', '/api/file/fr2private001')).status, 404, 'a private photo stays private');
  const boss = await signIn('boss@example.org');
  assert.equal((await call('GET', '/api/file/fr2private001', { cookie: boss })).status, 200, 'staff can see it');
  await r2Delete(env, ['fr2video00001']);
  assert.equal(store.has('fr2video00001'), false);
});

test('the payment log is readable by the main admin only (it vanished from the admin panel once when a comment swallowed its rule)', () => {
  const owner = { id: 'o1', admin: true, owner: true }, staff = { id: 's1', admin: true }, member = { id: 'm1' };
  assert.equal(allowed('payev/evt_1', 'read', owner), true);
  assert.equal(allowed('payev/evt_1', 'read', member), false);
  assert.equal(allowed('payev/evt_1', 'write', member), false);
  assert.equal(allowed('payev/evt_1', 'read', null), false);
  assert.equal(allowed('payev/evt_1', 'read', staff), false);
});


test('PDF place import: only staff can upload a PDF, it stays private, and pieces join back together', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), member = await signIn('m@example.org');
  const pdf = new TextEncoder().encode('%PDF-1.4 first piece ');
  const h = { 'content-type': 'application/pdf' };
  assert.equal((await call('POST', '/api/file', { body: pdf, cookie: member, headers: h })).status, 415, 'members can\'t upload PDFs');
  assert.equal((await call('POST', '/api/file', { body: new TextEncoder().encode('<html>not a pdf'), cookie: boss, headers: h })).status, 415, 'only real PDFs');
  const up = await call('POST', '/api/file', { body: pdf, cookie: boss, headers: h });
  assert.equal(up.status, 200);
  const two = await call('POST', '/api/file', { body: new TextEncoder().encode('second piece'), cookie: boss, headers: { ...h, 'x-part': '1', 'x-file-id': up.j.id } });
  assert.equal(two.status, 200);
  assert.equal((await call('GET', up.j.url)).status, 404, 'not public');
  assert.equal((await call('GET', up.j.url, { cookie: member })).status, 404, 'not for members');
  const got = await call('GET', up.j.url, { cookie: boss });
  assert.equal(got.status, 200);
  assert.equal(got.r.headers.get('cache-control'), 'private, no-store');
  // the job record: staff only
  // CSV and Excel files are accepted too, but only if they look like one
  const csv = await call('POST', '/api/file', { body: new TextEncoder().encode('Name,Town\nHaigh Hall,Wigan\n'), cookie: boss, headers: { 'content-type': 'text/csv' } });
  assert.equal(csv.status, 200);
  assert.equal((await call('GET', csv.j.url)).status, 404, 'CSV is private too');
  const XL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  assert.equal((await call('POST', '/api/file', { body: new Uint8Array([0x50, 0x4b, 3, 4, 20, 0]), cookie: boss, headers: { 'content-type': XL } })).status, 200);
  assert.equal((await call('POST', '/api/file', { body: new TextEncoder().encode('not a zip'), cookie: boss, headers: { 'content-type': XL } })).status, 415);
  assert.equal((await call('POST', '/api/file', { body: new Uint8Array([65, 0, 66]), cookie: boss, headers: { 'content-type': 'text/csv' } })).status, 415, 'binary is not a CSV');
  assert.equal((await call('POST', '/api/file', { body: new TextEncoder().encode('a,b'), cookie: member, headers: { 'content-type': 'text/csv' } })).status, 415, 'members can\'t upload CSVs');
  assert.equal(allowed('pdfimp/pabc123', 'read', { id: 'm1' }), false);
  assert.equal(allowed('pdfimp/pabc123', 'write', { id: 'm1' }), false);
  assert.equal(allowed('pdfimp/pabc123', 'write', { id: 's1', admin: true }), true);
  void env;
});

test('an approved place with an AI picture keeps its AI label and never becomes a feed photo', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org');
  const id = 'aipdftest1234';
  await env.DB.prepare("INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,'aisub',?2,1,0,'pdf-import')").bind('aisub/' + id, JSON.stringify({ status: 'pending', source: 'pdf', aiPic: true, title: 'Test hall', place: 'Test hall', text: 'A hall.', summary: 'A hall.', photos: [{ url: '/api/file/fabcdefghij12', name: 'p.jpg', caption: 'This is an AI generated picture - add your own' }], t: 1 })).run();
  const r = await call('POST', '/api/ai-submissions/decide', { body: { id, ok: true, lat: 53.5, lng: -2.6 }, cookie: boss });
  assert.equal(r.status, 200);
  const docs = (await call('GET', '/api/sync', { cookie: boss })).j.docs;
  const poi = docs.find(d => d.p === 'pois/' + id).d;
  assert.equal(poi.imgAi, true);
  assert.equal(poi.by, 'Magpye Map');
  assert.ok(!docs.some(d => d.p === 'posts/' + id), 'no feed photo from an AI picture');
});

test('an approved place keeps each photo credit and names the AI helper that sent it', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org');
  const id = 'aipasstest1234';
  await env.DB.prepare("INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,'aisub',?2,1,0,'muse')").bind('aisub/' + id, JSON.stringify({ status: 'pending', source: 'pass', by: 'AI helper: Robin', title: 'Old mill', place: 'Old mill', text: 'A mill.', summary: 'A mill.',
    photos: [{ url: '/api/file/fabcdefghij12', name: 'a.jpg', caption: 'Photo: Jane Smith, CC BY-SA 4.0, Wikimedia Commons' }, { url: '/api/file/fabcdefghij34', name: 'b.jpg', caption: '' }], t: 1 })).run();
  const r = await call('POST', '/api/ai-submissions/decide', { body: { id, ok: true, lat: 53.5, lng: -2.6 }, cookie: boss });
  assert.equal(r.status, 200);
  const docs = (await call('GET', '/api/sync', { cookie: boss })).j.docs;
  const poi = docs.find(d => d.p === 'pois/' + id).d;
  assert.equal(poi.by, 'AI helper: Robin', 'credited to the helper that sent it, not Muse');
  assert.deepEqual(poi.caps, ['Photo: Jane Smith, CC BY-SA 4.0, Wikimedia Commons', '']);
  assert.deepEqual(docs.find(d => d.p === 'posts/' + id).d.caps, poi.caps, 'the feed photo keeps its credit too');
});

test('the place list for AI helpers shows public places only, as plain text anyone can read', async () => {
  const { env } = setup();
  globalThis.MAGPYE_PLACES = [['Wigan Pier Basin', 'wigan-pier-basin', 53.5426, -2.6418, 'Quest site']];
  const add = (p, d) => env.DB.prepare("INSERT INTO docs(path,coll,data,t,del,by_user) VALUES(?1,?2,?3,1,0,'x')").bind(p, p.split('/')[0], JSON.stringify(d)).run();
  await add('pois/ok1', { name: 'New Hall | Ince', cat: 'heritage', lat: 53.53, lng: -2.61 });
  await add('pois/hid1', { name: 'Secret bunker', cat: 'heritage', lat: 53.5, lng: -2.6, hidden: true });
  await add('aisub/aiwaiting123', { status: 'pending', title: 'Waiting place', lat: 53.4, lng: -2.5 });
  const r = await handleApi(new Request(ORIGIN + '/api/places.txt'), env);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/plain/);
  const t = await r.text();
  assert.match(t, /Wigan Pier Basin \| Quest site \| 53\.54260, -2\.64180 \| https:\/\/themagpyemap\.co\.uk\/places\/wigan-pier-basin\//);
  assert.match(t, /New Hall Ince \| heritage/, 'a | in a name can\'t break the columns');
  assert.ok(!/Secret bunker/.test(t), 'hidden places stay hidden');
  assert.ok(!/Waiting place/.test(t), 'nothing waiting for review');
  const j = await (await handleApi(new Request(ORIGIN + '/api/places.txt?format=json'), env)).json();
  assert.equal(j.count, 2);
  delete globalThis.MAGPYE_PLACES;
});

test('failed posts: moved to the next free time, only the failed platform retried, at most 3 times, never when held', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org');
  const now = Date.now(), H = 3600e3;
  const put = (p, d) => call('PUT', '/api/doc', { cookie: boss, body: { p, d } });
  const get = async p => JSON.parse((await env.DB.prepare('SELECT data FROM docs WHERE path=?1').bind(p).first()).data);
  const base = { week: '2026-W52', kind: 'pic', title: 'X', ig: 'c', fb: 'f', ok: true };
  await put('spost/busy', { ...base, when: now + 30 * 60e3 }); // another post already planned in 30 minutes
  await put('spost/bad', { ...base, when: now - H, res: { ig: { st: 'done', id: '1' }, fb: { st: 'fail', err: 'Unable to fetch video file from URL' } } });
  await put('spost/held', { ...base, when: now - H, failHold: true, res: { fb: { st: 'fail', err: 'x' } } });
  await put('spost/fine', { ...base, when: now - H, res: { ig: { st: 'done' }, fb: { st: 'done' } } });
  await put('spost/notok', { ...base, ok: false, when: now - H, res: { fb: { st: 'fail', err: 'x' } } });
  await put('spost/noacct', { ...base, when: now - H, res: { ig: { st: 'done' }, li: { st: 'fail', err: 'No connected account found for user ID magpye-site for toolkit linkedin' } }, on: { li: true } });
  assert.equal(await socRetry(env, now), 1, 'only the approved, failed, not-held post moves (an unconnected account isn\'t retried)');
  const b = await get('spost/bad');
  assert.equal(b.res.ig.st, 'done', 'Instagram, which worked, is kept so it is not posted twice');
  assert.equal(b.res.fb, undefined, 'Facebook is cleared so it is tried again');
  assert.equal(b.resched, 1);
  assert.equal(b.fails[0].plat, 'fb');
  assert.equal(b.origWhen, now - H);
  assert.ok(b.when >= now + 20 * 60e3, 'no sooner than 20 minutes away');
  assert.ok(Math.abs(b.when - (now + 30 * 60e3)) >= 50 * 60e3, 'not on top of another planned post');
  assert.equal((await get('spost/held')).resched, undefined, 'a held post is left alone');
  // fails again twice more: then it stops moving and waits for Steve
  for (let i = 2; i <= 4; i++) { const d = await get('spost/bad'); await put('spost/bad', { ...d, when: now - H, res: { ...d.res, fb: { st: 'fail', err: 'again' } } }); await socRetry(env, now); }
  const c = await get('spost/bad');
  assert.equal(c.resched, 3, 'stops after 3 tries');
  assert.equal(c.res.fb.st, 'fail', 'the last failure stays for the Failed box');
  assert.ok((await socNextFree(env, now)) > now);
});

test('YouTube: map videos go only to OMG Exploring, TCCN videos only to The CIC Insider, never another channel', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org');
  const calls = []; let accounts = [], quota = false;
  const CH = { own1: ['UC' + 'a'.repeat(22), 'OMG Exploring'], a1: ['UC' + 'a'.repeat(22), 'OMG Exploring'], a2: ['UC' + 'b'.repeat(22), 'The CIC Insider'], a3: ['UC' + 'c'.repeat(22), 'Someone Else'] };
  globalThis.fetch = async (u, o = {}) => {
    u = String(u);
    if (u.includes('/connected_accounts?')) return new Response(JSON.stringify({ items: accounts }), { status: 200 });
    if (u.endsWith('/files/upload/request')) { const a = JSON.parse(o.body); calls.push({ slug: 'UPREQ', a }); return new Response(JSON.stringify({ key: 'k/' + a.md5, new_presigned_url: 'https://s3.example/put' }), { status: 200 }); }
    if (u === 'https://s3.example/put') { calls.push({ slug: 'PUT' }); return new Response('', { status: 200 }); }
    // step 2 of YouTube's own upload: the video itself goes to the upload address YouTube gave back
    if (u.startsWith('https://www.googleapis.com/upload/youtube/v3/videos?upload_id=')) { const acct = u.split('upload_id=U_')[1]; calls.push({ slug: 'YTPUT', acct, bytes: [...new Uint8Array(o.body)] }); return new Response(JSON.stringify({ id: 'yt_' + acct }), { status: 200 }); }
    const slug = u.split('/').pop(), b = JSON.parse(o.body || '{}');
    calls.push({ slug, acct: b.connected_account_id, a: b.arguments });
    // step 1 of YouTube's own upload, through Composio's pass-through: title etc., YouTube answers with an upload address
    if (slug === 'proxy' && b.endpoint.includes('/upload/youtube/v3/videos?uploadType=resumable')) {
      calls[calls.length - 1] = { slug: 'YTINIT', acct: b.connected_account_id, a: b.body.snippet, b };
      return new Response(JSON.stringify({ status: 200, data: {}, headers: { location: 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=U_' + b.connected_account_id } }), { status: 200 });
    }
    // "which channel is this?" goes straight to YouTube through Composio's pass-through
    if (slug === 'proxy') assert.match(b.endpoint, /youtube\/v3\/channels\?part=snippet&mine=true/);
    if (slug === 'proxy' && quota) return new Response(JSON.stringify({ status: 403, data: { error: { message: 'The request cannot be completed because you have exceeded your quota.' } } }), { status: 200 });
    if (slug === 'proxy') { const [id, title] = CH[b.connected_account_id]; return new Response(JSON.stringify({ status: 200, data: { items: [{ id, snippet: { title } }] } }), { status: 200 }); }
    if (slug === 'YOUTUBE_UPLOAD_VIDEO') return new Response(JSON.stringify({ successful: true, data: { response_data: { id: 'yt_' + b.connected_account_id } } }), { status: 200 });
    return new Response(JSON.stringify({ successful: true, data: { response_data: { id: 'x_1' } } }), { status: 200 });
  };
  env.COMPOSIO_API_KEY = 'ak_test';
  const F = 'https://themagpyemap.co.uk/api/file/', now = Date.now();
  const put = (p, d) => call('PUT', '/api/doc', { cookie: boss, body: { p, d } });
  const get = async p => JSON.parse((await env.DB.prepare('SELECT data FROM docs WHERE path=?1').bind(p).first()).data);
  for (const [id, b] of [['fvid0000001', [1, 2, 3, 4]], ['fvidomg00001', [5, 6, 7]]]) await env.DB.prepare('INSERT INTO files(id,owner,type,data,created_at) VALUES (?1,?2,?3,?4,?5)').bind(id, 'social', 'video/mp4', new Uint8Array(b), Date.now()).run();
  const base = { week: '2026-W52', when: now - 60e3, kind: 'reel', title: 'X', ig: 'Caption #Wigan', fb: 'f', video: F + 'fvid0000001', cover: F + 'fimg01', ok: true, on: { ig: false, fb: false } };
  // nothing connected: YouTube isn't tried at all, so nothing lands in the Failed box
  assert.deepEqual(await ytChannels(env, now, true), {});
  await put('spost/early', { ...base, title: 'Before connecting' });
  await socialSweep(env, now + 61e3);
  assert.equal((await get('spost/early')).res?.yt, undefined);
  assert.equal(calls.filter(c => c.slug === 'YTINIT').length, 0);
  // three accounts connected, one of them not Steve's channel
  accounts = ['a3', 'a1', 'a2'].map(id => ({ id, status: 'ACTIVE', toolkit: { slug: 'youtube' } }));
  const ch = await ytChannels(env, now, true);
  assert.deepEqual(Object.fromEntries(Object.entries(ch).map(([k, v]) => [k, v.acct])), { mm: 'a1', tc: 'a2' });
  await put('spost/mm', { ...base, title: 'Map video', when: now + 1e3, ytVideo: F + 'fvidomg00001' });
  await put('spost/textreel', { ...base, title: 'Old-style text video', when: now + 1500 }); // no OMG copy: never goes to OMG Exploring
  await put('spost/tc', { ...base, title: 'TCCN advert', brand: 'tccn', when: now + 2e3 });
  await socialSweep(env, now + 200e3);
  const up = calls.filter(c => c.slug === 'YTINIT');
  assert.deepEqual(up.map(c => c.a.title.split(' #')[0] + '>' + c.acct).sort(), ['Map video>a1', 'TCCN advert>a2'], 'only the story video with its OMG copy, and the TCCN advert');
  const omg = up.find(c => c.acct === 'a1');
  assert.equal(omg.b.method, 'POST');
  assert.equal(omg.b.body.status.privacyStatus, 'public');
  assert.deepEqual(omg.b.parameters.find(x => x.name === 'X-Upload-Content-Length'), { name: 'X-Upload-Content-Length', type: 'header', value: '3' });
  assert.match(omg.a.description, /OMG Exploring is affiliated with The Magpye Map/);
  assert.equal(omg.a.title.match(/#Shorts/g).length, 1, '#Shorts only once');
  // YouTube gets the video file itself: the OMG copy (with its ending card) for OMG Exploring, the advert for The CIC Insider
  const sent = calls.filter(c => c.slug === 'YTPUT');
  assert.deepEqual(sent.find(c => c.acct === 'a1').bytes, [5, 6, 7], 'OMG Exploring gets the copy with the ending card');
  assert.deepEqual(sent.find(c => c.acct === 'a2').bytes, [1, 2, 3, 4]);
  assert.equal((await get('spost/mm')).res.yt.id, 'yt_a1');
  assert.equal((await get('spost/textreel')).res?.yt, undefined);
  // a YouTube account connected, but not the right channel: the video goes to the Failed box with the reason, not skipped quietly
  accounts = [{ id: 'a3', status: 'ACTIVE', toolkit: { slug: 'youtube' } }];
  assert.deepEqual(await ytChannels(env, now + 300e3, true), {});
  await put('spost/lost', { ...base, title: 'Lost channel', when: now + 3 * 3600e3, ytVideo: F + 'fvidomg00001' });
  await socialSweep(env, now + 3 * 3600e3 + 60e3);
  const lost = (await get('spost/lost')).res.yt;
  assert.equal(lost.n, 1, 'recorded as a failed try, retried later and shown in the Failed box after 3');
  assert.match(lost.err, /OMG Exploring/);
  assert.ok(!calls.some(c => (c.slug === 'YTINIT' || c.slug === 'YTPUT') && c.acct === 'a3'), 'never the other channel');
  // YouTube's shared daily allowance used up: the Failed box says so plainly
  accounts = [{ id: 'a1', status: 'ACTIVE', toolkit: { slug: 'youtube' } }]; quota = true;
  await ytChannels(env, now + 5 * 3600e3, true);
  await put('spost/quota', { ...base, title: 'Quota day', when: now + 5 * 3600e3, ytVideo: F + 'fvidomg00001' });
  await socialSweep(env, now + 5 * 3600e3 + 60e3);
  assert.equal((await get('spost/quota')).res.yt.err, YT_QUOTA_MSG);
  // the same channel connected through Steve's own Google key as well: only that one is used (own daily allowance)
  quota = false;
  accounts = [{ id: 'a1', status: 'ACTIVE', toolkit: { slug: 'youtube' }, auth_config: { id: 'ac_shared', is_composio_managed: true } },
    { id: 'own1', status: 'ACTIVE', toolkit: { slug: 'youtube' }, auth_config: { id: 'ac_own', is_composio_managed: false } }];
  const before = calls.length;
  assert.equal((await ytChannels(env, now + 6 * 3600e3, true)).mm.acct, 'own1');
  assert.ok(!calls.slice(before).some(c => c.acct === 'a1'), 'the shared-key account is not even asked');
  assert.equal((await get('spost/mm')).res.yt.ch, 'OMG Exploring');
  assert.equal((await get('spost/tc')).res.yt.ch, 'The CIC Insider');
});

test('TikTok gets only videos ticked for it, only on The Cross Network account (checked with TikTok\'s own user info), as a draft', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org');
  const calls = []; let who = SOC_TT;
  globalThis.fetch = async (u, o = {}) => {
    u = String(u);
    if (u.startsWith('https://s3.example/')) { calls.push({ slug: 'PUT', bytes: o.body.length }); return new Response('', { status: 200 }); }
    if (u.endsWith('/files/upload/request')) { calls.push({ slug: 'UPREQ', a: JSON.parse(o.body) }); return new Response(JSON.stringify({ key: 'k/1', new_presigned_url: 'https://s3.example/put' }), { status: 200 }); }
    const slug = u.split('/').pop(), a = JSON.parse(o.body || '{}').arguments;
    calls.push({ slug, a });
    if (u.includes('/connected_accounts?')) return new Response(JSON.stringify({ items: [{ id: 'ca_tt', toolkit: { slug: 'tiktok' }, status: 'ACTIVE' }] }));
    if (slug === 'proxy') { const b = JSON.parse(o.body); calls[calls.length - 1].ep = b.endpoint; return new Response(JSON.stringify({ status: 200, data: { data: { user: { username: who, display_name: 'The Cross Community Network' } } } })); }
    if (slug === 'TIKTOK_UPLOAD_VIDEO') return new Response(JSON.stringify({ successful: true, data: { publish_id: 'v_inbox_1' } }), { status: 200 });
    return new Response(JSON.stringify({ successful: true, data: { response_data: { id: 'x_1' } } }), { status: 200 });
  };
  env.COMPOSIO_API_KEY = 'ak_test';
  await env.DB.prepare('INSERT INTO files(id,owner,type,data,created_at) VALUES (?1,?2,?3,?4,?5)').bind('fvid0000001', 'staff', 'video/mp4', new Uint8Array([1, 2, 3, 4]), Date.now()).run();
  const F = 'https://themagpyemap.co.uk/api/file/', now = Date.now();
  const put = (p, d) => call('PUT', '/api/doc', { cookie: boss, body: { p, d } });
  const base = { week: '2026-W52', when: now - 60e3, kind: 'reel', title: 'X', ig: 'Caption #Wigan', fb: 'f', video: F + 'fvid0000001', cover: F + 'fimg01', ok: true };
  await put('spost/old', { ...base, title: 'Not ticked (approved before TikTok)', on: { ig: false, fb: false } });
  await put('spost/tt', { ...base, title: 'Ticked', on: { ig: false, fb: false, tt: true } });
  await socialSweep(env, now + 61e3);
  const up = calls.filter(c => c.slug === 'TIKTOK_UPLOAD_VIDEO');
  assert.equal(up.length, 1, 'only the ticked video goes to TikTok');
  assert.equal(up[0].a.publish, false, 'it lands in drafts, never posted straight out');
  assert.ok(calls.some(c => c.slug === 'proxy' && /open\.tiktokapis\.com\/v2\/user\/info\/.*username/.test(c.ep)), 'the account name came from TikTok');
  assert.ok(up[0].a.caption.startsWith('Caption') && up[0].a.caption.includes('#Wigan') && up[0].a.caption.match(/#\w+/g).length <= 6);
  assert.equal(calls.find(c => c.slug === 'PUT').bytes, 4, 'our own stored video is what gets sent');
  const done = JSON.parse((await env.DB.prepare("SELECT data FROM docs WHERE path='spost/tt'").first()).data);
  assert.equal(done.res.tt.st, 'done');
  // a different TikTok account: nothing is sent
  calls.length = 0; who = 'someone.else';
  await put('spost/tt2', { ...base, title: 'Wrong account', when: now + 120e3, on: { ig: false, fb: false, tt: true } });
  await socialSweep(env, now + 200e3 + 61e3);
  assert.ok(calls.some(c => c.slug === 'proxy'), 'the account was checked');
  assert.equal(calls.filter(c => c.slug === 'TIKTOK_UPLOAD_VIDEO' || c.slug === 'PUT').length, 0, 'never sent to another account');
  assert.equal(SOC_TT, 'the.cross.network');
});

test('a large video stored in pieces is served whole and by range, one piece at a time (big Reels failed to reach Facebook)', async () => {
  const { env } = setup();
  const get = (range) => handleApi(new Request(ORIGIN + '/api/file/fbigvid0001', { headers: range ? { range } : {} }), env);
  const P = 2 * 1024 * 1024, mk = (n, v) => new Uint8Array(n).fill(v);
  await env.DB.prepare('INSERT INTO files(id,owner,type,data,created_at) VALUES (?1,?2,?3,?4,?5)').bind('fbigvid0001', 'social', 'video/mp4', mk(P, 1), Date.now()).run();
  for (const [k, v] of [['001', 2], ['002', 3], ['003', 4]]) await env.DB.prepare('INSERT INTO files(id,owner,type,data,created_at) VALUES (?1,?2,?3,?4,?5)').bind('fbigvid0001.' + k, 'social', '', k === '003' ? mk(1000, v) : mk(P, v), Date.now()).run();
  const total = 3 * P + 1000;
  const r = await get();
  assert.equal(r.status, 200);
  const all = new Uint8Array(await r.arrayBuffer());
  assert.equal(all.length, total);
  assert.equal(r.headers.get('content-length'), String(total));
  assert.deepEqual([all[0], all[P], all[2 * P], all[3 * P], all[total - 1]], [1, 2, 3, 4, 4]);
  const g = await get(`bytes=${P - 2}-${P + 1}`);
  assert.equal(g.status, 206);
  assert.equal(g.headers.get('content-range'), `bytes ${P - 2}-${P + 1}/${total}`);
  assert.deepEqual([...new Uint8Array(await g.arrayBuffer())], [1, 1, 2, 2], 'a range across two pieces');
  const t = await get('bytes=-3');
  assert.deepEqual([...new Uint8Array(await t.arrayBuffer())], [4, 4, 4]);
});

test('discoveries wait hidden until staff approve their day, then show on the map list; the AI list always has them', async () => {
  const { env, call, signIn } = setup();
  const boss = await signIn('boss@example.org'), member = await signIn('someone@example.org');
  const add = (id, d) => env.DB.prepare('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES (?1,?2,?3,?4,0,?5)').bind('disc/' + id, 'disc', JSON.stringify(d), Date.now(), 'finder').run();
  const base = { lat: 53.5, lng: -2.6, cat: 'ancient', kind: 'barrow', about: 'A Bronze Age round barrow.', src: 'https://www.openstreetmap.org/way/123', st: 'pending' };
  await add('osmw123', { ...base, n: 'Old Barrow', batch: '2026-12-24' });
  await add('osmn456', { ...base, n: 'Stone | Circle', cat: 'folk', kind: 'legend-stone', batch: '2026-12-24' });
  await add('osmn789', { ...base, n: 'Other Day', batch: '2026-12-25' });
  await env.DB.prepare('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES (?1,?2,?3,?4,0,?5)').bind('discpic/map', 'discpic', JSON.stringify({ pics: { barrow: 'fkindbarrow01', 'bad key!': 'x' } }), Date.now(), 'finder').run();
  let r = await call('GET', '/api/discoveries');
  assert.equal(r.j.rows.length, 0, 'nothing public while waiting');
  assert.deepEqual(r.j.pics, { barrow: 'fkindbarrow01' });
  assert.equal((await call('GET', '/api/discoveries/one?id=osmw123')).status, 404, 'waiting words are hidden from the public');
  assert.equal((await call('GET', '/api/discoveries/review', { cookie: member })).status, 403);
  assert.equal((await call('POST', '/api/discoveries/approve', { cookie: member, body: { batch: '2026-12-24' } })).status, 403);
  assert.equal(allowed('disc/osmw123', 'read', { id: 'm1' }), false, 'members cannot read them directly');
  assert.equal(allowed('disc/osmw123', 'write', { id: 'm1' }), false);
  assert.equal(allowed('disc/osmw123', 'read', null), false);
  assert.equal(allowed('pstory/s1', 'read', null), true, 'place stories are public');
  assert.equal(allowed('pstory/s1', 'write', { id: 'm1' }), false, 'members send theirs for checking instead');
  assert.equal(allowed('pstory/s1', 'write', { id: 'a1', admin: true }), true);
  assert.equal(allowed('disc/osmw123', 'write', { id: 'a1', admin: true }), true, 'staff can fix or remove one');
  const rv = await call('GET', '/api/discoveries/review?batch=2026-12-24&n=5', { cookie: boss });
  assert.equal(rv.j.sample.length, 2);
  assert.ok(rv.j.batches.some(x => x.b === '2026-12-25' && x.st === 'pending'));
  const l1 = await call('GET', '/api/discoveries/review?list=1&batch=2026-12-24&n=1&off=0', { cookie: boss });
  assert.deepEqual(l1.j.sample.map(x => x.n), ['Old Barrow'], 'list mode goes A to Z');
  assert.equal(l1.j.pics.barrow, 'fkindbarrow01', 'with the kind pictures');
  const l2 = await call('GET', '/api/discoveries/review?list=1&batch=2026-12-24&n=1&off=1', { cookie: boss });
  assert.deepEqual(l2.j.sample.map(x => x.n), ['Stone | Circle'], 'the next page');
  const ap = await call('POST', '/api/discoveries/approve', { cookie: boss, body: { batch: '2026-12-24' } });
  assert.equal(ap.j.approved, 2);
  r = await call('GET', '/api/discoveries');
  assert.deepEqual(r.j.rows.map(x => x[0]).sort(), ['osmn456', 'osmw123'], 'only the approved day shows');
  assert.deepEqual(r.j.rows.find(x => x[0] === 'osmw123'), ['osmw123', 'Old Barrow', 53.5, -2.6, 'ancient', 'barrow']);
  const one = await call('GET', '/api/discoveries/one?id=osmw123');
  assert.equal(one.j.about, 'A Bronze Age round barrow.');
  assert.equal(one.j.src, 'https://www.openstreetmap.org/way/123');
  const txt = await (await handleApi(new Request(ORIGIN + '/api/places.txt'), env)).text();
  assert.ok(txt.includes('Old Barrow | Discovery: barrow |'));
  assert.ok(txt.includes('Other Day | Discovery: barrow (waiting) |'), 'waiting ones too, so they are not found twice');
  assert.ok(txt.includes('Stone Circle | Discovery: legend-stone'), 'the | in a name is cleaned');
  // old villages (Steve, 28 Dec 2026): a named set approved on its own, with facts reworded from Wikipedia
  await add('vheptonstall', { ...base, n: 'Heptonstall', cat: 'village', kind: 'old-village', src: 'https://en.wikipedia.org/wiki/Heptonstall', batch: 'villages-2026-12-28' });
  await add('vbad', { ...base, n: 'Bad Link', cat: 'village', kind: 'old-village', src: 'https://evil.example/wiki/x', batch: 'villages-2026-12-28' });
  const vr = await call('GET', '/api/discoveries/review?list=1&batch=villages-2026-12-28&n=5', { cookie: boss });
  assert.deepEqual(vr.j.sample.map(x => x.n), ['Bad Link', 'Heptonstall'], 'a named set can be listed');
  assert.equal((await call('POST', '/api/discoveries/approve', { cookie: boss, body: { batch: 'villages-<b>' } })).status, 400, 'bad set names are refused');
  assert.equal((await call('POST', '/api/discoveries/approve', { cookie: boss, body: { batch: 'villages-2026-12-28' } })).j.approved, 2);
  r = await call('GET', '/api/discoveries');
  assert.ok(r.j.rows.some(x => x[0] === 'vheptonstall' && x[4] === 'village'), 'villages show on their own layer');
  assert.ok(r.j.rows.some(x => x[0] === 'osmn789') === false, 'the other day is still waiting');
  assert.equal((await call('GET', '/api/discoveries/one?id=vheptonstall')).j.src, 'https://en.wikipedia.org/wiki/Heptonstall', 'Wikipedia links are kept');
  assert.equal((await call('GET', '/api/discoveries/one?id=vbad')).j.src, '', 'other links are dropped');
  // WW1 & WW2 defences (Defence of Britain Archive) and Subterranea Britannica places (Steve, 30 Dec 2026)
  await add('dob176', { ...base, n: 'Anti-invasion defence site, Matlock', cat: 'dob', kind: 'frontline-place', src: 'https://archaeologydataservice.ac.uk/archives/view/dob/ai_full_r.cfm?refno=176', batch: 'dobn-2026-12-30' });
  await add('sbchislehurst', { ...base, n: 'Chislehurst Caves', cat: 'under', kind: 'cave', src: 'https://www.subbrit.org.uk/sites/chislehurst-caves/', batch: 'subbrit-2026-12-30' });
  assert.equal((await call('POST', '/api/discoveries/approve', { cookie: boss, body: { batch: 'dobn-2026-12-30' } })).j.approved, 1, 'an area of defences is approved on its own');
  assert.equal((await call('POST', '/api/discoveries/approve', { cookie: boss, body: { batch: 'subbrit-2026-12-30' } })).j.approved, 1);
  r = await call('GET', '/api/discoveries');
  assert.ok(r.j.rows.some(x => x[0] === 'dob176' && x[4] === 'dob') && r.j.rows.some(x => x[0] === 'sbchislehurst' && x[4] === 'under'), 'both new layers are listed');
  assert.equal((await call('GET', '/api/discoveries/one?id=dob176')).j.src, 'https://archaeologydataservice.ac.uk/archives/view/dob/ai_full_r.cfm?refno=176', 'the archive record link is kept');
  assert.equal((await call('GET', '/api/discoveries/one?id=sbchislehurst')).j.src, 'https://www.subbrit.org.uk/sites/chislehurst-caves/', 'the Subterranea Britannica link is kept');
});

// ---------- email list: double opt-in from the map, TheCrossNetwork site and plain forms ----------
test('email list: confirm by email, unsubscribe link, robots and bad lists refused', async () => {
  const { env, mail, call } = setup();
  mail.length = 0;
  const j = (body, h = {}) => call('POST', '/api/list/join', { body, headers: { 'x-magpye': '', ...h } });
  assert.equal((await j({ email: 'bad', lists: ['mm'] })).status, 400);
  assert.equal((await j({ email: 'sam@example.org', lists: ['nonsense'] })).status, 400, 'must choose a real list');
  const bot = await j({ email: 'bot@example.org', lists: ['mm'], web: 'http://spam' });
  assert.equal(bot.status, 200); assert.equal(mail.length, 0, 'robots get no email');
  const r = await j({ email: 'Sam@Example.org', first: 'Sam', lists: ['mm', 'tc'], src: 'map' });
  assert.equal(r.status, 200); assert.equal(mail.length, 1);
  assert.deepEqual(mail[0].to, ['sam@example.org']);
  const yes = /https:\/\/[^\s]+\/api\/list\/confirm\?i=[^\s&]+&k=[^\s]+/.exec(mail[0].text)[0], stop = /https:\/\/[^\s]+\/api\/list\/stop\?i=[^\s&]+&k=[^\s]+/.exec(mail[0].text)[0];
  const rows = async () => (await env.DB.prepare("SELECT data FROM docs WHERE coll='nl'").all()).results.map(x => JSON.parse(x.data));
  assert.equal((await rows())[0].st, 'wait', 'not on the list until confirmed');
  assert.equal((await rows())[0].kh.length > 10 && !(await rows())[0].tok, true, 'only a hash of the link is kept');
  const bad = await handleApi(new Request(yes.replace(/k=[^&]+$/, 'k=wrong')), env);
  assert.equal(bad.status, 400);
  const ok = await handleApi(new Request(yes), env);
  assert.equal(ok.status, 200); assert.match(await ok.text(), /on the list/);
  assert.equal((await rows())[0].st, 'on');
  mail.length = 0;
  assert.equal((await j({ email: 'sam@example.org', lists: ['tc'] })).status, 200);
  assert.equal(mail.length, 0, 'already on the list: no second confirm email');
  const off = await handleApi(new Request(stop), env);
  assert.equal(off.status, 200); assert.equal((await rows())[0].st, 'off');
  // a plain HTML form (no scripts) gets a page back
  const fd = new FormData(); fd.append('email', 'pat@example.org'); fd.append('lists', 'tc'); fd.append('src', 'tccn-footer');
  const page = await handleApi(new Request(ORIGIN + '/api/list/join', { method: 'POST', body: fd }), env);
  assert.equal(page.status, 200); assert.match(page.headers.get('content-type'), /text\/html/); assert.match(await page.text(), /thecrossnetwork\.co\.uk/);
  // TheCrossNetwork site may send it from its own pages
  const pre = await call('OPTIONS', '/api/list/join', { headers: { origin: 'https://thecrossnetwork.co.uk', 'access-control-request-method': 'POST' } });
  assert.equal(pre.status, 204);
  assert.equal(allowed('nl/x', 'read', { id: 'm1' }), false, 'members never see the list');
  assert.equal(allowed('nl/x', 'read', { id: 'a1', admin: true }), true);
});

test('cams: paying members can list live cameras; ended or bad ones are left out, and members cannot change the list', async () => {
  const { env, call, signIn } = setup();
  await env.DB.prepare('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES (?1,?2,?3,?4,0,?5)').bind('cams/list', 'cams', JSON.stringify({ checked: 5, list: [
    { y: 'AAAAAAAAAAA', n: 'Ramsbottom station', a: 'Bury', ch: 'Railcam', lat: 53.647, lng: -2.316, src: 'osm', live: true },
    { y: 'BBBBBBBBBBB', n: 'Ended stream', lat: 53.6, lng: -2.3, live: false },
    { y: 'x"><b>', n: 'Bad id', lat: 53.6, lng: -2.3 },
    { y: 'CCCCCCCCCCC', n: 'No place', lat: 'x', lng: -2.3 },
  ] }), Date.now(), 'cams').run();
  assert.equal((await call('GET', '/api/cams')).status, 401, 'signed-out visitors get nothing');
  assert.ok(!(await sync(env, null, 0)).some(d => d.p === 'cams/list'), 'the list never goes out in the public sync');
  assert.ok(!(await sync(env, { id: 'u1', email: 'member@example.org' }, 0)).some(d => d.p === 'cams/list'), 'nor to a signed-in member');
  const m = await signIn('member@example.org');
  assert.equal((await call('GET', '/api/cams', { cookie: m })).status, 403, 'free accounts get nothing');
  const boss = await signIn('boss@example.org');
  const r = await call('GET', '/api/cams', { cookie: boss });
  assert.equal(r.status, 200);
  assert.deepEqual(r.j.list, [{ y: 'AAAAAAAAAAA', n: 'Ramsbottom station', a: 'Bury', ch: 'Railcam', lat: 53.647, lng: -2.316 }]);
  const w = await call('PUT', '/api/doc', { cookie: m, body: { path: 'cams/list', data: { list: [] } } });
  assert.ok(w.status >= 400, 'members cannot overwrite the camera list');
  assert.equal((await call('GET', '/api/cams', { cookie: boss })).j.list.length, 1);
});
test('reels: anyone can list videos that went out to YouTube, newest first, and nothing else from the post', async () => {
  const { env, call } = setup();
  const add = (id, d) => env.DB.prepare('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES (?1,?2,?3,?4,0,?5)').bind('spost/' + id, 'spost', JSON.stringify(d), Date.now(), 'weekly-posts').run();
  await add('a1', { kind: 'reel', title: 'Older story', ig: 'secret caption', video: 'https://x/api/file/fabc', res: { yt: { st: 'done', id: 'AAAAAAAAAAA', ch: 'OMG Exploring', at: 1000 } } });
  await add('a2', { kind: 'reel', title: 'Newer advert', brand: 'tccn', res: { yt: { st: 'done', id: 'BBBBBBBBBBB', ch: 'The CIC Insider', at: 2000 } } });
  await add('a3', { kind: 'reel', title: 'Failed one', res: { yt: { st: 'failed', id: 'CCCCCCCCCCC', at: 3000 } } });
  await add('a4', { kind: 'reel', title: 'Not yet posted', ok: true });
  await add('a5', { kind: 'post', title: 'A picture post', res: { yt: { st: 'done', id: 'DDDDDDDDDDD', at: 4000 } } });
  await add('a6', { kind: 'reel', title: 'Bad id', res: { yt: { st: 'done', id: 'x"><script>', at: 5000 } } });
  const r = await call('GET', '/api/reels');
  assert.equal(r.status, 200);
  assert.deepEqual(r.j.list.map(x => x.y), ['BBBBBBBBBBB', 'AAAAAAAAAAA']);
  assert.deepEqual(r.j.list[0], { y: 'BBBBBBBBBBB', t: 'Newer advert', b: 'tccn', c: 'The CIC Insider', w: 2000 });
  assert.equal(r.j.list[1].b, 'magpye');
  assert.ok(!JSON.stringify(r.j).includes('secret caption') && !JSON.stringify(r.j).includes('/api/file/'), 'captions and files stay private');
});
test('reels: each posted video has its picture, fetched by our server, and nothing else is fetched', async () => {
  const { env, call } = setup();
  const add = (id, d) => env.DB.prepare('INSERT INTO docs(path,coll,data,t,del,by_user) VALUES (?1,?2,?3,?4,0,?5)').bind('spost/' + id, 'spost', JSON.stringify(d), Date.now(), 'weekly-posts').run();
  await add('a1', { kind: 'reel', title: 'Story', res: { yt: { st: 'done', id: 'AAAAAAAAAAA', at: 1000 } } });
  await add('a2', { kind: 'reel', title: 'Failed', res: { yt: { st: 'failed', id: 'CCCCCCCCCCC', at: 3000 } } });
  const asked = [];
  globalThis.fetch = async u => { asked.push(String(u)); return new Response(new Uint8Array(JPG), { status: 200, headers: { 'content-type': 'image/jpeg' } }); };
  const ok = await call('GET', '/api/reels/thumb/AAAAAAAAAAA');
  assert.equal(ok.status, 200);
  assert.equal(ok.r.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(asked, ['https://i.ytimg.com/vi/AAAAAAAAAAA/hqdefault.jpg']);
  for (const id of ['CCCCCCCCCCC', 'ZZZZZZZZZZZ', 'x%22%3E%3Cscript%3E', '..%2F..%2Fetc']) assert.equal((await call('GET', '/api/reels/thumb/' + id)).status, 404, id);
  assert.equal(asked.length, 1, 'only our own posted videos are fetched');
  globalThis.fetch = async () => new Response('<html>', { status: 200, headers: { 'content-type': 'text/html' } });
  assert.equal((await call('GET', '/api/reels/thumb/AAAAAAAAAAA')).status, 404, 'only pictures are passed on');
});

// ---------- Google and Facebook sign-in ----------
const gTok = o => 'x.' + Buffer.from(JSON.stringify({ aud: 'gid', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 600, email_verified: true, ...o })).toString('base64url') + '.x';
function setupSocial() {
  const s = setup(); Object.assign(s.env, { GOOGLE_CLIENT_ID: 'gid', GOOGLE_CLIENT_SECRET: 'gs', FACEBOOK_APP_ID: 'fid', FACEBOOK_APP_SECRET: 'fs' });
  const mailFetch = globalThis.fetch, who = { email: 'sam@gmail.com' };
  globalThis.fetch = async (u, opt) => {
    u = String(u);
    if (u.startsWith('https://oauth2.googleapis.com/token')) return new Response(JSON.stringify({ id_token: gTok({ nonce: who.nonce, ...who }) }));
    if (u.includes('graph.facebook.com') && u.includes('access_token')) return new Response(JSON.stringify({ access_token: 'T' }));
    if (u.includes('graph.facebook.com')) return new Response(JSON.stringify({ id: '1', email: who.email }));
    return mailFetch(u, opt);
  };
  const via = async (p, { state } = {}) => {
    const a = await s.call('GET', '/api/auth/' + p), to = new URL(a.r.headers.get('location'));
    if (!('nonce' in who) || who.auto) { who.nonce = to.searchParams.get('nonce'); who.auto = true; }
    const b = await s.call('GET', `/api/auth/${p}/callback?code=c&state=${state || to.searchParams.get('state')}`, { cookie: a.cookie });
    return { to, loc: b.r.headers.get('location'), sid: (b.r.headers.getSetCookie().find(c => /^__Host-mm_sid=u?./.test(c)) || '').split(';')[0] };
  };
  return { ...s, who, via };
}
test('social buttons only show once their keys are set', async () => {
  const { call, env } = setup();
  assert.deepEqual((await call('GET', '/api/me')).j.social, []);
  assert.equal((await call('GET', '/api/auth/google')).r.headers.get('location'), '/#signin-off');
  Object.assign(env, { GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 's' });
  assert.deepEqual((await call('GET', '/api/me')).j.social, ['google']);
});
test('Google, Facebook and the email code all open the same member account', async () => {
  const { call, signIn, via } = setupSocial();
  const g = await via('google'); assert.equal(g.loc, '/#me'); assert.equal(g.to.searchParams.get('code_challenge_method'), 'S256');
  const f = await via('facebook'); assert.equal(f.loc, '/#me');
  const ids = []; for (const c of [g.sid, f.sid, await signIn('sam@gmail.com')]) ids.push((await call('GET', '/api/me', { cookie: c })).j.id);
  assert.ok(ids[0]); assert.equal(new Set(ids).size, 1);
});
test('social sign-in refuses a wrong state, a token for another site, an unchecked email and no email', async () => {
  const { via, who } = setupSocial();
  assert.equal((await via('google', { state: 'nope' })).loc, '/#signin-failed');
  who.aud = 'someone-else'; assert.equal((await via('google')).loc, '/#signin-failed'); delete who.aud;
  who.auto = false; who.nonce = 'old'; assert.equal((await via('google')).loc, '/#signin-failed'); who.auto = true;
  who.email_verified = false; assert.equal((await via('google')).loc, '/#signin-noemail');
  who.email = ''; const r = await via('facebook'); assert.equal(r.loc, '/#signin-noemail'); assert.equal(r.sid, '');
});
test('the owner account cannot be opened through Facebook or a mailbox Google does not run', async () => {
  const { via, who } = setupSocial(); who.email = 'boss@example.org';
  for (const p of ['facebook', 'google']) { const r = await via(p); assert.equal(r.loc, '/#signin-staff'); assert.equal(r.sid, ''); }
});

test('YouTube tags: fill up to 500 characters and differ between posts', () => {
  const a = ytTags({ title: 'Haigh Hall: the lady in grey', ig: 'A story #Haigh #WiganHistory', when: 1 }, false);
  const b = ytTags({ title: 'Mab\'s Cross, Wigan', ig: 'Legend #MabsCross', when: 2 }, false);
  const len = x => x.reduce((n, t) => n + t.length + (t.includes(' ') ? 2 : 0), 0) + x.length - 1;
  assert.ok(len(a) <= 500 && len(b) <= 500);
  assert.ok(a.length >= 25 && b.length >= 25, 'many tags');
  assert.ok(a.includes('Haigh') && a.includes('WiganHistory') && a.includes('Haigh Hall'));
  assert.notDeepEqual(a, b);
  assert.equal(new Set(a.map(x => x.toLowerCase())).size, a.length, 'no repeats');
  assert.ok(ytTags({ title: 'Web design', brand: 'tccn' }, true).includes('TCCN'));
});

test('caption hashtags: within each platform limit, own tags kept, different mix per post', () => {
  const c = 'The lady in grey walks the halls of Haigh Hall, Wigan.\n\n#HaighHall #Wigan #GhostStory #History #Heritage #UKHistory #Lancashire #Folklore';
  const n = x => (x.match(/#[A-Za-z0-9_]+/g) || []).length;
  const ig = capTags(c, { title: 'Haigh Hall', when: 5 }, 'ig', false), tt = capTags(c, { title: 'Haigh Hall', when: 5 }, 'tt', false);
  assert.ok(n(ig) <= 5 && n(tt) <= 6);
  assert.ok(ig.startsWith('The lady in grey walks the halls of Haigh Hall, Wigan.'));
  assert.ok(ig.includes('#HaighHall'));
  const other = capTags('Old Dee Bridge legend in Chester.\n#OldDeeBridge #Chester', { title: 'Old Dee Bridge', when: 9 }, 'ig', false);
  assert.notEqual(ig.split('\n').pop(), other.split('\n').pop());
  assert.equal(capTags('Plain words, no tags.', { title: 'x' }, 'fb', false).startsWith('Plain words, no tags.'), true);
});

test('geocode: postcodes go to postcodes.io, other names to OpenStreetMap, both from our server', async () => {
  const { call } = setup();
  const hits = [];
  globalThis.fetch = async (u, opt) => {
    hits.push({ u: String(u), ua: opt && opt.headers && opt.headers['user-agent'] });
    if (String(u).startsWith('https://api.postcodes.io/postcodes/WN11AA')) return new Response(JSON.stringify({ result: { postcode: 'WN1 1AA', latitude: 53.5451, longitude: -2.6320, admin_district: 'Wigan', admin_ward: 'Wigan Central' } }));
    if (String(u).startsWith('https://nominatim.openstreetmap.org/search')) return new Response(JSON.stringify([{ display_name: 'Leigh, Wigan, Greater Manchester, England, United Kingdom', lat: '53.4975', lon: '-2.5194', addresstype: 'town', boundingbox: ['53.46', '53.53', '-2.58', '-2.47'] }]));
    return new Response('{}', { status: 404 });
  };
  const pc = await call('GET', '/api/geocode?q=wn1%201aa');
  assert.equal(pc.status, 200);
  assert.equal(pc.j.src, 'pc');
  assert.deepEqual(pc.j.list[0], { n: 'WN1 1AA', t: 'Wigan Central, Wigan', lat: 53.5451, lng: -2.632, z: 17 });
  const town = await call('GET', '/api/geocode?q=Leigh');
  assert.equal(town.j.src, 'osm');
  assert.equal(town.j.list[0].n, 'Leigh, Wigan');
  assert.equal(town.j.list[0].t, 'town · Greater Manchester, England');
  assert.deepEqual(town.j.list[0].bb, [53.46, 53.53, -2.58, -2.47]);
  assert.ok(hits.every(h => /^TheMagpyeMap\//.test(h.ua)), 'we say who we are, as Nominatim asks');
  assert.ok(hits.some(h => h.u.includes('countrycodes=gb')), 'only places in Britain');
  assert.equal((await call('GET', '/api/geocode?q=a')).status, 400, 'too short');
  // a road number that looks like an outcode falls through to OpenStreetMap
  const road = await call('GET', '/api/geocode?q=A57');
  assert.equal(road.j.src, 'osm');
  assert.ok(hits.some(h => h.u.startsWith('https://api.postcodes.io/outcodes/A57')));
});

test('geocode: each visitor gets 30 searches an hour', async () => {
  const { call } = setup();
  globalThis.fetch = async () => new Response('[]');
  let last;
  for (let i = 0; i < 31; i++) last = await call('GET', '/api/geocode?q=place' + i, { headers: { 'cf-connecting-ip': '203.0.113.9' } });
  assert.equal(last.status, 429);
  const other = await call('GET', '/api/geocode?q=elsewhere', { headers: { 'cf-connecting-ip': '203.0.113.10' } });
  assert.equal(other.status, 200);
});


// ---------- website AI helper (chat box on both sites) ----------
const KB_T = [
  { u: 'https://thecrossnetwork.co.uk/drone-services/', t: 'Drone services: Roof checks', x: 'Drone roof checks let you see damage without ladders or scaffolding, across Wigan and the North West.' },
  { u: 'https://thecrossnetwork.co.uk/web-design/', t: 'Web design: Bespoke websites', x: 'Hand-built websites for businesses, charities and community groups, with local SEO.' },
  { u: 'https://thecrossnetwork.co.uk/roots/', t: 'Roots: Surname certificates', x: 'Surname history certificates explain your name’s meaning and origins, ready to frame.' },
];
const chatCall = (call, body, headers) => call('POST', '/api/chat', { body, headers });

test('chat: picks the page notes that match the question, within the size budget', () => {
  assert.deepEqual(chatWords('Can you check my ROOF with a drone?'), ['check', 'roof', 'drone']);
  const pick = chatPick(KB_T, 'Do you do drone roof checks?');
  assert.equal(pick[0].u, 'https://thecrossnetwork.co.uk/drone-services/');
  assert.ok(!pick.some(c => c.u.includes('roots')));
  assert.deepEqual(chatPick(KB_T, 'hello there'), []);
  assert.equal(chatPick(KB_T, 'drone website surname', 150).length, 1);
});

test('chat: "Read more" leaves out the privacy page unless the visitor asks about privacy', async () => {
  const { env, call } = setup();
  env.TCCN_CHAT_KB = [...KB_T, { u: 'https://thecrossnetwork.co.uk/privacy/', t: 'Privacy & Terms: Drone footage', x: 'Drone roof check footage is kept for 30 days and your personal data is never sold.' }];
  env.AI = { run: async () => ({ response: 'Yes.' }) };
  const h = { origin: 'https://thecrossnetwork.co.uk', 'x-magpye': '' };
  const drone = await chatCall(call, { site: 'tccn', msgs: [{ r: 'u', t: 'Do you do drone roof checks?' }] }, h);
  assert.ok(!drone.j.links.some(l => l.u.endsWith('/privacy/')), JSON.stringify(drone.j.links));
  const priv = await chatCall(call, { site: 'tccn', msgs: [{ r: 'u', t: 'What happens to my personal data from drone footage?' }] }, h);
  assert.ok(priv.j.links.some(l => l.u.endsWith('/privacy/')), JSON.stringify(priv.j.links));
});

test('chat: counts one IPv6 network (/64) as one visitor, and each IPv4 address on its own', () => {
  assert.equal(chatNet('203.0.113.7'), '203.0.113.7');
  assert.equal(chatNet('2001:db8:1:2:aaaa::1'), '2001:db8:1:2::/64');
  assert.equal(chatNet('2001:0db8:0001:0002:ffff:eeee:dddd:cccc'), '2001:db8:1:2::/64');
  assert.equal(chatNet('2001:db8::5'), '2001:db8:0:0::/64');
  assert.notEqual(chatNet('2001:db8:1:3::1'), chatNet('2001:db8:1:2::1'));
});

test('chat: without the AI connected it says so and offers a call back, and checks its input', async () => {
  const { call } = setup();
  const r = await chatCall(call, { site: 'magpye', msgs: [{ r: 'u', t: 'Is the map free?' }] });
  assert.equal(r.status, 200);
  assert.equal(r.j.off, true);
  assert.equal(r.j.reply, CHAT_OFF);
  assert.equal((await chatCall(call, { site: 'magpye', msgs: [] })).status, 400);
  assert.equal((await chatCall(call, { site: 'magpye', msgs: [{ r: 'u', t: 'hi' }, { r: 'a', t: 'Hello' }] })).status, 400);
  assert.equal((await chatCall(call, { site: 'magpye', msgs: [{ r: 'u', t: 'see <script>alert(1)</script>' }] })).status, 400);
  // another website can't use it; TheCrossNetwork site can, with the right cross-site header
  assert.equal((await chatCall(call, { site: 'tccn', msgs: [{ r: 'u', t: 'hi there' }] }, { origin: 'https://evil.example' })).status, 403);
  const t = await chatCall(call, { site: 'tccn', msgs: [{ r: 'u', t: 'Do you build websites?' }] }, { origin: 'https://thecrossnetwork.co.uk', 'x-magpye': '' });
  assert.equal(t.status, 200);
  assert.equal(t.r.headers.get('access-control-allow-origin'), 'https://thecrossnetwork.co.uk');
  const pre = await call('OPTIONS', '/api/chat', { headers: { origin: 'https://thecrossnetwork.co.uk' } });
  assert.equal(pre.status, 204);
});

test('chat: answers from the matching page notes only, keeps the last few turns and stores no chat', async () => {
  const { env, call } = setup();
  env.TCCN_CHAT_KB = KB_T;
  const seen = [];
  env.AI = { run: async (model, opt) => { seen.push({ model, opt }); return { response: 'Yes, we do drone roof checks across Wigan.' }; } };
  const long = 'x'.repeat(2000), msgs = [];
  for (let i = 0; i < 5; i++) msgs.push({ r: 'u', t: 'old question ' + i + ' ' + long }, { r: 'a', t: 'old answer ' + i });
  msgs.push({ r: 'u', t: 'Do you do drone roof checks?' });
  const r = await chatCall(call, { site: 'tccn', msgs }, { origin: 'https://thecrossnetwork.co.uk', 'x-magpye': '' });
  assert.equal(r.status, 200);
  assert.equal(r.j.reply, 'Yes, we do drone roof checks across Wigan.');
  assert.deepEqual(r.j.links, [{ u: 'https://thecrossnetwork.co.uk/drone-services/', t: 'Drone services' }]);
  const { model, opt } = seen[0];
  assert.equal(model, CHAT_MODEL);
  assert.equal(opt.messages[0].role, 'system');
  assert.match(opt.messages[0].content, /Use ONLY the facts in the website notes/);
  assert.match(opt.messages[0].content, /Drone roof checks let you see damage/);
  assert.doesNotMatch(opt.messages[0].content, /Surname history/);
  assert.equal(opt.messages.length, 1 + CHAT_LIMITS.turns);
  assert.ok(opt.messages.slice(1).every(m => m.content.length <= CHAT_LIMITS.chars));
  assert.equal(opt.messages.at(-1).content, 'Do you do drone roof checks?');
  const docs = await env.DB.prepare("SELECT COUNT(*) n FROM docs WHERE data LIKE '%roof checks%'").first();
  assert.equal(docs.n, 0);
});

test('chat: per-person and daily limits, and an AI failure falls back to the call-back offer', async () => {
  const { env, call } = setup();
  env.MAGPYE_CHAT_KB = [{ u: 'https://themagpyemap.co.uk/faq/', t: 'Questions: Is the map free?', x: 'Yes. The map, the heritage stories and collecting points are free for everyone.' }];
  let n = 0;
  env.AI = { run: async () => { n++; return { response: 'Yes, it is free.' }; } };
  const ask = ip => chatCall(call, { site: 'magpye', msgs: [{ r: 'u', t: 'Is the map free?' }] }, { 'cf-connecting-ip': ip });
  for (let i = 0; i < CHAT_LIMITS.perHour; i++) assert.equal((await ask('1.1.1.1')).j.reply, 'Yes, it is free.');
  const over = await ask('1.1.1.1');
  assert.equal(over.j.off, true);
  assert.equal(n, CHAT_LIMITS.perHour);
  // the whole site's daily cap keeps the free AI allowance from running out
  await env.DB.prepare('INSERT INTO rate_limits(key,win,n) VALUES(?1,?2,?3) ON CONFLICT(key) DO UPDATE SET win=?2, n=?3').bind('chat:all', Math.floor(Date.now() / 864e5), CHAT_LIMITS.allDay).run();
  const capped = await ask('2.2.2.2');
  assert.equal(capped.j.off, true);
  assert.equal(capped.j.reply, CHAT_OFF);
  assert.equal(n, CHAT_LIMITS.perHour);
  await env.DB.prepare("UPDATE rate_limits SET n=0 WHERE key='chat:all'").run();
  env.AI = { run: async () => { throw new Error('4006: you have used up your daily free allocation'); } };
  const failed = await ask('3.3.3.3');
  assert.equal(failed.j.off, true);
  assert.ok((await env.DB.prepare('SELECT where_ FROM error_log').all()).results.some(x => x.where_ === 'chat'));
});

test('chat: TheCrossNetwork notes are read from its live site, or the packed copy if that fails', async () => {
  const { env, call } = setup();
  const asked = [];
  globalThis.TCCN_CHAT_KB = [{ u: 'https://thecrossnetwork.co.uk/roots/', t: 'Roots: Surname certificates', x: 'Packed copy: surname history certificates ready to frame.' }];
  globalThis.fetch = async url => { asked.push(String(url)); return new Response('not here', { status: 503 }); };
  let sys = '';
  env.AI = { run: async (m, opt) => { sys = opt.messages[0].content; return { response: 'We make surname certificates.' }; } };
  await chatCall(call, { site: 'tccn', msgs: [{ r: 'u', t: 'Tell me about surname certificates' }] }, { origin: 'https://thecrossnetwork.co.uk', 'x-magpye': '' });
  assert.ok(asked.includes('https://thecrossnetwork.co.uk/chat-kb.json'));
  assert.match(sys, /Packed copy/);
  globalThis.fetch = async url => new Response(JSON.stringify([{ u: 'https://thecrossnetwork.co.uk/roots/', t: 'Roots: Surname certificates', x: 'Live copy: surname history certificates explain your name.' }]), { status: 200 });
  await chatCall(call, { site: 'tccn', msgs: [{ r: 'u', t: 'Tell me about surname certificates' }] }, { origin: 'https://thecrossnetwork.co.uk', 'x-magpye': '' });
  assert.match(sys, /Live copy/);
  delete globalThis.TCCN_CHAT_KB;
});

test('chat: a call back asked for in the Magpye Map chat box becomes an ordinary enquiry; other sites still cannot send one', async () => {
  const { env, mail } = setup();
  const send = headers => handleApi(new Request(ORIGIN + '/api/tccn/lead', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '8.8.8.8', ...headers },
    body: JSON.stringify({ first: 'Sam', email: 'sam@example.org', phone: '01942 000000', needs: ['map'], msg: 'Call back asked for from the The Magpye Map chat box. How do I add a place?', agree: true, src: 'chat-magpye', website: '' }) }), env);
  assert.equal((await send({ origin: 'https://evil.example', 'x-magpye': '1' })).status, 403);
  assert.equal((await send({ origin: ORIGIN })).status, 403); // the map's own pages always send x-magpye
  const r = await send({ origin: ORIGIN, 'x-magpye': '1' });
  assert.equal(r.status, 200);
  const row = await env.DB.prepare("SELECT data FROM docs WHERE path LIKE 'tlead/%'").first();
  const d = JSON.parse(row.data);
  assert.equal(d.src, 'chat-magpye');
  assert.deepEqual(d.needs, ['map']);
  assert.ok(mail.some(m => /^🔴 PRIORITY/.test(m.subject)));
});
