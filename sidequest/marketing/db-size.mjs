// Prints how full the site's database is (free plan limit 500 MB).
// Used by the hourly job: over WARN_MB it prints a WARNING line for Steve.
import { execFileSync } from 'node:child_process';
const LIMIT_MB = 500, WARN_MB = 400;
const out = execFileSync('node', ['-e', `
const A=process.env.CLOUDFLARE_ACCOUNT_ID,H={authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'content-type':'application/json'};
(async()=>{const l=await (await fetch('https://api.cloudflare.com/client/v4/accounts/'+A+'/d1/database',{headers:H})).json();
const db=(l.result||[]).find(d=>/side|magpye|wigan/i.test(d.name))||l.result[0];
const r=await (await fetch('https://api.cloudflare.com/client/v4/accounts/'+A+'/d1/database/'+db.uuid+'/query',{method:'POST',headers:H,body:JSON.stringify({sql:'SELECT 1'})})).json();
console.log(JSON.stringify({name:db.name,size:r.result[0].meta.size_after}))})()`], { encoding: 'utf8', env: process.env });
const { size } = JSON.parse(out.trim().split('\n').pop());
const mb = Math.round(size / 1048576);
console.log(mb >= WARN_MB
  ? `WARNING: database is ${mb} MB of ${LIMIT_MB} MB. Tell Steve: time to switch on R2 (free) or Workers Paid.`
  : `Database ${mb} MB of ${LIMIT_MB} MB (warns at ${WARN_MB} MB).`);
