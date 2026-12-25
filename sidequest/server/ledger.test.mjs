// Run: node --test sidequest/server/ledger.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { openLocal } from './d1-local.mjs';
import { record, reverse, addSupplier, addExpense, report, list, ledgerCsv, auditTrail, monthRange, yearRange, aprilYear, LedgerError } from './ledger.js';
import { verifySignature, signForTest, handleEvent } from './stripe.js';

const fees = { fees: async () => ({ fee_pence: 27 }) };

test('records income with gross, fee and net kept separately', async () => {
  const db = openLocal();
  const r = await record(db, { occurred_at: '2027-01-05', kind: 'membership', gross_pence: 499, fee_pence: 27, stripe_ref: 'ch_1', member_ref: 'WSQ-2027-000001' }, 'owner');
  const [row] = await list(db);
  assert.equal(r.duplicate, false);
  assert.deepEqual([row.gross_pence, row.fee_pence, row.net_pence, row.direction], [499, 27, 472, 'in']);
  const a = await auditTrail(db);
  assert.equal(a.length, 1); assert.equal(a[0].entity_id, String(r.id)); assert.equal(a[0].actor, 'owner');
});

test('the same Stripe reference is never entered twice', async () => {
  const db = openLocal();
  const t = { occurred_at: '2027-01-05', kind: 'donation', gross_pence: 1000, fee_pence: 35, stripe_ref: 'pi_9' };
  await record(db, t, 'stripe');
  const again = await record(db, t, 'stripe');
  assert.equal(again.duplicate, true);
  assert.equal((await list(db)).length, 1);
  assert.equal((await auditTrail(db)).length, 1, 'no audit row for the duplicate');
});

test('history cannot be edited or deleted, only corrected', async () => {
  const db = openLocal();
  const { id } = await record(db, { occurred_at: '2027-02-01', kind: 'service', gross_pence: 25000, description: 'Logo design' }, 'owner');
  await assert.rejects(db.prepare('UPDATE transactions SET gross_pence = 1 WHERE id = ?').bind(id).run(), /append-only/);
  await assert.rejects(db.prepare('DELETE FROM transactions WHERE id = ?').bind(id).run(), /append-only/);
  await assert.rejects(db.prepare('DELETE FROM audit_log').run(), /append-only/);
  await reverse(db, id, 'Entered twice by mistake', 'owner');
  await assert.rejects(reverse(db, id, 'again', 'owner'), /already been reversed/);
  const rep = await report(db, yearRange(2027));
  assert.equal(rep.byKind.service.net_pence, 0);
  assert.equal((await auditTrail(db))[0].action, 'reverse');
});

test('bad input is refused with a plain message', async () => {
  const db = openLocal();
  const bad = [
    { occurred_at: '2027-01-01', kind: 'membership', gross_pence: 4.99 },
    { occurred_at: '2027-01-01', kind: 'membership', gross_pence: 100, fee_pence: 200 },
    { occurred_at: '2027-01-01', kind: 'membership', gross_pence: 100, fee_pence: 10, net_pence: 95 },
    { occurred_at: 'yesterday', kind: 'membership', gross_pence: 100 },
    { occurred_at: '2027-01-01', kind: 'bitcoin', gross_pence: 100 },
  ];
  for (const t of bad) await assert.rejects(record(db, t, 'owner'), LedgerError);
  await assert.rejects(record(db, { occurred_at: '2027-01-01', kind: 'other', gross_pence: 1 }, ''), /who/);
});

test('expenses, suppliers and monthly / yearly reports', async () => {
  const db = openLocal();
  const sup = await addSupplier(db, { name: 'Wigan Print Co', contact: 'orders@example.org' }, 'owner');
  await record(db, { occurred_at: '2027-03-02', kind: 'membership', gross_pence: 4900, fee_pence: 94 }, 'stripe');
  await record(db, { occurred_at: '2027-03-09', kind: 'donation', gross_pence: 2000, fee_pence: 50 }, 'stripe');
  await addExpense(db, { occurred_at: '2027-03-15', gross_pence: 3000, supplier_id: sup, category: 'Printing', description: 'QR posters' }, 'owner');
  await record(db, { occurred_at: '2027-04-02', kind: 'service', gross_pence: 60000 }, 'owner');
  const m = await report(db, monthRange(2027, 3));
  assert.equal(m.income.gross_pence, 6900);
  assert.equal(m.income.fee_pence, 144);
  assert.equal(m.income.net_pence, 6756);
  assert.equal(m.spending.net_pence, -3000);
  assert.equal(m.net_pence, 3756);
  assert.equal((await report(db, yearRange(2027))).byMonth['2027-04'].net_pence, 60000);
  assert.equal((await report(db, aprilYear(2027))).income.count, 1);
  assert.equal(monthRange(2027, 12).to, '2028-01-01');
});

test('CSV export is spreadsheet-safe', async () => {
  const db = openLocal();
  await record(db, { occurred_at: '2027-05-01', kind: 'other', gross_pence: 1050, description: '=HYPERLINK("http://x")' }, 'owner');
  await addExpense(db, { occurred_at: '2027-05-02', gross_pence: 250, description: 'Tape, string, "pins"' }, 'owner');
  const csv = await ledgerCsv(db, yearRange(2027));
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^ID,Date,Type,In or out,Gross \(£\)/);
  assert.match(lines[1], /,10\.50,0\.00,10\.50,/);
  assert.match(lines[1], /'=HYPERLINK/);
  assert.match(lines[2], /,-2\.50,/);
  assert.match(lines[2], /"Tape, string, ""pins"""/);
});

test('Stripe signatures: valid passes; wrong secret, edited body or old timestamp fail', async () => {
  const body = JSON.stringify({ id: 'evt_1' }), secret = 'whsec_test';
  const h = await signForTest(body, secret);
  assert.equal(await verifySignature(body, h, secret), true);
  assert.equal(await verifySignature(body, h, 'whsec_other'), false);
  assert.equal(await verifySignature(body + ' ', h, secret), false);
  const old = await signForTest(body, secret, Math.floor(Date.now() / 1000) - 3600);
  assert.equal(await verifySignature(body, old, secret), false);
  assert.equal(await verifySignature(body, 'nonsense', secret), false);
});

test('webhook events are processed once, even when Stripe sends them again', async () => {
  const db = openLocal();
  const ev = { id: 'evt_a', type: 'invoice.paid', created: 1798761600, data: { object: { id: 'in_1', amount_paid: 499, currency: 'gbp', charge: 'ch_a', metadata: { member_ref: 'WSQ-2027-000002' } } } };
  assert.equal((await handleEvent(db, ev, fees)).status, 'recorded');
  assert.equal((await handleEvent(db, ev, fees)).status, 'duplicate');
  // A different event about the same charge doesn't double count either.
  assert.equal((await handleEvent(db, Object.assign({}, ev, { id: 'evt_b' }), fees)).duplicate, true);
  const rows = await list(db);
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].kind, rows[0].gross_pence, rows[0].fee_pence, rows[0].net_pence, rows[0].currency], ['membership', 499, 27, 472, 'GBP']);
});

test('donations, partial refunds, and retry after a failure', async () => {
  const db = openLocal();
  await handleEvent(db, { id: 'evt_d', type: 'checkout.session.completed', created: 1798761600, data: { object: { mode: 'payment', payment_status: 'paid', amount_total: 2000, currency: 'gbp', payment_intent: 'pi_d', metadata: { kind: 'donation' } } } }, fees);
  const refund = (id, rfs) => ({ id, type: 'charge.refunded', created: 1798800000, data: { object: { id: 'ch_d', refunds: { data: rfs } } } });
  await handleEvent(db, refund('evt_r1', [{ id: 're_1', amount: 500, currency: 'gbp', status: 'succeeded', created: 1798800000 }]), fees);
  await handleEvent(db, refund('evt_r2', [{ id: 're_1', amount: 500, currency: 'gbp', status: 'succeeded', created: 1798800000 }, { id: 're_2', amount: 300, currency: 'gbp', status: 'succeeded', created: 1798810000 }]), fees);
  const rep = await report(db, yearRange(2027));
  assert.equal(rep.byKind.donation.gross_pence, 2000);
  assert.equal(rep.byKind.refund.gross_pence, -800);
  // If processing fails, the event is released so Stripe's retry is handled.
  const boom = { fees: async () => { throw new Error('Stripe down'); } };
  const ev = { id: 'evt_f', type: 'invoice.paid', created: 1798761600, data: { object: { id: 'in_f', amount_paid: 499, currency: 'gbp', charge: 'ch_f' } } };
  await assert.rejects(handleEvent(db, ev, boom), /Stripe down/);
  assert.equal((await handleEvent(db, ev, fees)).status, 'recorded');
});
