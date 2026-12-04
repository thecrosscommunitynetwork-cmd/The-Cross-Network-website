// A small stand-in for Cloudflare D1 on top of Node's built-in SQLite (node:sqlite).
// Same calls as D1: prepare(sql).bind(...).run() / all() / first(), and batch([...]) in one transaction.
// For tests and local trials only; production uses the real D1 binding.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';

export function openLocal(file = ':memory:', schemas = ['./schema.sql']) {
  const raw = new DatabaseSync(file);
  for (const f of schemas) raw.exec(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
  const exec = (sql, args) => {
    const st = raw.prepare(sql);
    if (/\bRETURNING\b/i.test(sql) || /^\s*SELECT/i.test(sql)) { const results = st.all(...args); return { results, success: true, meta: { changes: results.length } }; }
    const r = st.run(...args); return { results: [], success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  };
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    run: async () => exec(sql, args),
    all: async () => exec(sql, args),
    first: async () => exec(sql, args).results[0] ?? null,
  });
  return {
    raw,
    prepare: sql => stmt(sql),
    batch: async list => {
      raw.exec('BEGIN');
      try { const out = list.map(s => exec(s.sql, s.args)); raw.exec('COMMIT'); return out; }
      catch (e) { raw.exec('ROLLBACK'); throw e; }
    },
  };
}
