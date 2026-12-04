const {chromium}=require('playwright');const fs=require('fs');
const F='file://'+require('path').resolve(__dirname,'../map.html'), D=require('os').tmpdir()+'/wsq-shots';fs.mkdirSync(D,{recursive:true});
const MOCK=fs.readFileSync(__dirname+'/mock.js','utf8');
const R=[];const log=(id,ok,msg)=>{R.push([id,ok?'PASS':'FAIL',msg]);console.log(ok?'PASS':'FAIL',id,msg)};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},geolocation:{latitude:53.5417,longitude:-2.6375},permissions:['geolocation']});
const STORE={};global.STORE=STORE;await ctx.exposeFunction('__dbGet',()=>STORE);await ctx.exposeFunction('__dbPut',(k,v)=>{if(v===null)delete STORE[k];else STORE[k]=v});await ctx.addInitScript(MOCK+';window.__mockInit()');
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>{if(!/localStorage/.test(e.message)||!p.url().startsWith('about:'))errs.push(e.message)});p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|ERR_NAME/.test(m.text()))errs.push('console: '+m.text())});
const msg=async()=>(await p.textContent('#fMsg')).trim();
const go=async h=>{await p.goto(F+'#'+h);await p.waitForTimeout(500)};
const as=async(admin,uid)=>{await p.waitForTimeout(200);STORE.__who={admin,uid};await p.reload();await p.waitForTimeout(300)};
await p.goto(F);await as(false,'visitor1');await go('map');
await p.screenshot({path:D+'/01-map.png'});
// every view, overflow check
for(const v of ['map','explore','heritage','compete','gallery','more','jobs','me','about']){await go(v);
  const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);log('view-'+v,ov<=1,'horizontal overflow '+ov+'px');await p.screenshot({path:D+'/v-'+v+'.png'})}
// admin views hidden for visitor
await p.reload();await go('admin');const vis=await p.evaluate(()=>({h:location.hash,btn:!document.getElementById('modeBtn').classList.contains('hide'),dash:document.body.innerText.includes('Dashboard')}));log('visitor-blocked-admin',!vis.btn&&!vis.dash,JSON.stringify(vis));
await p.screenshot({path:D+'/v-visitor-admin.png'});
// open form
await go('map');await p.click('#postBtn').catch(e=>log('postBtn',false,e.message));await p.waitForTimeout(200);
log('form-open',await p.isVisible('#pf'),'form visible');
await p.selectOption('#fKind','memory');
await p.click('#fGo');log('val-nophoto',(await msg()).includes('photo'),await msg());
await p.setInputFiles('#fPhoto',__dirname+'/notimage.txt');await p.waitForTimeout(400);log('val-notimage',(await p.textContent('#fChecks')).includes("couldn't"),(await p.textContent('#fChecks')).slice(0,100));
await p.setInputFiles('#fPhoto',__dirname+'/photo.jpg');await p.waitForTimeout(800);
log('checks-shown',(await p.textContent('#fChecks')).length>10,(await p.textContent('#fChecks')).slice(0,160));
await p.click('#fGo');log('val-notitle',(await msg()).includes('title'),await msg());
await p.fill('#fTitle','Pier in 1985');await p.fill('#fYear','1980s');await p.fill('#fStory','My grandad worked here.');await p.fill('#fTags','#WiganPier #memories');
await p.fill('#fName','Sam Tester');await p.fill('#fEmail','not-an-email');await p.click('#fGo');log('val-bademail',(await msg()).includes('valid email'),await msg());
await p.fill('#fEmail','sam@example.org');await p.check('input[name=age][value=u16]');await p.click('#fGo');log('val-u16',(await msg()).includes('Under 16'),await msg());
await p.fill('#fAdult','Pat Tester');await p.fill('#fAdultE','pat@example.org');await p.check('#fAdultOk');
await p.click('#fGo');log('val-ticks',(await msg()).includes('permission'),await msg());
await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(600);
log('submit-memory',(await msg()).includes('pending'),await msg());await p.screenshot({path:D+'/02-sent.png'});
// spotted far away (location is ~250m+ from most places?) choose a far place
await p.selectOption('#fKind','spotted');await p.selectOption('#fPlace','haigh').catch(()=>{});await p.setInputFiles('#fPhoto',__dirname+'/photo2.jpg');await p.waitForTimeout(700);
await p.fill('#fTitle','Haigh today');await p.fill('#fName','Sam');await p.fill('#fEmail','sam@example.org');await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(300);
log('val-spotted-far',(await msg()).includes('at the place'),await msg());
// Escape closes
await p.keyboard.press('Escape');await p.waitForTimeout(150);log('esc-closes',!(await p.isVisible('#pf')),'');
// Me shows pending
await go('me');log('me-pending',(await p.textContent('body')).match(/pending|Pending|waiting/)!==null,'');await p.screenshot({path:D+'/03-me.png'});
// admin
await as(true,'admin1');await go('review');await p.waitForFunction(()=>document.getElementById('queue').textContent.includes('Pier in 1985'),null,{timeout:8000}).catch(()=>{});await p.screenshot({path:D+'/04-review.png'});
const q=await p.textContent('#queue');log('review-sees-post',q.includes('Pier in 1985'),'');log('review-u16-flag',/16|adult/i.test(q),'');
log('review-shows-email',q.includes('sam@example.org'),'admin sees email');
await p.click('[data-approve]');await p.waitForTimeout(200);log('approve-needs-tick',(await p.textContent('#queue')).includes('Tick the box'),'');
await p.check('#queue input[type=checkbox]');await p.click('[data-approve]');await p.waitForTimeout(500);
// visitor sees in gallery, no email leak
await as(false,'visitor2');await go('gallery');await p.waitForTimeout(400);const g=await p.textContent('#gal');
log('gallery-shows-approved',g.includes('Pier in 1985'),g.slice(0,120));
const leak=JSON.stringify(Object.entries(STORE).filter(([k])=>k.startsWith('posts/')));
log('no-email-in-public-post',!leak.includes('@example.org'),'');log('first-name-only',!leak.includes('Tester'),'');
await p.screenshot({path:D+'/05-gallery.png'});
// visitor1 score
await as(false,'visitor1');await go('me');await p.screenshot({path:D+'/06-me-approved.png'});
const board=STORE['board/visitor1'];log('score-includes-approved',board&&board.pts>=50,JSON.stringify(board));
// new visitor with nothing should not create a leaderboard row
log('no-empty-board-rows',!(STORE['board/visitor2']),'');
// partner job: admin creates job, visitor sends proof, approve, score +500
await as(true,'admin1');await go('map');STORE['jobs/qr-test']={title:'Place QR posters',place:'pier',pts:500,desc:'x',status:'open'};
await as(false,'visitor1');await go('map');await p.click('#postBtn');await p.selectOption('#fKind','job');await p.setInputFiles('#fPhoto',__dirname+'/photo2.jpg');await p.waitForTimeout(700);
await p.fill('#fTitle','Posters up');await p.fill('#fName','Sam');await p.fill('#fEmail','sam@example.org');await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(500);log('job-proof-sent',(await msg()).includes('pending'),await msg());
await as(true,'admin1');await go('review');await p.waitForTimeout(300);await p.check('#queue input[type=checkbox]');await p.click('[data-approve]');await p.waitForTimeout(400);
await as(false,'visitor1');await go('me');await p.waitForTimeout(400);const b2=STORE['board/visitor1'];log('score-after-job',b2&&b2.pts===550,JSON.stringify(b2));
log('header-points',(await p.textContent('#pts')).includes('550'),await p.textContent('#pts'));await p.screenshot({path:D+'/06b-me-job.png'});
// admin creates competition open today
await as(true,'admin1');await go('compete');await p.waitForTimeout(300);
const td=new Date(),iso=d=>d.toISOString().slice(0,10),end=new Date(Date.now()+20*864e5);
if(await p.isVisible('#compForm')){await p.fill('#cT','Hidden Wigan');await p.fill('#cB','Find a detail most people walk past.');await p.fill('#cS',iso(td));await p.fill('#cE',iso(end));await p.click('#compForm button');await p.waitForTimeout(400);log('comp-create',(await p.textContent('#cMsg')).length>0,await p.textContent('#cMsg'))}else log('comp-form-visible',false,'compForm not visible on #compete as admin');
await p.screenshot({path:D+'/07-compete-admin.png',fullPage:true});
// end before start
await p.fill('#cT','Bad dates').catch(()=>{});await p.fill('#cS',iso(end)).catch(()=>{});await p.fill('#cE',iso(td)).catch(()=>{});await p.click('#compForm button').catch(()=>{});await p.waitForTimeout(300);
const comps=Object.keys(STORE).filter(k=>k.startsWith('comps/'));log('comp-rejects-end-before-start',!(Object.values(STORE).some(v=>v&&v.title==='Bad dates')),'comps: '+comps.join(','));
// second comp, same start date, must not replace the first
await p.fill('#cT','Second theme');await p.fill('#cS',iso(td));await p.fill('#cE',iso(end));await p.click('#compForm button');await p.waitForTimeout(400);
{const ts=Object.entries(STORE).filter(([k])=>k.startsWith('comps/')).map(([,v])=>v.title);log('comp-same-day-keeps-both',ts.includes('Hidden Wigan')&&ts.includes('Second theme'),ts.join(' | '))}
// visitor enters competition
await as(false,'visitor3');await go('compete');await p.waitForTimeout(300);
const en=await p.$('[data-enter]');log('comp-enter-button',!!en,'');
if(en){await en.click();await p.waitForTimeout(200);log('comp-form-kind',(await p.inputValue('#fKind'))==='comp',await p.inputValue('#fKind'));
 await p.setInputFiles('#fPhoto',__dirname+'/photo2.jpg');await p.waitForTimeout(700);await p.fill('#fTitle','Old door');await p.fill('#fName','Jo');await p.fill('#fEmail','jo@example.org');await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(500);log('comp-entry-sent',(await msg()).includes('pending'),await msg());}
await as(true,'admin1');await go('review');await p.waitForTimeout(300);const q2=await p.textContent('#queue');log('review-comp-fee-flag',/fee/i.test(q2),'');
await p.check('#queue input[type=checkbox]');await p.click('[data-approve]');await p.waitForTimeout(400);
await go('compete');await p.waitForTimeout(400);const wsel=await p.$('select[id^=wp-]');log('winner-picker',!!wsel,'');
if(wsel){await p.click('[data-win]');await p.waitForTimeout(400);await p.screenshot({path:D+'/08-winner.png',fullPage:true});log('winner-set',Object.values(STORE).some(v=>v&&v.winner),'')}
// reject flow + dashboard + places + pages
await go('admin');await p.screenshot({path:D+'/09-dash.png'});
for(const v of ['aplaces','apages']){await go(v);await p.screenshot({path:D+'/10-'+v+'.png'});const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);log('overflow-'+v,ov<=1,ov+'px')}
// desktop
await p.setViewportSize({width:1280,height:800});for(const v of ['map','explore','admin','review']){await go(v);await p.screenshot({path:D+'/d-'+v+'.png'})}
log('no-js-errors',errs.length===0,JSON.stringify(errs.slice(0,8)));
fs.writeFileSync(D+'/results.json',JSON.stringify(R,null,1));await b.close()})();
