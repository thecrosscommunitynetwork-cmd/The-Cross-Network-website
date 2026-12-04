// Ledger, suppliers, reports and audit trail. Works with Cloudflare D1, or any
// object with the same prepare().bind().run()/all()/first() and batch() methods
// (see tests/d1-local.mjs). No dependencies.

export const KINDS = ['membership', 'donation', 'fundraising', 'service', 'competition', 'business', 'refund', 'expense', 'other'];
const now = () => new Date().toISOString();
const pence = v => Number.isSafeInteger(v) && v >= 0;
const clip = (s, n) => String(s ?? '').slice(0, n);

export class LedgerError extends Error {}

/** Log an admin action that isn't a ledger entry (e.g. exporting a report). */
export function audit(db, actor, action, entity, entityId, detail) {
  return db.prepare('INSERT INTO audit_log (at, actor, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(now(), actor, action, entity, String(entityId ?? ''), JSON.stringify(detail ?? {}));
}

/** Check and tidy one transaction. Throws LedgerError with a plain message. */
export function checkTx(t) {
  if (!t || typeof t !== 'object') throw new LedgerError('No transaction given.');
  if (!KINDS.includes(t.kind)) throw new LedgerError('Unknown kind: ' + t.kind);
  const direction = t.direction || (t.kind === 'expense' || t.kind === 'refund' ? 'out' : 'in');
  if (!['in', 'out'].includes(direction)) throw new LedgerError('Direction must be in or out.');
  const gross = t.gross_pence, fee = t.fee_pence ?? 0;
  if (!pence(gross) || !pence(fee)) throw new LedgerError('Amounts must be whole pence, 0 or more.');
  if (fee > gross) throw new LedgerError('The fee can\'t be more than the gross amount.');
  const net = t.net_pence ?? gross - fee;
  if (net !== gross - fee) throw new LedgerError('Net must equal gross minus fees.');
  const at = String(t.occurred_at || '');
  if (!/^\d{4}-\d\d-\d\d/.test(at) || isNaN(Date.parse(at))) throw new LedgerError('Give the date as YYYY-MM-DD.');
  const cur = String(t.currency || 'GBP').toUpperCase();
  if (!/^[A-Z]{3}$/.test(cur)) throw new LedgerError('Currency must be a 3-letter code.');
  return {
    occurred_at: at, kind: t.kind, direction, gross_pence: gross, fee_pence: fee, net_pence: net, currency: cur,
    stripe_ref: t.stripe_ref ? clip(t.stripe_ref, 120) : null, source_event_id: t.source_event_id ? clip(t.source_event_id, 120) : null,
    member_ref: t.member_ref ? clip(t.member_ref, 40) : null, supplier_id: t.supplier_id ?? null,
    category: clip(t.category, 60), description: clip(t.description, 500), reverses_id: t.reverses_id ?? null,
  };
}

/**
 * Add a transaction. A Stripe reference that is already in the ledger for the
 * same kind is not added twice: the result says duplicate: true.
 */
export async function record(db, tx, actor, why = {}) {
  const t = checkTx(tx);
  if (!actor) throw new LedgerError('Say who is recording this.');
  const ins = db.prepare(`INSERT INTO transactions (occurred_at, kind, direction, gross_pence, fee_pence, net_pence, currency, stripe_ref, source_event_id, member_ref, supplier_id, category, description, reverses_id, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING RETURNING id`)
    .bind(t.occurred_at, t.kind, t.direction, t.gross_pence, t.fee_pence, t.net_pence, t.currency, t.stripe_ref, t.source_event_id, t.member_ref, t.supplier_id, t.category, t.description, t.reverses_id, actor, now());
  // The audit row is written in the same batch, and only if the insert happened.
  const log = db.prepare("INSERT INTO audit_log (at, actor, action, entity, entity_id, detail) SELECT ?, ?, ?, 'transaction', last_insert_rowid(), ? WHERE changes() = 1")
    .bind(now(), actor, why.action || 'record', JSON.stringify(Object.assign({ kind: t.kind, direction: t.direction, gross_pence: t.gross_pence, stripe_ref: t.stripe_ref }, why.detail || {})));
  const [res] = await db.batch([ins, log]);
  const id = res.results?.[0]?.id;
  if (id == null) {
    if (t.reverses_id != null) throw new LedgerError('That entry has already been reversed.');
    return { duplicate: true, id: null };
  }
  return { duplicate: false, id };
}

/** Put a mistake right: adds an entry on the same date that cancels the original, so period reports come out right. */
export async function reverse(db, id, reason, actor) {
  const o = await db.prepare('SELECT * FROM transactions WHERE id = ?').bind(id).first();
  if (!o) throw new LedgerError('No transaction ' + id + '.');
  if (o.reverses_id != null) throw new LedgerError('You can\'t reverse a reversal. Add a new entry instead.');
  if (!String(reason || '').trim()) throw new LedgerError('Give a reason for the correction.');
  const r = await record(db, {
    occurred_at: o.occurred_at, kind: o.kind, direction: o.direction === 'in' ? 'out' : 'in',
    gross_pence: o.gross_pence, fee_pence: o.fee_pence, currency: o.currency, member_ref: o.member_ref, supplier_id: o.supplier_id,
    category: o.category, description: 'Correction of #' + id + ': ' + clip(reason, 300), reverses_id: id,
  }, actor, { action: 'reverse', detail: { corrects: id, reason: clip(reason, 300) } });
  return r;
}

export async function addSupplier(db, s, actor) {
  const name = clip(s?.name, 120).trim();
  if (!name) throw new LedgerError('Give the supplier a name.');
  const [res] = await db.batch([
    db.prepare('INSERT INTO suppliers (name, contact, notes, created_by, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(name, clip(s.contact, 200), clip(s.notes, 1000), actor, now()),
    db.prepare("INSERT INTO audit_log (at, actor, action, entity, entity_id, detail) VALUES (?, ?, 'add', 'supplier', last_insert_rowid(), ?)").bind(now(), actor, JSON.stringify({ name })),
  ]);
  return res.results[0].id;
}

/** An expense is money out, optionally to a supplier. */
export function addExpense(db, e, actor) {
  return record(db, Object.assign({}, e, { kind: 'expense', direction: 'out' }), actor);
}

export async function list(db, { from = '0000', to = '9999', kind } = {}) {
  const q = 'SELECT * FROM transactions WHERE occurred_at >= ? AND occurred_at < ?' + (kind ? ' AND kind = ?' : '') + ' ORDER BY occurred_at, id';
  const st = db.prepare(q);
  const { results } = await (kind ? st.bind(from, to, kind) : st.bind(from, to)).all();
  return results;
}

/**
 * Totals for a period, overall and by kind and by month. Money in counts up,
 * money out counts down, so corrections cancel automatically.
 * from is inclusive and to is exclusive, both YYYY-MM-DD.
 */
export async function report(db, { from, to }) {
  const rows = await list(db, { from, to });
  const z = () => ({ gross_pence: 0, fee_pence: 0, net_pence: 0, count: 0 });
  const add = (a, r) => { const s = r.direction === 'in' ? 1 : -1; a.gross_pence += s * r.gross_pence; a.fee_pence += s * r.fee_pence; a.net_pence += s * r.net_pence; a.count++; };
  const out = { from, to, income: z(), spending: z(), byKind: {}, byMonth: {} };
  for (const r of rows) {
    const isSpend = r.kind === 'expense' || r.kind === 'refund';
    add(isSpend ? out.spending : out.income, r);
    add(out.byKind[r.kind] ||= z(), r);
    add(out.byMonth[r.occurred_at.slice(0, 7)] ||= z(), r);
  }
  out.net_pence = out.income.net_pence + out.spending.net_pence;
  return out;
}

export const monthRange = (y, m) => ({ from: `${y}-${String(m).padStart(2, '0')}-01`, to: m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01` });
export const yearRange = y => ({ from: `${y}-01-01`, to: `${y + 1}-01-01` });
// UK charity and CIC years often run April to March.
export const aprilYear = y => ({ from: `${y}-04-01`, to: `${y + 1}-04-01` });

/** CSV for spreadsheets and accountants. Cells that start like a formula are made safe. */
export function toCsv(rows, cols) {
  const cell = v => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [cols.map(c => cell(c[0])).join(',')].concat(rows.map(r => cols.map(c => cell(c[1](r))).join(','))).join('\r\n') + '\r\n';
}
const pounds = p => (p / 100).toFixed(2);
const signed = (r, k) => pounds(r.direction === 'in' ? r[k] : -r[k]);
export const LEDGER_COLS = [
  ['ID', r => r.id], ['Date', r => r.occurred_at.slice(0, 10)], ['Type', r => r.kind], ['In or out', r => r.direction],
  ['Gross (£)', r => signed(r, 'gross_pence')], ['Fees (£)', r => signed(r, 'fee_pence')], ['Net (£)', r => signed(r, 'net_pence')],
  ['Currency', r => r.currency], ['Category', r => r.category], ['Description', r => r.description],
  ['Stripe reference', r => r.stripe_ref || ''], ['Member reference', r => r.member_ref || ''], ['Supplier ID', r => r.supplier_id ?? ''],
  ['Corrects ID', r => r.reverses_id ?? ''], ['Recorded by', r => r.created_by], ['Recorded at', r => r.created_at],
];
export async function ledgerCsv(db, range) { return toCsv(await list(db, range), LEDGER_COLS); }

export async function auditTrail(db, { limit = 500 } = {}) {
  const { results } = await db.prepare('SELECT * FROM audit_log ORDER BY id DESC LIMIT ?').bind(limit).all();
  return results;
}
