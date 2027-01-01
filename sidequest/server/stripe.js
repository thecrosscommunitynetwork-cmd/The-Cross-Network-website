// Stripe webhooks: signature check, once-only processing, and ledger entries.
// Uses Web Crypto only (works in Cloudflare Workers and Node 18+). No Stripe SDK.
import { record } from './ledger.js';

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
function sameText(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

/**
 * Check the Stripe-Signature header against the raw request body.
 * Returns true only if a v1 signature matches and the timestamp is within tolerance seconds.
 */
export async function verifySignature(rawBody, header, secret, { tolerance = 300, now = Date.now() } = {}) {
  if (!header || !secret || typeof rawBody !== 'string') return false;
  const parts = header.split(',').map(p => p.split('=')), t = parts.find(p => p[0] === 't')?.[1];
  const sigs = parts.filter(p => p[0] === 'v1').map(p => p[1] || '');
  if (!t || !/^\d+$/.test(t) || !sigs.length) return false;
  if (Math.abs(now / 1000 - Number(t)) > tolerance) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = hex(await crypto.subtle.sign('HMAC', key, enc.encode(t + '.' + rawBody)));
  return sigs.some(s => sameText(s, want));
}

/** Signs a body the way Stripe does. For tests and the local Stripe CLI only. */
export async function signForTest(rawBody, secret, t = Math.floor(Date.now() / 1000)) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return 't=' + t + ',v1=' + hex(await crypto.subtle.sign('HMAC', key, enc.encode(t + '.' + rawBody)));
}

/** Map a Stripe price or metadata to a ledger kind. Set metadata.kind on Checkout Sessions and Prices. */
const kindOf = o => {
  const k = o?.metadata?.kind;
  return ['membership', 'donation', 'fundraising', 'service', 'competition', 'business'].includes(k) ? k : null;
};
const day = unix => new Date(unix * 1000).toISOString().slice(0, 10);

/**
 * Handle one verified event exactly once.
 * deps.fees(chargeOrPaymentIntentId) must return { fee_pence } from Stripe's balance transaction,
 * so gross, fees and net are stored separately. Returns { status, ... }.
 */
export async function handleEvent(db, event, deps) {
  if (!event?.id || !event?.type) return { status: 'ignored', why: 'not an event' };
  const claim = await db.prepare('INSERT INTO stripe_events (event_id, type, received_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING event_id')
    .bind(event.id, event.type, new Date().toISOString()).first();
  if (!claim) return { status: 'duplicate' };
  try {
    const o = event.data?.object || {}, actor = 'stripe';
    let r = { status: 'ignored' };
    if (event.type === 'invoice.paid' && o.amount_paid > 0) {
      const ref = o.charge || o.payment_intent || o.payments?.data?.[0]?.payment?.payment_intent;
      const fee = (await deps.fees(ref)).fee_pence;
      r = await record(db, { occurred_at: day(o.status_transitions?.paid_at || event.created), kind: kindOf(o.lines?.data?.[0]?.price) || kindOf(o) || 'membership',
        gross_pence: o.amount_paid, fee_pence: fee, currency: o.currency, stripe_ref: ref || o.id, source_event_id: event.id,
        member_ref: o.metadata?.member_ref || o.subscription_details?.metadata?.member_ref, description: 'Subscription payment ' + (o.number || o.id) }, actor);
    } else if (event.type === 'checkout.session.completed' && o.mode === 'payment' && o.payment_status === 'paid') {
      const fee = (await deps.fees(o.payment_intent)).fee_pence;
      r = await record(db, { occurred_at: day(event.created), kind: kindOf(o) || 'other', gross_pence: o.amount_total, fee_pence: fee, currency: o.currency,
        stripe_ref: o.payment_intent, source_event_id: event.id, member_ref: o.metadata?.member_ref, description: o.metadata?.description || 'One-off payment' }, actor);
    } else if (event.type === 'charge.refunded') {
      // One ledger row per Stripe refund, so partial refunds are each recorded once.
      for (const rf of o.refunds?.data || []) {
        if (rf.status !== 'succeeded') continue;
        r = await record(db, { occurred_at: day(rf.created), kind: 'refund', direction: 'out', gross_pence: rf.amount, fee_pence: 0, currency: rf.currency,
          stripe_ref: rf.id, source_event_id: event.id, member_ref: o.metadata?.member_ref, description: 'Refund of ' + o.id }, actor);
      }
    }
    const status = r.status || (r.duplicate ? 'already in ledger' : 'recorded');
    await db.prepare('UPDATE stripe_events SET result = ? WHERE event_id = ?').bind(status, event.id).run();
    return Object.assign({ status }, r);
  } catch (e) {
    // Let Stripe retry: forget the claim so the next delivery is processed.
    await db.prepare('DELETE FROM stripe_events WHERE event_id = ?').bind(event.id).run();
    throw e;
  }
}
