// Uploads the Magpye clock worker and sets it to run every 5 minutes.
// Usage: CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node sidequest/clock/deploy.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { CLOUDFLARE_API_TOKEN: T, CLOUDFLARE_ACCOUNT_ID: A } = process.env;
if (!T || !A) throw new Error('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID');
const base = `https://api.cloudflare.com/client/v4/accounts/${A}/workers/scripts/magpye-clock`, H = { authorization: 'Bearer ' + T };
const form = new FormData();
form.append('metadata', new Blob([JSON.stringify({ main_module: 'worker.js', compatibility_date: '2026-11-01' })], { type: 'application/json' }));
form.append('worker.js', new Blob([fs.readFileSync(path.join(HERE, 'worker.js'))], { type: 'application/javascript+module' }), 'worker.js');
let r = await fetch(base, { method: 'PUT', headers: H, body: form });
let j = await r.json();
if (!j.success) throw new Error('Upload failed: ' + JSON.stringify(j.errors));
r = await fetch(base + '/schedules', { method: 'PUT', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify([{ cron: '*/5 * * * *' }]) });
j = await r.json();
if (!j.success) throw new Error('Schedule failed: ' + JSON.stringify(j.errors));
console.log('Magpye clock deployed, runs:', j.result.schedules.map(s => s.cron).join(', '));
