// Stored files moved to Cloudflare R2 (Steve switched it on, 23 Dec 2026; see move-to-r2.mjs) keep an empty row in the
// database. Scripts that read a file's bytes use r2Get when the database copy is empty.
// Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.
const R2 = () => `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/r2/buckets/magpye-media/objects/`;
export async function r2Get(id) {
  for (let t = 0; ; t++) {
    const r = await fetch(R2() + id, { headers: { Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN } });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (r.status === 404 || t >= 3) throw new Error('file ' + id + ' not found in R2 storage (' + r.status + ')');
    await new Promise(ok => setTimeout(ok, 2000 * (t + 1)));
  }
}
