const {chromium}=require('playwright');const fs=require('fs');
const F='file://'+require('path').resolve(__dirname,'../map.html'), D=require('os').tmpdir()+'/wsq-shots';fs.mkdirSync(D,{recursive:true});
const MOCK=fs.readFileSync(__dirname+'/mock.js','utf8');
const R=[];const log=(id,ok,msg)=>{R.push([id,ok?'PASS':'FAIL',msg]);console.log(ok?'PASS':'FAIL',id,msg)};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},geolocation:{latitude:53.5417,longitude:-2.6375},permissions:['geolocation']});
const STORE={};global.STORE=STORE;await ctx.exposeFunction('__dbGet',()=>STORE);await ctx.exposeFunction('__dbPut',(k,v)=>{if(v===null)delete STORE[k];else STORE[k]=v});await ctx.addInitScript(MOCK+';window.__mockInit()');
// the app loads history and folklore from /lore.json; the tests open map.html from disk, so serve it here
await ctx.addInitScript('(()=>{const L='+fs.readFileSync(__dirname+'/../lore.json','utf8')+';const f=window.fetch.bind(window);window.fetch=(u,o)=>String(u)==="/lore.json"?Promise.resolve(new Response(JSON.stringify(L),{headers:{"content-type":"application/json"}})):f(u,o)})()');
// most tests check the drawn map; the street map is the default (30 Dec 2026) and has its own tests
await ctx.addInitScript(()=>{try{if(localStorage.getItem('mm-newmap')===null)localStorage.setItem('mm-newmap','0')}catch(e){}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>{if(!/localStorage/.test(e.message)||!p.url().startsWith('about:'))errs.push(e.message)});p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_PROXY|ERR_NAME/.test(m.text()))errs.push('console: '+m.text())});
const msg=async()=>(await p.textContent('#fMsg')).trim();
// the members page shows closed boxes; tests open them all, as an admin would with Open all
const go=async h=>{await p.goto(F+'#'+h);await p.waitForTimeout(500);if(h==='members')await p.evaluate(()=>{const b=document.getElementById('mOpenAll');if(b)b.click()}).catch(()=>{})};
// Everyone but 'guest*' has joined free; visitors are paid members except visitor4 and 'free*' (free tier). admin1 is the main admin.
const as=async(admin,uid)=>{await p.waitForTimeout(200);STORE.__who={admin,uid,owner:admin&&uid==='admin1'};if(!/^guest/.test(uid)&&!STORE['mem/'+uid]){STORE['mem/'+uid]={age:'16',t:Date.now()};STORE['prof/'+uid]={first:uid,last:'Tester',name:uid+' Tester',dob:'1990-01-01',email:uid+'@example.org',age:'16',t:Date.now()}}if(!admin&&!/^(guest|free)/.test(uid)&&uid!=='visitor4'&&!STORE['memb/'+uid])STORE['memb/'+uid]={on:true,t:Date.now()};await p.reload();await p.waitForTimeout(300)};
await p.goto(F);await as(false,'visitor1');await go('map');
await p.screenshot({path:D+'/01-map.png'});
// every view, overflow check
for(const v of ['map','explore','heritage','compete','gallery','more','jobs','me','about','privacy']){await go(v);
  const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);log('view-'+v,ov<=1,'horizontal overflow '+ov+'px');await p.screenshot({path:D+'/v-'+v+'.png'})}
// admin views hidden for visitor
await p.reload();await go('admin');const vis=await p.evaluate(()=>({h:location.hash,btn:!document.getElementById('modeBtn').classList.contains('hide'),dash:document.body.innerText.includes('Dashboard')}));log('visitor-blocked-admin',!vis.btn&&!vis.dash,JSON.stringify(vis));
await p.screenshot({path:D+'/v-visitor-admin.png'});
// open form
await go('map');await p.click('#postBtn').catch(e=>log('postBtn',false,e.message));await p.waitForTimeout(200);
log('form-open',await p.isVisible('#pf'),'form visible');
await p.click('#fKind-dd');await p.waitForTimeout(150);{const n=await p.$$eval('#fKind-dd ~ .ddlist .ddo',e=>e.length),vis=await p.isVisible('#fKind-dd ~ .ddlist'),hint=await p.textContent('#fKind-dd ~ .ddlist');log('dropdown-opens-in-page',vis&&n===5&&hint.includes('within 80 m'),n+' options');}
await p.screenshot({path:D+'/36-dropdown.png'});
await p.click('#fKind-dd ~ .ddlist .ddo:has-text("An old photo or memory")');await p.waitForTimeout(150);
log('dropdown-picks',(await p.inputValue('#fKind'))==='memory'&&(await p.textContent('#fKind-dd')).includes('An old photo')&&!(await p.isVisible('#fKind-dd ~ .ddlist'))&&await p.isVisible('#fYearL'),'');
await p.click('#fPlace-dd');await p.keyboard.press('Escape');await p.waitForTimeout(100);log('dropdown-esc-keeps-form',await p.isVisible('#dlg.on')&&!(await p.isVisible('#fPlace-dd ~ .ddlist')),'');
await p.selectOption('#fKind','memory');
await p.click('#fGo');log('val-nophoto',(await msg()).includes('photo'),await msg());
await p.setInputFiles('#fPhoto',__dirname+'/notimage.txt');await p.waitForTimeout(400);log('val-notimage',(await p.textContent('#fChecks')).includes("couldn't"),(await p.textContent('#fChecks')).slice(0,100));
await p.setInputFiles('#fPhoto',[__dirname+'/photo.jpg',__dirname+'/photo2.jpg']);await p.waitForTimeout(1000);
log('multi-photo-thumbs',(await p.$$('#fThumbs .th')).length===2,'');
{const c=await p.textContent('#fChecks');log('user-check-shown',c.includes('Quick check')&&c.includes('quality'),c.slice(0,160));log('user-no-metadata',!/camera|Camera|KB|px/.test(c),c.slice(0,160))}
await p.click('#fGo');log('val-notitle',(await msg()).includes('title'),await msg());
await p.fill('#fTitle','Pier in 1985');await p.fill('#fYear','1980s');await p.fill('#fStory','My grandad worked here.');await p.fill('#fTags','#WiganPier #memories');
await p.fill('#fName','Sam Tester');await p.fill('#fEmail','not-an-email');await p.click('#fGo');log('val-bademail',(await msg()).includes('valid email'),await msg());
await p.fill('#fEmail','sam@example.org');await p.check('input[name=age][value=u16]');await p.click('#fGo');log('val-u16',(await msg()).includes('Under 16'),await msg());
await p.fill('#fAdult','Pat Tester');await p.fill('#fAdultE','pat@example.org');await p.check('#fAdultOk');
await p.click('#fGo');log('val-ticks',(await msg()).includes('permission'),await msg());
await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(600);
log('submit-memory',(await msg()).includes('pending'),await msg());{const ib=Object.keys(STORE).find(k=>k.startsWith('inbox/'));const sb=(STORE[ib].subs||[]).find(x=>x.title==='Pier in 1985');log('multi-photo-saved',sb&&Array.isArray(sb.more)&&sb.more.length===1,JSON.stringify(sb&&sb.more).slice(0,80))}await p.screenshot({path:D+'/02-sent.png'});
// spotted far away (location is ~250m+ from most places?) choose a far place
await p.selectOption('#fKind','spotted');await p.selectOption('#fPlace','haigh').catch(()=>{});await p.setInputFiles('#fPhoto',__dirname+'/photo2.jpg');await p.waitForTimeout(700);
await p.fill('#fTitle','Haigh today');await p.fill('#fName','Sam');await p.fill('#fEmail','sam@example.org');await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(300);
log('val-spotted-far',(await msg()).includes('at the place'),await msg());
// Escape closes
await p.keyboard.press('Escape');await p.waitForTimeout(150);log('esc-closes',!(await p.isVisible('#pf')),'');
// areas on the map: tap an empty spot, add a new place there without GPS
await go('map');await p.waitForTimeout(400);log('area-labels',(await p.$$('#gArea text')).length>100,'');
{const r=await p.$eval('#mapBox',e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.width,b.height]});
 for(const [fx,fy] of [[.06,.66],[.08,.62],[.94,.68],[.92,.64],[.06,.42],[.08,.46],[.94,.5],[.92,.46]]){if(await p.isVisible('#peek [data-spotadd]'))break;await p.mouse.click(r[0]+r[2]*fx,r[1]+r[3]*fy);await p.waitForTimeout(300)}}
log('spot-card',await p.isVisible('#peek [data-spotadd]'),(await p.textContent('#peek')).slice(0,80));
await p.click('#peek [data-spotadd]');await p.waitForTimeout(400);
log('spot-opens-place-form',(await p.inputValue('#fKind'))==='place'&&(await p.textContent('#fNPWhere')).includes('picked on the map'),await p.textContent('#fNPWhere'));
await p.setInputFiles('#fPhoto',__dirname+'/photo2.jpg');await p.waitForTimeout(700);await p.fill('#fTitle','Old Mill Corner');await p.fill('#fNPAddr','Behind the chip shop');await p.fill('#fName','Sam');await p.fill('#fEmail','sam@example.org');await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(600);
log('place-without-gps',(await msg()).includes('pending'),await msg());
{const ib=Object.keys(STORE).find(k=>k.startsWith('inbox/'));const sb=(STORE[ib].subs||[]).find(x=>x.title==='Old Mill Corner');log('place-pinned-at-spot',sb&&typeof sb.lat==='number'&&sb.addr==='Behind the chip shop',JSON.stringify(sb&&[sb.lat,sb.lng,sb.addr]));STORE[ib]={...STORE[ib],subs:STORE[ib].subs.filter(x=>x.title!=='Old Mill Corner')}}
await p.reload();await p.waitForTimeout(400);
await p.keyboard.press('Escape');await p.waitForTimeout(150);
// Me shows pending
await go('me');log('me-pending',(await p.textContent('body')).match(/pending|Pending|waiting/)!==null,'');await p.screenshot({path:D+'/03-me.png'});
// admin
await as(true,'admin1');await go('review');await p.waitForFunction(()=>document.getElementById('queue').textContent.includes('Pier in 1985'),null,{timeout:8000}).catch(()=>{});await p.screenshot({path:D+'/04-review.png'});
const q=await p.textContent('#queue');log('review-sees-post',q.includes('Pier in 1985'),'');log('review-u16-flag',/16|adult/i.test(q),'');
log('review-shows-email',q.includes('sam@example.org'),'main admin sees the full email');
await p.click('[data-approve]');await p.waitForTimeout(200);log('approve-needs-tick',(await p.textContent('#queue')).includes('Tick the box'),'');
// photo viewer: every photo in a submission opens full size, with next/previous
{const extra=await p.$$('#queue .rev:first-child .po:not(.main) img');log('review-has-extra-photo',extra.length>=1,'');
 if(extra.length){await extra[0].click();await p.waitForTimeout(200);log('viewer-opens-extra-photo',await p.isVisible('#lb')&&(await p.textContent('#lbC')).includes('Photo 2 of'),await p.textContent('#lbC'));
  await p.click('#lbN');log('viewer-next-wraps',(await p.textContent('#lbC')).startsWith('Photo 1 of'),await p.textContent('#lbC'));
  await p.keyboard.press('Escape');await p.waitForTimeout(100);log('viewer-esc-closes',!(await p.isVisible('#lb')),'');}}
// admin picks the main photo and order before approving
{const before=await p.$$eval('#queue .rev:first-child .po img',a=>a.map(x=>x.getAttribute('src')));
 await p.click('#queue .rev:first-child [data-pmain][data-i="1"]');await p.waitForTimeout(150);
 const after=await p.$$eval('#queue .rev:first-child .po img',a=>a.map(x=>x.getAttribute('src')));
 log('choose-main-photo',before.length>1&&after[0]===before[1]&&after[1]===before[0]&&(await p.getAttribute('#queue .rev:first-child > div:first-child > img','src'))===before[1],'');
 globalThis.__mainPick=before[1];}

await p.check('#queue input[type=checkbox]');await p.click('[data-approve]');await p.waitForTimeout(500);
// visitor sees in gallery, no email leak
await as(false,'visitor2');await go('gallery');await p.waitForTimeout(400);const g=await p.textContent('#gal');
{const pk=Object.keys(STORE).find(k=>k.startsWith('posts/')&&STORE[k].title==='Pier in 1985');log('approved-uses-chosen-main',!!pk&&STORE[pk].img===globalThis.__mainPick&&STORE[pk].more.length===1,'')}
log('gallery-shows-approved',g.includes('Pier in 1985'),g.slice(0,120));
await as(false,'visitor1');await go('me');await p.waitForTimeout(300);
{const t=await p.textContent('#msgBox');log('approve-notifies-member',t.includes('Pier in 1985')&&t.includes('has been approved'),t.slice(0,140))}
{const h=await p.getAttribute('#mySubs a.gmap','href').catch(()=>'');log('google-maps-link',/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=.+Wigan/.test(h||''),h)}
await as(false,'visitor2');await go('gallery');await p.waitForTimeout(300);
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
if(await p.isVisible('#compForm')){await p.fill('#cT','Hidden Wigan');await p.fill('#cB','Find a detail most people walk past.');await p.fill('#cS',iso(td));await p.fill('#cE',iso(end));
 await p.click('#cWeek');await p.waitForTimeout(100);{const rows=await p.$$eval('#cTasks .trow input[data-tf=from]',a=>a.map(x=>x.value));log('comp-weekly-tasks',rows.length>=3&&rows[0]===iso(td),rows.join(','))}
 await p.selectOption('#cPT','points');await p.fill('#cP','300');log('comp-tiers-default',(await p.textContent('#cTot')).includes('100 places'),await p.textContent('#cTot'));
 await p.click('#compForm > button.btn');await p.waitForTimeout(400);{const c=Object.values(STORE).find(v=>v&&v.title==='Hidden Wigan');log('comp-saved-tasks-tiers',!!c&&c.tasks.length>=3&&c.tiers.length===3&&c.prizeType==='points'&&c.pts===300&&c.per===3,JSON.stringify(c&&[c.tasks.length,c.tiers.length,c.prizeType,c.pts]))}
 log('comp-create',(await p.textContent('#cMsg')).length>0,await p.textContent('#cMsg'))}else log('comp-form-visible',false,'compForm not visible on #compete as admin');
await p.screenshot({path:D+'/07-compete-admin.png',fullPage:true});
// end before start
await p.fill('#cT','Bad dates').catch(()=>{});await p.fill('#cS',iso(end)).catch(()=>{});await p.fill('#cE',iso(td)).catch(()=>{});await p.click('#compForm > button.btn').catch(()=>{});await p.waitForTimeout(300);
const comps=Object.keys(STORE).filter(k=>k.startsWith('comps/'));log('comp-rejects-end-before-start',!(Object.values(STORE).some(v=>v&&v.title==='Bad dates')),'comps: '+comps.join(','));
// second comp, same start date, must not replace the first
await p.fill('#cT','Second theme');await p.fill('#cS',iso(td));await p.fill('#cE',iso(end));await p.click('#compForm > button.btn');await p.waitForTimeout(400);
{const ts=Object.entries(STORE).filter(([k])=>k.startsWith('comps/')).map(([,v])=>v.title);log('comp-same-day-keeps-both',ts.includes('Hidden Wigan')&&ts.includes('Second theme'),ts.join(' | '))}
// visitor enters competition
await as(false,'visitor3');await go('compete');await p.waitForTimeout(300);
log('comp-no-entry-before-place',!(await p.$('[data-enter]')),'');
{const cid=Object.keys(STORE).find(k=>STORE[k]?.title==='Hidden Wigan').slice(6);globalThis.__cid=cid;
 log('comp-places-shown',(await p.textContent('#compNow')).includes('0 of 100 places taken'),'');
 await p.selectOption('#ct-'+cid,'1');await p.click('[data-cjoin="'+cid+'"]');await p.waitForTimeout(300);
 log('comp-take-place',STORE['centry/visitor3']?.c?.[cid]?.tier===1,JSON.stringify(STORE['centry/visitor3']));
 await p.screenshot({path:D+'/44-compete.png'});log('comp-payment-to-confirm',(await p.textContent('#compNow')).includes('payment to confirm'),'');}
const en=await p.$('[data-enter][data-task]');log('comp-enter-button',!!en,'');
if(en){await en.click();await p.waitForTimeout(200);log('comp-form-kind',(await p.inputValue('#fKind'))==='comp',await p.inputValue('#fKind'));
 log('comp-task-picker',await p.isVisible('#fTaskL')&&(await p.inputValue('#fTask'))==='0'&&(await p.textContent('#fTaskN')).includes('3 more'),await p.textContent('#fTaskN'));
 await p.setInputFiles('#fPhoto',[__dirname+'/photo.jpg',__dirname+'/photo2.jpg',__dirname+'/photo.jpg',__dirname+'/photo2.jpg']);await p.waitForTimeout(1200);await p.fill('#fTitle','Too many');await p.fill('#fName','Jo');await p.fill('#fEmail','jo@example.org');await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(300);
 log('comp-max-3-per-task',(await msg()).includes('3 more'),await msg());
 await p.setInputFiles('#fPhoto',__dirname+'/photo2.jpg');await p.waitForTimeout(700);await p.fill('#fTitle','Old door');await p.fill('#fName','Jo');await p.fill('#fEmail','jo@example.org');await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(500);log('comp-entry-sent',(await msg()).includes('pending'),await msg());}
await as(true,'admin1');await go('review');await p.waitForTimeout(300);const q2=await p.textContent('#queue');log('review-comp-fee-flag',/payment to confirm/i.test(q2)&&/Task 1/.test(q2),q2.slice(0,200));
await p.check('#queue input[type=checkbox]');await p.click('[data-approve]');await p.waitForTimeout(400);
await go('compete');await p.waitForTimeout(400);
{await p.click('#compNow details summary');await p.click('[data-cpaid][data-u=visitor3]');await p.waitForTimeout(300);log('comp-mark-paid',STORE['comps/'+globalThis.__cid]?.paid?.visitor3===true,'');
 const tw=await p.$('[data-twin]');log('task-winner-picker',!!tw,'');if(tw){await tw.click();await p.waitForTimeout(300);log('task-winner-set',!!STORE['comps/'+globalThis.__cid]?.taskWin?.['0'],JSON.stringify(STORE['comps/'+globalThis.__cid]?.taskWin))}}
await as(false,'visitor3');await go('me');await p.waitForTimeout(300);log('task-win-points',+(await p.textContent('#pts')).replace(/\D/g,'')>=350,await p.textContent('#pts'));
await as(true,'admin1');await go('compete');await p.waitForTimeout(400);const wsel=await p.$('select[id^=wp-]');log('winner-picker',!!wsel,'');
if(wsel){await p.click('[data-win]');await p.waitForTimeout(400);await p.screenshot({path:D+'/08-winner.png',fullPage:true});log('winner-set',Object.values(STORE).some(v=>v&&v.winner),'')}
// reject flow + dashboard + places + pages
await go('admin');await p.screenshot({path:D+'/09-dash.png'});
for(const v of ['aplaces','apages']){await go(v);await p.screenshot({path:D+'/10-'+v+'.png'});const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);log('overflow-'+v,ov<=1,ov+'px')}

// ---- new features
await as(false,'visitor2');await go('privacy');{const t=await p.textContent('#tPrivacy');log('privacy-page',t.includes('Account suspension')&&t.includes('safeguarding')&&t.includes('unsubscribe'),t.length+' chars');log('privacy-list',(await p.$$('#tPrivacy li')).length>5,'')}
{const t=await p.textContent('#tPrivacy');log('privacy-email',t.includes('info@thecrossnetwork.co.uk')&&!t.includes('[add email'),'');await go('about');log('about-uses-form',!!(await p.$('#v-about a[href="#contact"]'))&&!(await p.textContent('#v-about')).includes('@'),'')}
await p.screenshot({path:D+'/20-privacy.png'});
// reactions on a photo
const pid=Object.keys(STORE).find(k=>k.startsWith('posts/')).split('/')[1];
await go('gallery');await p.click('#v-gallery [data-post="'+pid+'"]');await p.waitForTimeout(400);
log('post-has-reactions',!!(await p.$('.sheet [data-rk] [data-rx=love]')),'');log('post-has-share',(await p.textContent('.sheet .share')).includes('Facebook'),'');
await p.click('.sheet [data-rx=love]');await p.waitForTimeout(300);
log('reaction-saved',STORE['reacts/visitor2']?.r?.['p_'+pid]==='love',JSON.stringify(STORE['reacts/visitor2']));
// message us, report a problem with a screenshot, flag post label
log('post-more-photos',(await p.$$('.sheet .morepics img')).length===1,'');log('flag-post-button',(await p.textContent('.sheet details summary')).includes('Flag this post'),'');
await p.click('.sheet [data-close]').catch(()=>{});await go('heritage');await p.click('#probBtn');await p.waitForTimeout(1500);
log('problem-opens-form',(await p.evaluate(()=>location.hash))==='#contact'&&(await p.inputValue('#cTopic'))==='problem','');
log('problem-screenshot-taken',!!(await p.$('#cShotPrev img.shot')),'');
await p.fill('#cName','Sam Test');await p.fill('#cEmail','sam@example.org');await p.fill('#cText','The heritage page froze when I scrolled.');await p.click('#cSend');await p.waitForTimeout(800);
{const it=(STORE['flags/visitor2']?.items||[]).find(x=>x.type==='contact');log('message-saved',!!it&&it.topic==='problem'&&it.name==='Sam Test'&&/froze/.test(it.note),JSON.stringify(it||{}).slice(0,200));
 log('message-has-screenshot',!!(it&&it.shot),'');log('message-has-screen-info',!!(it&&it.info&&it.info.w&&/heritage/.test(it.from)),JSON.stringify(it&&it.info));}
log('message-sent-note',(await p.textContent('#cMsg')).includes('Sent'),await p.textContent('#cMsg'));
await go('more');log('more-has-message-us',!!(await p.$('#v-more a[href="#contact"]')),'');
await go('gallery');await p.click('#v-gallery [data-post="'+pid+'"]');await p.waitForTimeout(400);
log('reaction-count-shown',(await p.textContent('.sheet [data-rx=love]')).includes('1'),await p.textContent('.sheet [data-rx=love]'));
await p.click('.sheet [data-rx=love]');await p.waitForTimeout(300);log('reaction-toggle-off',!STORE['reacts/visitor2'].r['p_'+pid],'');
await p.click('.sheet [data-rx=up]');await p.waitForTimeout(200);
await p.screenshot({path:D+'/21-post-sheet.png'});
// report
await p.click('.sheet details summary');await p.selectOption('#repWhy',{index:0});await p.fill('#repNote','Test report');await p.click('[data-report]');await p.waitForTimeout(300);
log('report-sent',(await p.textContent('#repMsg')).includes('moderators'),await p.textContent('#repMsg'));
await p.click('[data-report]');await p.waitForTimeout(200);log('report-no-dup',(await p.textContent('#repMsg')).includes('already'),'');
// heritage reactions + share for visitor, no admin upload button
await go('heritage');log('heritage-reactions',(await p.$$('#stories [data-rk]')).length>=5,'');log('heritage-no-upload-visitor',!(await p.$('[data-supload]')),'');
await p.click('#stories [data-rk] [data-rx=smile]');await p.waitForTimeout(300);log('story-reaction-saved',Object.keys(STORE['reacts/visitor2'].r).some(k=>k.startsWith('s_')),'');
// admin: report shows, take down
await as(true,'admin1');await go('review');await p.waitForTimeout(400);log('admin-sees-report',(await p.textContent('#flagBox')).includes('Test report'),'');
{const t=await p.textContent('#flagBox');log('admin-sees-message',t.includes('froze')&&t.includes('Problem report')&&t.includes('sam@example.org'),'');log('admin-sees-screenshot',!!(await p.$('#flagBox img[alt="Screenshot sent with the message"]')),'')}
await p.screenshot({path:D+'/22-reports.png'});
await p.click('[data-ftake]');await p.click('[data-ftake]');await p.waitForTimeout(500);
log('takedown-removes-post',!STORE['posts/'+pid],'');log('report-resolved',Object.keys(STORE).some(k=>k.startsWith('fres/')),'');
// admin heritage upload
await go('heritage');log('admin-upload-button',!!(await p.$('[data-supload]')),'');
{const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-supload="0"]')]);await fc.setFiles(__dirname+'/photo.jpg');}for(let i=0;i<40&&!STORE['content/site'];i++)await p.waitForTimeout(150);await p.waitForTimeout(300);
log('story-photo-saved',!!STORE['content/site']?.stories?.[0]?.img,'');log('story-photo-shown',!!(await p.$('#stories article:first-child .im img')),'');
await p.screenshot({path:D+'/23-heritage-admin.png'});
// pages editor keeps photo & privacy
await go('apages');log('editor-shows-photo',!!(await p.$('#pgStories img')),'');await p.click('#pgForm > div button.btn:not(.ghost)');await p.waitForTimeout(400);
await go('apages');if(!(await p.isVisible('#pgEmail')))await p.click('summary:has-text("Contact and sharing")');await p.fill('#pgEmail','hello@example.org');await p.click('#pgForm > div button.btn:not(.ghost)');for(let i=0;i<20&&STORE['content/site']?.email!=='hello@example.org';i++)await p.waitForTimeout(100);
await go('privacy');log('email-editable',(await p.textContent('#tPrivacy')).includes('hello@example.org'),'');
await go('apages');if(!(await p.isVisible('#pgEmail')))await p.click('summary:has-text("Contact and sharing")');await p.fill('#pgEmail','');await p.click('#pgForm > div button.btn:not(.ghost)');for(let i=0;i<20&&STORE['content/site']?.email!=='';i++)await p.waitForTimeout(100);
await go('privacy');log('email-default-back',(await p.textContent('#tPrivacy')).includes('info@thecrossnetwork.co.uk'),'');
// free photos from Wikimedia Commons: admin sees all with Hide/Use, visitors see shown ones, loaded only on tap
await go('map');await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(300);
log('commons-admin-sees-all',(await p.$$('#sheet .cm')).length===3&&!!(await p.$('#sheet [data-cmset]')),'');
await p.click('#sheet details:has([data-pcard]) summary');await p.fill('#sheet [data-pcard] [name=link]','https://example.org/pier-history');await p.click('#sheet [data-pcard] button.btn');for(let i=0;i<20&&!STORE['places/pier']?.link;i++)await p.waitForTimeout(100);
log('admin-edit-place-link',STORE['places/pier']?.link==='https://example.org/pier-history','');
log('commons-credit',(await p.textContent('#sheet .cm figcaption')).includes('Bryan Pready')&&!!(await p.$('#sheet .cm a[href*="creativecommons.org"]')),'');
log('commons-not-loaded-before-tap',!(await p.$('#sheet .cmimg img')),'');
await p.click('#sheet [data-cmset="g1116167"]');for(let i=0;i<20&&STORE['content/site']?.commons?.g1116167!==false;i++)await p.waitForTimeout(100);
log('commons-hide-saved',STORE['content/site']?.commons?.g1116167===false&&!!STORE['content/site'].privacy,'');
await p.keyboard.press('Escape');
log('editor-save-keeps-photo',!!STORE['content/site'].stories[0].img&&!!STORE['content/site'].privacy,'');
// members: message + suspend visitor1
await go('members');await p.waitForTimeout(300);const mt=await p.textContent('#memList');log('members-list',mt.includes('visitor1@example.org'),'');
await p.screenshot({path:D+'/24-members.png'});
await p.fill('#mt-visitor1','Hi Sam, thanks for the photo of the pier!');await p.setInputFiles('#mi-visitor1',__dirname+'/photo2.jpg');await p.waitForTimeout(700);
log('admin-attach-shown',(await p.textContent('#mi-visitor1n')).includes('Photo attached'),await p.textContent('#mi-visitor1n'));
await p.click('[data-msend=visitor1]');await p.waitForTimeout(300);
{const l=STORE['msgs/visitor1']?.list||[],x=l[l.length-1]||{};log('message-saved',x.text==='Hi Sam, thanks for the photo of the pier!'&&/^data:image\//.test(x.img||''),JSON.stringify(x).slice(0,80))}
log('attach-cleared-after-send',!(await p.textContent('#mi-visitor1n')).includes('Photo attached'),'');
await p.click('[data-susp=visitor1]');await p.click('[data-susp=visitor1]');await p.waitForTimeout(300);log('suspend-saved',STORE['susp/visitor1']?.on===true,'');
// visitor1 sees bell, message, suspension; blocked from posting and reacting
await as(false,'visitor1');await go('map');await p.waitForTimeout(300);log('bell-visible',await p.isVisible('#bellBtn'),'');log('bell-unread',+(await p.textContent('#bellDot'))>=1,await p.textContent('#bellDot'));
await p.click('#bellBtn');await p.waitForTimeout(400);log('message-shown',(await p.textContent('#msgBox')).includes('thanks for the photo'),'');log('message-photo-shown',!!(await p.$('#msgBox img.mimg')),'');
log('suspended-cannot-reply',await p.isHidden('#replyCard'),'');
log('suspended-banner',(await p.textContent('#suspBox')).includes('suspended'),'');log('frozen-no-withdraw',!(await p.$('[data-withdraw],[data-askremove]')),'');
await p.screenshot({path:D+'/25-me-suspended.png',fullPage:false});
await go('map');await p.click('#postBtn');await p.waitForTimeout(200);log('form-susp-banner',(await p.textContent('#fSusp')).includes('suspended'),'');
await p.selectOption('#fKind','memory');await p.setInputFiles('#fPhoto',__dirname+'/photo.jpg');await p.waitForTimeout(600);await p.fill('#fTitle','x');await p.fill('#fName','Sam');await p.fill('#fEmail','sam@example.org');await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(200);
log('suspended-cannot-post',(await msg()).includes('suspended'),await msg());await p.keyboard.press('Escape');
await go('heritage');await p.click('#stories [data-rk] [data-rx=up]');await p.waitForTimeout(200);log('suspended-cannot-react',!STORE['reacts/visitor1'],'');
await go('privacy');log('suspended-can-read',(await p.textContent('#tPrivacy')).length>500,'');
// lift; reload shows bell no unread
await as(true,'admin1');await go('members');await p.click('[data-unsusp=visitor1]');await p.waitForTimeout(300);log('unsuspend',!STORE['susp/visitor1'],'');
await as(false,'visitor1');await go('me');await p.waitForTimeout(300);log('bell-read',(await p.isHidden('#bellDot')),'');
log('reply-card-shown',await p.isVisible('#replyCard'),'');
await p.click('#rpGo');log('reply-needs-text',(await p.textContent('#rpM')).includes('Write a message'),'');
await p.fill('#rpT','Thanks! Here is the other side of the pier.');await p.setInputFiles('#rpF',__dirname+'/photo.jpg');await p.waitForTimeout(700);await p.click('#rpGo');await p.waitForTimeout(300);
{const l=STORE['reply/visitor1']?.list||[];log('reply-saved',l.length===1&&l[0].text.includes('other side')&&/^data:image\//.test(l[0].img||''),JSON.stringify(l).slice(0,80))}
{const t=await p.textContent('#msgBox');log('reply-in-thread',t.includes('You')&&t.includes('other side'),'')}
await as(true,'admin1');await go('admin');await p.waitForTimeout(300);
{const t=await p.textContent('#stats');log('dash-messages-to-answer',/1\s*Messages to answer/.test(t),'')}
await p.click('#stats a[data-mf=reply]');await p.waitForTimeout(400);
{const t=await p.textContent('#memList');log('admin-sees-reply',t.includes('other side')&&t.includes('Sent you a message')&&!t.includes('visitor2@'),t.slice(0,120))}
log('admin-sees-reply-photo',(await p.$$('#memList .msgs .me img.mimg')).length===1,'');
await p.selectOption('#mF','');await p.waitForTimeout(200);
await p.click('#bcCard summary');
{const n=await p.evaluate(()=>{const s=document.getElementById('bcTo');s.value='every';const e=bcList(),all=members();s.value='all';const j=bcList();return [e.length,all.length,j.length,e.some(m=>m.id==='admin1')]});log('broadcast-every-account',n[0]===n[1]-1&&n[0]>=n[2]&&!n[3],JSON.stringify(n))}

await p.click('#bcCard summary');await p.evaluate(()=>{const s=document.getElementById('bcTo');s.value='memb';s.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(100);
{const want=(await p.evaluate(()=>bcList().length));log('broadcast-count',(await p.textContent('#bcGo')).includes('Send to all paid members ('+want+' ')&&want>0,await p.textContent('#bcGo'))}
await p.evaluate(()=>{document.getElementById('bcCard').open=true});await p.waitForTimeout(150);
await p.click('#bcGo');log('broadcast-needs-text',(await p.textContent('#bcM')).includes('Write a message'),'');
await p.fill('#bcT','Photo walk this Saturday at 10am, meet at the pier!');await p.setInputFiles('#bcF',__dirname+'/photo2.jpg');await p.waitForTimeout(700);
await p.click('#bcGo');log('broadcast-confirm',(await p.textContent('#bcGo')).includes('Tap again'),'');await p.click('#bcGo');await p.waitForTimeout(800);
{const got=Object.keys(STORE).filter(k=>k.startsWith('msgs/')&&(STORE[k].list||[]).some(x=>x.text.includes('Photo walk'))).map(k=>k.slice(5));
 log('broadcast-paid-members',got.includes('visitor1')&&!got.includes('visitor4')&&!got.includes('admin1'),got.join(','));
 log('broadcast-has-photo',(STORE['msgs/visitor1'].list.slice(-1)[0].img||'').startsWith('data:image/'),'');
 log('broadcast-result',(await p.textContent('#bcM')).includes('Sent to '+got.length),await p.textContent('#bcM'))}
await p.evaluate(()=>{const d=document.getElementById('nlCard');if(d)d.open=true;renderNl()});await p.waitForTimeout(200);await p.click('#nlMemShow');await p.waitForTimeout(200);
{const h=await p.evaluate(()=>document.getElementById('nlBox').innerHTML);log('email-list-shows-members',/Everyone who has registered/.test(h)&&/nlMemCsv/.test(h)&&/<table>/.test(h)&&/Hide the email/.test(h),h.slice(-300))}
await p.evaluate(()=>{const d=document.getElementById('nlCard');if(d)d.open=false});
{const base=Object.values(STORE).find(v=>v&&Array.isArray(v.subs)&&v.subs.length)?.subs[0];STORE['inbox/visitor5']={subs:[Object.assign({},base,{k:'rjx1',title:'Blurry bridge',t:Date.now()})]};}
await p.reload();await go('review');await p.waitForTimeout(500);await p.selectOption('#why-rjx1','Poor quality');await p.click('[data-reject=rjx1]');await p.waitForTimeout(400);
{const l=STORE['msgs/visitor5']?.list||[],x=l[l.length-1]||{};log('decline-notifies-member',x.text&&x.text.includes('Blurry bridge')&&x.text.includes('wasn\'t approved')&&x.text.includes('Poor quality'),(x.text||'').slice(0,120))}
// staff notes: admin writes, moderator reads, member never sees them
await go('members');await p.waitForTimeout(300);
await p.click('.notes:has(#nt-visitor1) summary');await p.fill('#nt-visitor1','Sent a blurry photo twice, asked for a clearer one.');await p.click('[data-nadd=visitor1]');await p.waitForTimeout(300);
{const l=STORE['notes/visitor1']?.list||[];log('note-saved',l.length===1&&l[0].text.includes('blurry')&&!!l[0].by,JSON.stringify(l).slice(0,100))}
log('note-shown',(await p.textContent('#memList')).includes('asked for a clearer one'),'');
// trust: only the main admin can grant it
await p.click('[data-trust=visitor1][data-on="1"]');await p.waitForTimeout(300);log('trust-granted',STORE['trust/visitor1']?.on===true,'');
log('trust-pill',(await p.textContent('#memList')).includes('Trusted poster'),'');
await p.selectOption('#mF','trust');await p.waitForTimeout(200);{const t=await p.textContent('#memList');log('filter-trusted',t.includes('visitor1')&&!t.includes('visitor2@'),'')}await p.selectOption('#mF','');
STORE['staff/mod1']={role:'moderator',t:Date.now()};
await as(true,'mod1');await go('members');await p.waitForTimeout(400);
{const t=await p.textContent('#memList');log('mod-sees-notes',t.includes('asked for a clearer one'),'');log('mod-no-trust-button',!(await p.$('[data-trust]')),'');log('mod-no-surname',!t.includes('visitor1 Tester')&&!t.includes('Born '),'')}
await as(false,'visitor1');await go('me');await p.waitForTimeout(400);
{const t=await p.textContent('body');log('member-no-notes',!t.includes('asked for a clearer one'),'');log('member-sees-trusted',(await p.textContent('#memberCard')).includes('Trusted poster'),'')}
log('member-level-shown',/Level: \w+/.test(await p.textContent('#memberCard')),(await p.textContent('#memberCard')).match(/Level:[^·]*/)?.[0]||'');
// leaderboard: this week / month / year / all time; old months don't count
STORE['board/oldtimer']={team:'Old Timers',n:3,pts:9000,m:800,mo:'2001-01',w:0,wk:'2001-01-01',y:800,yr:'2001',t:1};
await p.reload();await go('me');await p.waitForTimeout(400);
{const t=await p.textContent('#board');log('board-month-default',(await p.getAttribute('#ptabs [data-bp=m]','aria-pressed'))==='true'&&!t.includes('Old Timers'),'')}
await p.click('#ptabs [data-bp=all]');await p.waitForTimeout(150);{const t=await p.textContent('#board');log('board-all-time',t.includes('Old Timers')&&t.includes('9,000')&&t.includes('Magpye legend'),'')}
await p.click('#ptabs [data-bp=w]');await p.waitForTimeout(150);log('board-week',!(await p.textContent('#board')).includes('Old Timers'),'');
{const b=STORE['board/visitor1'];log('board-saves-periods',b&&typeof b.m==='number'&&/^\d{4}-\d{2}$/.test(b.mo)&&/^\d{4}$/.test(b.yr)&&/^\d{4}-\d{2}-\d{2}$/.test(b.wk),JSON.stringify(b).slice(0,160))}
log('month-points-in-header',(await p.getAttribute('#pts','title')).includes('Lifetime'),await p.getAttribute('#pts','title'));
// an older member without a surname or date of birth is asked once
STORE['prof/visitor3']={first:'visitor3',email:'visitor3@example.org',age:'16',t:1};
await as(false,'visitor3');await go('me');await p.waitForTimeout(400);
log('details-asked',await p.isVisible('#pdForm'),'');
await p.fill('#pdS','Jones');await p.fill('#pdD','2015-01-01');await p.click('#pdGo');await p.waitForTimeout(200);log('details-under-16',/16 or over/.test(await p.textContent('#pdM')),'');
await p.fill('#pdD','1980-05-05');await p.click('#pdGo');await p.waitForTimeout(400);
log('details-saved',STORE['prof/visitor3']?.last==='Jones'&&STORE['prof/visitor3']?.dob==='1980-05-05'&&STORE['prof/visitor3']?.email==='visitor3@example.org'&&!(await p.isVisible('#pdForm')),JSON.stringify(STORE['prof/visitor3']).slice(0,140));
await as(true,'admin1');await go('members');await p.waitForTimeout(400);
{const t=await p.textContent('#memList');log('owner-sees-surname',t.includes('visitor3 Jones')&&t.includes('Born 05/05/1980'),'')}
await p.click('[data-trust=visitor1][data-on="0"]');await p.waitForTimeout(300);log('trust-removed',!STORE['trust/visitor1'],'');
delete STORE['staff/mod1'];

await as(false,'visitor3');await go('me');await p.waitForTimeout(300);log('askremove-available',!!(await p.$('[data-askremove]')),'');
await go('map');await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(300);log('commons-visitor-sees-shown',(await p.$$('#sheet .cm')).length===2&&!(await p.$('#sheet [data-cmset]')),'');
log('place-link-shown',!!(await p.$('#sheet a[href="https://example.org/pier-history"]'))&&!(await p.$('#sheet [data-pcard]')),'');
log('place-share-buttons',!!(await p.$('#sheet .share a[href*="facebook.com/sharer"][href*="themagpyemap.co.uk%2Fplaces%2F"]')),'');
await p.keyboard.press('Escape');await go('map');await p.click('#findChip');await p.fill('#mfQ','Leigh');await p.waitForTimeout(150);const ft=await p.textContent('#mfRes');await p.click('#mfRes [data-findtown="Leigh"]');await p.waitForTimeout(200);
log('map-find-town',ft.includes('Leigh')&&(await p.isHidden('#findPanel')),ft.slice(0,80));
{// Find any spot: coordinates, grid references, postcodes and Britain-wide names (Steve, 30 Dec 2026)
const peekT=async()=>(await p.isVisible('#peek'))?(await p.textContent('#peek')):'';
await p.click('#findChip');await p.fill('#mfQ','53.545, -2.632');await p.waitForTimeout(150);await p.click('#mfRes [data-findll]');await p.waitForTimeout(250);
let t=await peekT();log('find-coords',t.includes('53.54500, -2.63200')&&(await p.isHidden('#findPanel')),t.slice(0,90));
await p.click('#findChip');await p.fill('#mfQ','SD 624 000');await p.waitForTimeout(150);const gb=await p.$eval('#mfRes [data-findll]',b=>b.dataset.findll);await p.click('#mfRes [data-findll]');await p.waitForTimeout(250);
const [gla,gln]=gb.split(',').map(Number);t=await peekT();log('find-grid-ref',Math.abs(gla-53.4958)<.0005&&Math.abs(gln+2.5675)<.0005&&t.includes('Grid reference SD 624 000'),gb+' '+t.slice(0,60));
await p.click('#findChip');await p.fill('#mfQ','wn1 1aa');await p.waitForTimeout(150);t=await p.textContent('#mfRes');log('find-postcode-button',/Find postcode WN1 1AA/.test(t)&&!(await p.$('#mfRes [data-findplace]')),t.slice(0,60));
await p.evaluate(()=>{window.__geoQ=[];const f0=window.fetch;window.fetch=(u,o)=>{if(String(u).startsWith('/api/geocode')){window.__geoQ.push(String(u));const pc=/wn1/i.test(decodeURIComponent(u));return Promise.resolve(new Response(JSON.stringify(pc?{ok:true,src:'pc',list:[{n:'WN1 1AA',t:'Wigan Central, Wigan',lat:53.5451,lng:-2.632,z:17}]}:{ok:true,src:'osm',list:[{n:'Rivington, Chorley',t:'village · Lancashire, England',lat:53.6253,lng:-2.5486,bb:[53.61,53.64,-2.57,-2.52]}]})))}return f0(u,o)}});
await p.click('#mfRes [data-findgeo]');await p.waitForTimeout(250);t=await p.textContent('#mfRes');log('find-postcode-result',t.includes('WN1 1AA')&&t.includes('postcodes.io'),t.slice(0,80));
await p.click('#mfRes [data-findgeoi="0"]');await p.waitForTimeout(250);t=await peekT();log('find-postcode-goes',t.includes('WN1 1AA'),t.slice(0,60));
await p.click('#findChip');await p.fill('#mfQ','Rivington');await p.waitForTimeout(150);t=await p.textContent('#mfRes');log('find-britain-button',t.includes('Search all of Britain for “Rivington”'),t.slice(0,80));
await p.click('#mfRes [data-findgeo]');await p.waitForTimeout(250);t=await p.textContent('#mfRes');log('find-britain-result',t.includes('Rivington, Chorley')&&t.includes('© OpenStreetMap contributors')&&(await p.evaluate(()=>window.__geoQ.at(-1)))==='/api/geocode?q=Rivington',t.slice(0,90));
await p.click('#mfRes [data-findgeoi="0"]');await p.waitForTimeout(300);{const tt=await p.textContent('#toast');log('find-britain-area-fits',await p.isHidden('#findPanel')&&tt.includes('Showing Rivington, Chorley')&&!(await p.isVisible('#peek')),tt.slice(0,60))}
await p.keyboard.press('Escape');}
await p.click('#findChip');await p.fill('#mfQ','pier');await p.waitForTimeout(150);await p.click('#mfRes [data-findplace]');await p.waitForTimeout(300);log('map-find-place',(await p.isVisible('#sheet'))&&(await p.textContent('#sheet')).toLowerCase().includes('pier'),'');
await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(300);
await p.click('#sheet [data-vlink]');await p.waitForTimeout(200);await p.click('#vlU');await p.waitForTimeout(250);await p.click('#vlN');await p.waitForTimeout(250);log('form-stays-open-on-click',await p.isVisible('#vlU')&&!(await p.$eval('#sheet',s=>s.classList.contains('hide'))),'');await p.fill('#vlU','https://youtu.be/HuDkEFwo0aY');await p.fill('#vlName','Visitor Three');await p.fill('#vlE','v3@example.org');await p.check('#vlOk');await p.$eval('#vlF',f=>f.requestSubmit());
for(let i=0;i<20&&!(STORE['inbox/visitor3']?.subs||[]).some(x=>x.kind==='vlink');i++)await p.waitForTimeout(100);
log('member-sends-video',(STORE['inbox/visitor3']?.subs||[]).some(x=>x.kind==='vlink'&&x.yt==='HuDkEFwo0aY'&&x.place==='pier'),'');
{ // tapping the map closes an open card (Steve, 24 Dec 2026)
  const open=!(await p.$eval('#sheet',s=>s.classList.contains('hide')));
  const pt=await p.evaluate(()=>{const b=document.getElementById('mapBox').getBoundingClientRect();for(let y=b.top+120;y<b.bottom-140;y+=23)for(let x=b.left+30;x<b.right-30;x+=29){const el=document.elementFromPoint(x,y);if(el&&(el.id==='mapSvg'||el.closest('#mapSvg')||el.id==='mapBox'||el.id==='pins'))return [x,y]}return null});
  if(pt){await p.mouse.click(pt[0],pt[1]);await p.waitForTimeout(400)}
  log('tap-map-closes-card',open&&!!pt&&await p.$eval('#sheet',s=>s.classList.contains('hide')),JSON.stringify({open,pt}));
  await p.click('[data-place="pier"]').catch(()=>{});await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.waitForTimeout(250);
  log('escape-closes-card',await p.$eval('#peek',s=>s.classList.contains('hide')),''); }
// place stories (Steve, 23 Dec 2026): several per place; a member's goes for checking, staff add straight away, nothing is replaced
await p.keyboard.press('Escape');await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(300);
await p.click('#sheet [data-pstadd]');await p.waitForTimeout(200);await p.fill('#pstT','The ghost on the pier');await p.selectOption('#pstK','folk');await p.fill('#pstX','People say a woman in grey walks the end of the pier on foggy nights.\n\nFishermen in the 1920s told the story to their children.');await p.fill('#pstN','Visitor Three');await p.fill('#pstE','v3@example.org');await p.check('#pstOk');await p.$eval('#pstF',f=>f.requestSubmit());
for(let i=0;i<20&&!(STORE['inbox/visitor3']?.subs||[]).some(x=>x.kind==='pstory');i++)await p.waitForTimeout(100);
const pstSub=(STORE['inbox/visitor3']?.subs||[]).find(x=>x.kind==='pstory');
log('member-sends-story',!!pstSub&&pstSub.place==='pier'&&pstSub.stype==='folk'&&!Object.keys(STORE).some(k=>k.startsWith('pstory/')),'');
await as(true,'admin1');await go('review');await p.waitForTimeout(400);await p.check('#ok-'+pstSub.k);await p.click('[data-approve="'+pstSub.k+'"]');for(let i=0;i<20&&!STORE['pstory/'+pstSub.k];i++)await p.waitForTimeout(100);
log('admin-approves-story',STORE['pstory/'+pstSub.k]?.by==='Visitor'&&STORE['pstory/'+pstSub.k]?.byU==='visitor3'&&STORE['pstory/'+pstSub.k]?.text.includes('woman in grey'),JSON.stringify(STORE['pstory/'+pstSub.k]||{}).slice(0,120));
await go('map');await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(300);
await p.click('#sheet [data-pstadd]');await p.waitForTimeout(200);await p.fill('#pstT','The pier in the war');await p.selectOption('#pstK','war');await p.fill('#pstX','During the Second World War the pier was closed and used as a lookout post for the coast guard.');await p.check('#pstOk');await p.$eval('#pstF',f=>f.requestSubmit());
for(let i=0;i<20&&!Object.keys(STORE).some(k=>k.startsWith('pstory/')&&k!=='pstory/'+pstSub.k);i++)await p.waitForTimeout(100);
await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(400);
{const t=await p.$$eval('#sheet .pstc h4',l=>l.map(x=>x.textContent));log('place-keeps-every-story',t.length===2&&t.includes('The ghost on the pier')&&t.includes('The pier in the war')&&(await p.textContent('#sheet .pst')).includes('Shared by Visitor'),JSON.stringify(t))}
await p.keyboard.press('Escape');await as(false,'visitor3');
await p.keyboard.press('Escape');await go('castles');await p.waitForTimeout(200);await p.route('https://www.google.com/**',r=>r.fulfill({body:'<p>map</p>',contentType:'text/html'}));await p.click('#castleGo');await p.waitForTimeout(200);log('member-sees-castles',(await p.getAttribute('#castleBox iframe','src')||'').includes('google.com/maps/d/embed?mid=1sM4auVeZxtXn3YJJYO-xSKf9f9Y'),'');await go('map');
await p.keyboard.press('Escape');await go('map');await p.evaluate(()=>{const pr={lat:53.5426,lng:-2.6418};arcPinsSet([{slug:'tpin',t:'Test pier story',sum:'A story told at the pier.',cat:'Folklore and legend',loc:{name:'By the pier',lat:pr.lat+0.0005,lng:pr.lng}}])});await p.waitForTimeout(300);
log('arc-pin-drawn',await p.evaluate(()=>document.body.innerHTML.includes('arc-tpin')),'');
await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(300);log('place-links-story',(await p.textContent('#sheet')).includes('Test pier story')&&!!(await p.$('#sheet [data-arcopen="tpin"]')),'');
await p.evaluate(()=>showPlace('arc-tpin'));await p.waitForTimeout(300);log('story-pin-links-place',!!(await p.$('#sheet [data-arcopen="tpin"]'))&&!!(await p.$('#sheet [data-place="pier"]')),'');
await p.keyboard.press('Escape');await p.evaluate(()=>arcPinsSet([]));
STORE['arcq/tst']={slug:'tst',t:'Test ghost story',cat:'Mysteries',when:'1800s',sum:'s',p:['First para.','Second para.'],src:[['Src','https://example.org/a']],loc:{name:'Wigan',lat:53.54,lng:-2.63}};
await as(true,'admin1');await go('review');await p.waitForTimeout(400);
log('arcq-listed',(await p.textContent('#arqN'))==='1'&&(await p.textContent('#arqList')).includes('Test ghost story'),'');
await p.click('#arqList summary');await p.fill('[data-arq="tst"] [name=t]','Edited ghost story');await p.click('[data-arq="tst"] [data-arqgo]');await p.waitForTimeout(300);
log('arcq-needs-tick',!!STORE['arcq/tst']&&!STORE['arcp/tst'],'');
await p.check('[data-arq="tst"] [name=ok]');await p.click('[data-arq="tst"] [data-arqgo]');await p.waitForTimeout(500);
log('arcq-approve-publishes',!STORE['arcq/tst']&&!!STORE['arcp/tst']&&STORE['arcp/tst'].t==='Edited ghost story'&&STORE['arcp/tst'].p.length===2&&STORE['arcp/tst'].loc.lat===53.54,JSON.stringify(STORE['arcp/tst']||{}).slice(0,120));
STORE['arcq/sa1']={slug:'sa1',t:'Bulk one',cat:'Mysteries',p:['One.'],src:[]};STORE['arcq/sa2']={slug:'sa2',t:'Bulk two',cat:'Mysteries',p:['Two.'],src:[]};await as(true,'admin1');await go('review');await p.waitForTimeout(400);
log('arq-approve-off-until-ticked',await p.$eval('#arqGoAll',b=>b.disabled),'');
await p.check('#arqAll');await p.waitForTimeout(100);log('arq-select-all-counts',(await p.textContent('#arqGoAll')).includes('(2)'),await p.textContent('#arqGoAll'));
p.once('dialog',d=>d.accept());await p.click('#arqGoAll');for(let i=0;i<30&&(STORE['arcq/sa1']||STORE['arcq/sa2']);i++)await p.waitForTimeout(100);
log('arq-approve-all-publishes',!STORE['arcq/sa1']&&!STORE['arcq/sa2']&&STORE['arcp/sa1']?.t==='Bulk one'&&STORE['arcp/sa2']?.t==='Bulk two','');
await as(false,'visitor3');await go('map');
await p.keyboard.press('Escape');await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(300);
await p.click('#sheet [data-cmload]');await p.waitForTimeout(500);log('commons-loads-on-tap',(await p.$$('#sheet .cmimg img, #sheet .cmimg.fail')).length===2,'');
await p.keyboard.press('Escape');await go('me');await p.waitForTimeout(200);
await p.click('[data-askremove]');await p.click('[data-askremove]');await p.waitForTimeout(300);log('removal-request-saved',(STORE['flags/visitor3']?.items||[]).some(x=>x.type==='removal'),'');log('removal-shown',(await p.textContent('#mySubs')).includes('Removal requested'),'');
// email opt-in stored
log('emailOk-field',STORE['inbox/visitor1'].subs.every(x=>'emailOk' in x),'');


// ---- businesses
await as(false,'visitor4');await go('business');log('biz-page-empty',(await p.textContent('#bizList')).includes('first'),'');
await go('bizjoin');await p.fill('#bzName','Pier Cafe');await p.fill('#bzDesc','Breakfasts and brews by the canal at Wigan Pier.');await p.fill('#bzWeb','not a site');
await p.setInputFiles('#bzLogo',__dirname+'/photo2.jpg');await p.waitForTimeout(400);await p.fill('#bzCN','Alex Owner');await p.fill('#bzCE','alex@example.org');await p.check('#bz1');await p.check('#bz2');
await p.click('#bzGo');await p.waitForTimeout(200);log('biz-bad-web',(await p.textContent('#bzMsg')).includes('website'),await p.textContent('#bzMsg'));
await p.fill('#bzWeb','www.pier-cafe.co.uk');await p.check('#bzHere');await p.check('input[name=bplan][value=year]');await p.click('#bzGo');
for(let i=0;i<30&&!STORE['bizapps/visitor4'];i++)await p.waitForTimeout(100);await p.waitForTimeout(200);
const app=STORE['bizapps/visitor4']?.apps?.[0];log('biz-app-saved',!!app&&app.web==='https://www.pier-cafe.co.uk'&&app.plan==='year'&&typeof app.lat==='number',JSON.stringify(app&&{web:app.web,plan:app.plan,lat:app.lat}));
{const t=await p.textContent('#bzPay');log('biz-invoice-next-steps',t.includes('email an invoice for £100 (one year)')&&t.includes('alex@example.org')&&t.includes('goes live'),t.slice(0,140))}
await p.screenshot({path:D+'/30-bizjoin.png'});
await go('me');log('biz-account-waiting',(await p.textContent('#myBizBox')).includes('Waiting for approval'),'');
// admin approve
await as(true,'admin1');await go('admin');log('dash-biz-stat',(await p.textContent('#stats')).includes('Business applications'),'');
await go('abiz');await p.waitForTimeout(300);log('abiz-app-shown',(await p.textContent('#bizApps')).includes('alex@example.org'),'');await p.screenshot({path:D+'/31-abiz.png'});
await p.click('[data-bapp] button.btn:not(.ghost)');for(let i=0;i<20&&!STORE['biz/'+app.k];i++)await p.waitForTimeout(100);
let bz=STORE['biz/'+app.k];log('biz-approved-unpaid',!!bz&&bz.paidUntil===''&&!('email' in bz)&&!('contact' in bz),JSON.stringify(bz&&{paid:bz.paidUntil,web:bz.web}));
for(let i=0;i<30&&!Object.keys(STORE).some(k=>k.startsWith('news/')&&String(STORE[k]?.text).includes('Pier Cafe'));i++)await p.waitForTimeout(100);
{const k=Object.keys(STORE).find(k=>k.startsWith('news/')&&String(STORE[k]?.text).includes('Pier Cafe'));log('biz-welcome-news-post',!!k&&STORE[k].kind==='news'&&STORE[k].text.includes('#NewBusiness'),k?STORE[k].text.slice(0,80):'none')}
await p.waitForTimeout(300);log('unpaid-listed',(await p.textContent('#bizUnpaid')).includes('Pier Cafe'),'');
await go('admin');await p.waitForTimeout(200);log('dash-invoices-stat',/1\s*Invoices waiting/.test(await p.textContent('#stats')),'');
await as(false,'visitor5');await go('business');log('unpaid-not-listed',!(await p.textContent('#bizList')).includes('Pier Cafe'),'');
await as(false,'visitor4');await go('me');log('account-invoice-sent',(await p.textContent('#myBizBox')).includes('Invoice sent'),'');
await as(true,'admin1');await go('abiz');await p.waitForTimeout(300);await p.evaluate(()=>{window.__clip=[];navigator.clipboard.writeText=t=>{window.__clip.push(t);return Promise.resolve()}});
await p.click('#bizUnpaid [data-copytext]');await p.waitForTimeout(200);{const c=await p.evaluate(()=>window.__clip.pop()||'');log('invoice-email-text',c.includes('Amount due: £100.00')&&c.includes('Hello Alex')&&c.includes(app.k.toUpperCase()),c.slice(0,120))}
await p.screenshot({path:D+'/31b-unpaid.png'});
await p.click('#bizUnpaid [data-brenew][data-plan=year]');for(let i=0;i<20&&!STORE['biz/'+app.k].paidUntil;i++)await p.waitForTimeout(100);
bz=STORE['biz/'+app.k];log('biz-published',bz.paidUntil>new Date().toISOString().slice(0,10),bz.paidUntil);await p.waitForTimeout(300);
// stripe links
await p.click('#v-abiz details:has(#stForm) summary');await p.fill('#stM','https://example.com/pay');await p.click('#stForm button');await p.waitForTimeout(200);log('stripe-rejects-non-stripe',(await p.textContent('#stMsg')).includes('Payment Links'),'');
await p.fill('#stM','https://buy.stripe.com/test_month');await p.fill('#stY','https://buy.stripe.com/test_year');await p.click('#stForm button');await p.waitForTimeout(300);log('stripe-saved',STORE['content/site']?.stripeY==='https://buy.stripe.com/test_year'&&!!STORE['content/site']?.privacy,'');
// visitor sees listing
await as(false,'visitor5');await go('business');const bl=await p.textContent('#bizList');log('biz-listed',bl.includes('Pier Cafe'),'');
log('biz-squares',await p.$$eval('#bizList .bsq',a=>a.length>0&&a.every(x=>x.querySelector('.bsq-im')&&/^VIEW$/.test(x.querySelector('[data-bizview]').textContent.trim()))),'');
log('maggie-on-business',await p.$eval('#v-business .maggie',m=>{const i=m.querySelector('img'),a=m.querySelector('figcaption a');return i.getAttribute('src')==='maggie.webp'&&i.complete&&i.naturalWidth>0&&/Maggie/.test(i.alt)&&i.naturalWidth===520&&i.naturalHeight===520&&a.getAttribute('href')==='https://themagpyemap.co.uk'&&a.textContent==='https://Themagpyemap.co.uk'}),'');
await p.screenshot({path:D+'/32-business.png'});await p.click('#bizList [data-bizview]');await p.waitForTimeout(300);
log('biz-website-link',await p.isVisible('#bizDlg a[rel~=sponsored]')&&(await p.getAttribute('#bizDlg a[rel~=sponsored]','href'))==='https://www.pier-cafe.co.uk','');await p.screenshot({path:D+'/32b-business-view.png'});await p.click('#bizDlg [data-bizclose]');await p.waitForTimeout(150);log('biz-view-closes',!(await p.isVisible('#bizDlg')),'');
await go('explore');log('explore-biz-cat',(await p.textContent('#cats')).includes('Local businesses'),'');
await go('business');await p.click('#bizList [data-bizview]');await p.waitForTimeout(300);await p.click('#bizDlg [data-goto]');await p.waitForTimeout(500);log('biz-peek-website',!!(await p.$('#peek a[rel~=sponsored]')),'');
await p.screenshot({path:D+'/33-biz-peek.png'});
// applicant pay link
await as(false,'visitor4');await go('me');const href=await p.getAttribute('#myBizBox a','href').catch(()=>null);log('biz-account-live-renew',(await p.textContent('#myBizBox')).includes('Live')&&!!href&&href.startsWith('https://buy.stripe.com/test_year?prefilled_email=alex%40example.org&client_reference_id='),href||'');
// admin: expire, hide, renew
await as(true,'admin1');await go('abiz');await p.waitForTimeout(300);await p.click('#bizAll details summary');
await p.fill('[data-bedit] input[name=paid]','2020-01-01');await p.click('[data-bedit] button.btn:not(.ghost)');for(let i=0;i<20&&STORE['biz/'+app.k].paidUntil!=='2020-01-01';i++)await p.waitForTimeout(100);
await as(false,'visitor5');await go('business');log('biz-expired-hidden',!(await p.textContent('#bizList')).includes('Pier Cafe'),'');
await as(true,'admin1');await go('abiz');await p.waitForTimeout(300);await p.click('#bizAll details summary');await p.click('[data-brenew][data-plan=month]');await p.waitForTimeout(400);
log('biz-renew-from-today',STORE['biz/'+app.k].paidUntil>new Date().toISOString().slice(0,10),STORE['biz/'+app.k].paidUntil);
await p.click('[data-bhide]');await p.waitForTimeout(400);
await as(false,'visitor5');await go('business');log('biz-hidden',!(await p.textContent('#bizList')).includes('Pier Cafe'),'');
// renewals due + export
{const d=new Date(Date.now()+10*864e5),iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
await as(true,'admin1');await go('abiz');await p.waitForTimeout(300);await p.click('#bizAll details summary');await p.click('[data-bhide]');await p.waitForTimeout(300);
await p.fill('[data-bedit] input[name=paid]',iso);await p.click('[data-bedit] button.btn:not(.ghost)');for(let i=0;i<20&&STORE['biz/'+app.k].paidUntil!==iso;i++)await p.waitForTimeout(100);
await p.waitForTimeout(300);const due=await p.textContent('#bizDue');log('renewal-due-listed',due.includes('Pier Cafe')&&/Runs out in (9|10) days/.test(due),due.slice(0,120));
await p.screenshot({path:D+'/34-renewals.png'});
await p.evaluate(()=>{window.__clip=[];navigator.clipboard.writeText=t=>{window.__clip.push(t);return Promise.resolve()}});
await p.click('#bizDue [data-copytext]');await p.waitForTimeout(200);let c=await p.evaluate(()=>window.__clip.pop()||'');
log('reminder-email-text',c.includes('Pier Cafe')&&c.includes('https://buy.stripe.com/test_year')&&c.includes('Hello Alex'),c.slice(0,160));
await p.click('[data-csv=biz]');await p.waitForTimeout(200);c=await p.evaluate(()=>window.__clip.pop()||'');const ln=c.split('\n');
log('biz-export',ln.length===2&&ln[0].startsWith('Business\tType\tStatus')&&ln[1].includes('Pier Cafe')&&ln[1].includes('alex@example.org')&&ln[1].split('\t').length===14,JSON.stringify(ln[1]||''));
await go('admin');await p.waitForTimeout(300);{const t=await p.textContent('#dashBiz');log('dash-biz-clients',/Pier Cafe/.test(t)&&/Yearly/.test(t)&&/need/.test(t)&&/Runs out in/.test(t)&&!!(await p.$('#dashBiz tr.flag'))&&!!(await p.$('#v-admin a[href="#abiz"]')),t.slice(0,160))}
await p.screenshot({path:D+'/34a-dash-biz.png'});await go('abiz');await p.waitForTimeout(300);await p.click('#bizDue [data-brenew][data-plan=year]');for(let i=0;i<20&&STORE['biz/'+app.k].paidUntil===iso;i++)await p.waitForTimeout(100);log('renew-from-due',STORE['biz/'+app.k].paidUntil>iso,STORE['biz/'+app.k].paidUntil);
await go('admin');await p.waitForTimeout(200);log('dash-renewals-stat',(await p.textContent('#stats')).includes('Renewals due'),'');
// business clients on the admin dashboard: how each pays, when it comes off, and a flag on any that need updating
// admin adds a business straight onto the business page: logo, website and a description of up to 200 characters
await go('abiz');await p.waitForTimeout(300);log('ab-desc-limit',(await p.getAttribute('#abDesc','maxlength'))==='200','');
await p.setInputFiles('#abLogo',__dirname+'/photo2.jpg');await p.fill('#abName','Corner Bakery');await p.fill('#abWeb','www.cornerbakery.co.uk');await p.fill('#abDesc','Fresh bread, barm cakes and pies baked every morning.');await p.selectOption('#abPlan','perm');
await p.click('#abGo');let cb=null;for(let i=0;i<40&&!cb;i++){await p.waitForTimeout(100);cb=Object.entries(STORE).find(([k,v])=>k.startsWith('biz/')&&v&&v.name==='Corner Bakery')}
log('ab-added',!!cb&&cb[1].perm===true&&cb[1].web==='https://www.cornerbakery.co.uk'&&!!cb[1].logo&&typeof cb[1].ord==='number'&&!cb[1].hidden,JSON.stringify(cb&&cb[1]).slice(0,200));
await p.waitForTimeout(500);await p.screenshot({path:D+'/34-abiz-add.png'});
// order on the business page: the arrows move a business
{const first=async()=>(await p.textContent('#bizOrd li span')).trim();const f0=await first();await p.click('#bizOrd li [data-dir="1"]');await p.waitForTimeout(800);const f1=await first();log('biz-reorder',f0!==f1,f0+' -> '+f1)}
// the business page: the two logos, squares 2 across, the logo opens the website in a new tab, the arrow drops the description, sharing
await as(false,'visitor5');await go('business');await p.waitForTimeout(400);
log('ccn-logo-on-business',await p.$eval('#v-business img[src="ccn-logo.webp"]',i=>i.complete&&i.naturalWidth===400&&/Cross Community Network/.test(i.alt)&&i.closest('figure').querySelector('a').getAttribute('href')==='https://thecrossnetwork.co.uk'&&i.closest('figure').querySelector('a').textContent==='https://Thecrossnetwork.co.uk'),'');
{const r=await p.$$eval('#v-business .maggie figcaption a',a=>a.map(x=>Math.round(x.getBoundingClientRect().top)));log('brand-links-level',r.length===2&&r[0]===r[1],JSON.stringify(r));
 await p.click('[data-bmore=ccn]');await p.waitForTimeout(150);log('brand-more-dropdown',await p.isVisible('#bd-ccn')&&/community interest company/.test(await p.textContent('#bd-ccn')),'')}
log('biz-permanent-listed',(await p.textContent('#bizList')).includes('Corner Bakery'),'');
log('biz-two-across',await p.$eval('#bizList',g=>getComputedStyle(g).gridTemplateColumns.split(' ').length)===2,'');
log('biz-logo-new-tab',await p.$$eval('#bizList a.bsq-im',a=>a.length>0&&a.every(x=>x.target==='_blank'&&/^https:\/\//.test(x.href))),'');
{const bt=await p.$('#bizList [data-bmore]'),id=await bt.getAttribute('data-bmore');log('biz-desc-hidden',!(await p.isVisible('#bd-'+id)),'');await bt.click();await p.waitForTimeout(200);
 log('biz-desc-dropdown',await p.isVisible('#bd-'+id)&&(await bt.getAttribute('aria-expanded'))==='true',(await p.textContent('#bd-'+id)).slice(0,60));
 await p.evaluate(()=>{window.__clip=[];Object.defineProperty(navigator,'share',{value:undefined,configurable:true});navigator.clipboard.writeText=t=>{window.__clip.push(t);return Promise.resolve()}});
 await p.click('#bd-'+id+' [data-bshare]');await p.waitForTimeout(200);let c=await p.evaluate(()=>window.__clip.pop()||'');log('biz-share-one',c==='https://themagpyemap.co.uk/#biz-'+id,c);
 await p.click('#v-business [data-bshare=""]');await p.waitForTimeout(200);c=await p.evaluate(()=>window.__clip.pop()||'');log('biz-share-page',c==='https://themagpyemap.co.uk/#business',c);
 await p.screenshot({path:D+'/35-business-squares.png',fullPage:true});
 await go('biz-'+id);await p.waitForTimeout(600);log('biz-shared-link-opens',await p.isVisible('#bizDlg')&&(await p.textContent('#bizDlg h2')).length>0,'');await p.click('#bizDlg [data-bizclose]').catch(()=>{})}
await p.setViewportSize({width:1280,height:800});await go('business');await p.waitForTimeout(300);log('biz-three-across',await p.$eval('#bizList',g=>getComputedStyle(g).gridTemplateColumns.split(' ').length)===3,'');await p.screenshot({path:D+'/36-business-desktop.png',fullPage:true});await p.setViewportSize({width:390,height:844});
if(cb)Reflect.deleteProperty(STORE,cb[0]);await p.waitForTimeout(400);await as(true,'admin1');
await go('members');await p.waitForTimeout(300);await p.evaluate(()=>{window.__clip=[];navigator.clipboard.writeText=t=>{window.__clip.push(t);return Promise.resolve()}});
await p.click('[data-csv=mem]');await p.waitForTimeout(200);c=await p.evaluate(()=>window.__clip.pop()||'');const ml=c.split('\n');
log('members-export',ml[0].startsWith('Name\tEmail\tTeam')&&ml.length>2&&ml.slice(1).every(r=>r.split('\t').length===12),ml.length+' rows');
await p.selectOption('#mF','mkt');await p.click('[data-csv=mem]');await p.waitForTimeout(200);c=await p.evaluate(()=>window.__clip.pop()||'');
log('members-export-marketing-only',c.split('\n').slice(1).every(r=>r.split('\t')[8]==='Yes'),c.split('\n').length-1+' rows');
await p.evaluate(()=>{navigator.clipboard.writeText=()=>Promise.reject(new Error('blocked'))});await p.click('[data-csv=mem]');await p.waitForTimeout(200);
log('export-fallback-box',(await p.inputValue('#csvDlg textarea')).startsWith('Name\tEmail'),'');await p.screenshot({path:D+'/35-export-fallback.png'});await p.click('[data-csvclose]');
log('export-fallback-closes',!(await p.$('#csvDlg')),'');
await go('abiz');await p.waitForTimeout(300);if(!(await p.isVisible('[data-bedit] input[name=name]')))await p.click('#bizAll details summary');await p.fill('[data-bedit] input[name=name]','=HYPERLINK("x")');await p.click('[data-bedit] button.btn:not(.ghost)');for(let i=0;i<20&&!String(STORE['biz/'+app.k].name).startsWith('=');i++)await p.waitForTimeout(100);
await p.evaluate(()=>{window.__clip=[];navigator.clipboard.writeText=t=>{window.__clip.push(t);return Promise.resolve()}});await p.click('[data-csv=biz]');await p.waitForTimeout(200);c=await p.evaluate(()=>window.__clip.pop()||'');
log('export-formula-safe',c.split('\n')[1].startsWith("'=HYPERLINK"),c.split('\n')[1].slice(0,40));}

// autofill: contact details and photo details
{await as(false,'visitor1');await go('map');await p.click('#postBtn');await p.waitForTimeout(250);
const nm=await p.inputValue('#fName'),em=await p.inputValue('#fEmail');log('autofill-contact',!!nm&&em.includes('@')&&await p.isVisible('#fWho'),nm+' / '+em);
await p.selectOption('#fKind','memory');await p.selectOption('#fPlace','haigh');await p.fill('#fYear','');
await p.setInputFiles('#fPhoto',__dirname+'/photo-exif.jpg');for(let i=0;i<20&&!(await p.inputValue('#fYear'));i++)await p.waitForTimeout(100);
log('autofill-year-from-photo',(await p.inputValue('#fYear'))==='1987',await p.inputValue('#fYear'));
log('autofill-place-from-photo',(await p.inputValue('#fPlace'))==='pier'&&(await p.textContent('#fPlace-dd')).includes('Wigan Pier'),await p.inputValue('#fPlace'));
log('autofill-explained',(await p.textContent('#fAuto')).includes('1987')&&(await p.textContent('#fAuto')).includes('Wigan Pier'),await p.textContent('#fAuto'));
await p.screenshot({path:D+'/38-autofill.png'});
await p.click('[data-clearwho]');await p.waitForTimeout(100);log('autofill-clear',!(await p.inputValue('#fName'))&&!(await p.inputValue('#fEmail'))&&!(await p.isVisible('#fWho')),'');
await p.keyboard.press('Escape');
await as(false,'visitor4');await go('bizjoin');await p.waitForTimeout(300);log('autofill-business-contact',(await p.inputValue('#bzCE'))==='alex@example.org'&&(await p.inputValue('#bzCN'))==='Alex Owner',await p.inputValue('#bzCE'));}
// add your own place from the share form
{await as(false,'visitor6');await go('map');await p.click('#postBtn');await p.waitForTimeout(250);await p.selectOption('#fKind','memory');
await p.click('#fPlace-dd');await p.waitForTimeout(100);const last=await p.textContent('#fPlace-dd ~ .ddlist .ddo >> nth=-1');log('new-place-option',last.includes('Somewhere new'),last);
await p.click('#fPlace-dd ~ .ddlist .ddo >> nth=-1');await p.waitForTimeout(150);log('new-place-box-shows',await p.isVisible('#fNewBox'),'');
await p.fill('#fTitle','Grandad at the old brickworks');await p.fill('#fName','Jo');await p.fill('#fEmail','jo@example.org');await p.check('#c1');await p.check('#c2');
await p.setInputFiles('#fPhoto',__dirname+'/photo2.jpg');await p.waitForTimeout(600);
await p.click('#fGo');await p.waitForTimeout(200);log('new-place-needs-name',(await msg()).includes('name of the new place'),await msg());
await p.fill('#fNPName','Old Brickworks');await p.fill('#fNPAddr','Off Poolstock Lane');await p.click('#fGo');await p.waitForTimeout(200);log('new-place-needs-location',(await msg()).includes('Show us where'),await msg());
await p.click('[data-npwhere=map]');await p.waitForTimeout(300);log('pick-closes-form',!(await p.isVisible('#dlg.on')),'');
await p.mouse.click(200,420);await p.waitForTimeout(300);log('pick-reopens-form',await p.isVisible('#dlg.on')&&(await p.textContent('#fNPWhere')).includes('picked on the map'),await p.textContent('#fNPWhere'));
await p.screenshot({path:D+'/39-new-place.png'});
await p.click('#fGo');await p.waitForTimeout(600);log('new-place-sent',(await msg()).includes('pending'),await msg());
const sub=(STORE['inbox/visitor6']?.subs||[]).slice(-1)[0];log('new-place-saved',!!sub&&sub.place===null&&sub.newPlace?.name==='Old Brickworks'&&sub.newPlace.how==='map'&&typeof sub.lat==='number',JSON.stringify(sub&&sub.newPlace));
await as(true,'admin1');await go('review');await p.waitForTimeout(300);log('review-shows-new-place',(await p.textContent('#queue')).includes('New place suggested: Old Brickworks'),'');
await p.check('#ok-'+sub.k);await p.click('[data-approve="'+sub.k+'"]');for(let i=0;i<20&&!STORE['posts/'+sub.k];i++)await p.waitForTimeout(100);
log('new-place-added',STORE['pois/'+sub.k+'p']?.name==='Old Brickworks'&&STORE['posts/'+sub.k]?.place==='c-'+sub.k+'p',JSON.stringify({poi:STORE['pois/'+sub.k+'p']?.name,place:STORE['posts/'+sub.k]?.place}));
await go('explore');await p.waitForTimeout(300);log('new-place-listed',(await p.textContent('#poiList')).includes('Old Brickworks'),'');
// photo GPS sets the new place's location
await as(false,'visitor6');await go('map');await p.click('#postBtn');await p.waitForTimeout(250);await p.selectOption('#fKind','memory');await p.selectOption('#fPlace','__new');await p.waitForTimeout(100);
await p.setInputFiles('#fPhoto',__dirname+'/photo-exif.jpg');for(let i=0;i<20&&!(await p.textContent('#fNPWhere')).includes('photo');i++)await p.waitForTimeout(100);
log('new-place-from-photo-gps',(await p.textContent('#fNPWhere')).includes('Where the photo was taken')&&(await p.inputValue('#fPlace'))==='__new',await p.textContent('#fNPWhere'));await p.keyboard.press('Escape');}
// every choice box is a dropdown
{await as(true,'admin1');let bad=[];
for(const v of ['explore','gallery','business','bizjoin','jobs','members','review','abiz','aplaces','apages','compete','admin']){await go(v);await p.waitForTimeout(250);
  const r=await p.evaluate(v=>{const sec=document.getElementById('v-'+v);const raw=[...sec.querySelectorAll('select')].filter(x=>!x.dataset.dd||x.getBoundingClientRect().width>2);const btn=[...sec.querySelectorAll('.dd')].length;return {raw:raw.map(x=>x.id||x.name||'?'),btn}},v);
  if(r.raw.length)bad.push(v+':'+r.raw.join(','))}
log('all-selects-are-dropdowns',!bad.length,bad.join(' | ')||'ok');
await go('business');await p.click('#bT-dd');await p.waitForTimeout(150);const box=await p.evaluate(()=>{const r=document.querySelector('#bT-dd ~ .ddlist').getBoundingClientRect();return {l:r.left,r:r.right,w:innerWidth}});
log('inline-dropdown-on-screen',box.l>=0&&box.r<=box.w,JSON.stringify(box));await p.screenshot({path:D+'/37-filter-dropdown.png'});
await p.click('#bT-dd ~ .ddlist .ddo:has-text("Shops")');await p.waitForTimeout(150);log('inline-dropdown-filters',(await p.inputValue('#bT'))==='shop'&&(await p.textContent('#bT-dd')).includes('Shops'),'');
await go('members');await p.click('#mF-dd');await p.click('#mF-dd ~ .ddlist .ddo:has-text("Frozen or suspended")');await p.waitForTimeout(150);log('members-filter-dropdown',(await p.inputValue('#mF'))==='susp'&&(await p.textContent('#mF-dd')).includes('suspended'),'');
await p.evaluate(()=>{document.getElementById('mF').value=''});await p.waitForTimeout(50);log('dropdown-follows-app-changes',(await p.textContent('#mF-dd')).includes('Everyone'),await p.textContent('#mF-dd'));
}
// layers menu: members-only layers locked for visitors, open to members and admins
await as(false,'visitor4');await go('map');await p.waitForTimeout(300);
await p.click('#lyrBtn');await p.waitForTimeout(150);log('layers-menu-opens',await p.isVisible('#lyrPanel'),'');
log('layers-has-new-cats',(await p.textContent('#lyrPanel')).includes('Mining heritage')&&(await p.textContent('#lyrPanel')).includes('Public art'),'');
await p.screenshot({path:D+'/43-layers.png'});log('layers-grouped',(await p.textContent('#lyrPanel')).includes('Free for everyone')&&(await p.textContent('#lyrPanel')).includes('Free members')&&(await p.textContent('#lyrPanel')).includes('Paid members'),'');log('layers-camp-locked',await p.isDisabled('#lyrPanel input[data-layer=camp]')&&(await p.textContent('#lyrPanel')).includes('Paid members'),'');
log('free-art-nature-memorial',!(await p.isDisabled('#lyrPanel input[data-layer=memorial]'))&&!(await p.isDisabled('#lyrPanel input[data-layer=art]'))&&!(await p.isDisabled('#lyrPanel input[data-layer=nature]')),'');
{const prev=STORE['content/site'];STORE['content/site']=Object.assign({},prev||{},{locked:['memorial','camp']});Reflect.deleteProperty(STORE['content/site'],'lockedV');await as(false,'visitor4');await go('map');await p.waitForTimeout(300);await p.click('#lyrBtn');await p.waitForTimeout(150);
log('old-saved-list-frees-memorial',!(await p.isDisabled('#lyrPanel input[data-layer=memorial]'))&&(await p.isDisabled('#lyrPanel input[data-layer=camp]')),'');
if(prev)STORE['content/site']=prev;else Reflect.deleteProperty(STORE,'content/site');await as(false,'visitor4');await go('map');await p.waitForTimeout(300);await p.click('#lyrBtn');await p.waitForTimeout(150)}
log('locked-not-on-map',!(await p.$('#mapBox [data-place=charityfarm]'))&&!!(await p.$('#mapBox [data-place=faceofwigan],#mapBox .mk')),'');
await p.uncheck('#lyrPanel input[data-layer=art]');await p.waitForTimeout(100);log('layer-toggle-hides',!(await p.$('#mapBox [data-place=faceofwigan]')),'');
await p.check('#lyrPanel input[data-layer=art]');await p.keyboard.press('Escape');await p.waitForTimeout(100);log('layers-esc-closes',!(await p.isVisible('#lyrPanel')),'');
await p.evaluate(()=>showPlace('charityfarm'));await p.waitForTimeout(200);log('locked-place-sheet',(await p.textContent('#sheet')).includes('Paid members only'),'');await p.keyboard.press('Escape');
await go('explore');await p.waitForTimeout(200);{const o=await p.$$eval('#cats option',a=>a.map(x=>x.value));log('explore-dropdown',o.includes('art')&&!o.includes('camp')&&!o.includes('mining'),o.join(','))}
await p.selectOption('#cats','art');await p.waitForTimeout(150);log('explore-filter',/Face of Wigan|Wigan/i.test(await p.textContent('#poiList')),'');
await go('join');await p.waitForTimeout(200);log('join-page',(await p.textContent('#joinPerks')).includes('camping'),await p.textContent('#joinPerks'));
// admin makes visitor4 a member and locks the art layer
await as(true,'admin1');await go('members');await p.waitForTimeout(300);await p.fill('#mQ','');await p.waitForTimeout(100);const mb=await p.$$eval('[data-memb]',a=>a.map(x=>x.dataset.memb));globalThis.__mb=mb.includes('visitor4')?'visitor4':mb[0];await p.click('[data-memb="'+globalThis.__mb+'"]').catch(()=>{});await p.waitForTimeout(300);log('admin-make-member',STORE['memb/'+globalThis.__mb]?.on===true,mb.join(','));
await go('map');await p.waitForTimeout(200);await p.click('#lyrBtn');await p.click('#lyrPanel details.ladm summary');await p.selectOption('#lyrPanel select[data-acc=art]','paid');await p.waitForTimeout(300);log('admin-lock-layer',(STORE['content/site']?.locked||[]).includes('art')&&!(STORE['content/site']?.memOnly||[]).includes('art'),JSON.stringify(STORE['content/site']?.locked));
await p.selectOption('#lyrPanel select[data-acc=art]','mem');await p.waitForTimeout(300);log('admin-layer-free-members',(STORE['content/site']?.memOnly||[]).includes('art')&&!(STORE['content/site']?.locked||[]).includes('art')&&(await p.textContent('#lyrMsg')).includes('free members'),JSON.stringify(STORE['content/site']?.memOnly));
log('admin-switch-lists-discoveries',!!(await p.$('#lyrPanel select[data-acc=folk]'))&&!(await p.$('#lyrPanel select[data-acc=dob]')),'');
await p.selectOption('#lyrPanel select[data-acc=art]','free');await p.waitForTimeout(300);log('admin-layer-free-again',!(STORE['content/site']?.memOnly||[]).includes('art')&&!(STORE['content/site']?.locked||[]).includes('art'),'');await p.keyboard.press('Escape');
await go('join');await p.fill('#jM','https://buy.stripe.com/test_month');await p.fill('#jMP','£4.99 a month');await p.click('#joinAdmin button');await p.waitForTimeout(300);log('membership-link-saved',STORE['content/site']?.memM==='https://buy.stripe.com/test_month','');
await as(false,globalThis.__mb);await go('map');await p.waitForTimeout(300);await p.click('#lyrBtn');log('member-sees-camping',!(await p.isDisabled('#lyrPanel input[data-layer=camp]')),'');await p.keyboard.press('Escape');
await go('join');log('member-join-state',(await p.textContent('#joinState')).includes('a member'),'');
// services: quote form opens with the topic and a template
await go('services');await p.waitForTimeout(200);await p.screenshot({path:D+'/45-services.png'});log('services-cards',(await p.$$('#svcList .card')).length===7,'');
await p.click('#svcList a[data-topic=drone]');await p.waitForTimeout(300);log('services-quote-form',(await p.inputValue('#cTopic'))==='drone'&&(await p.inputValue('#cText')).includes('Address or postcode'),await p.inputValue('#cTopic'));
// rewards shop: admin adds a reward, visitor swaps points, admin marks sent
await as(true,'admin1');await go('rewards');await p.waitForTimeout(200);await p.click('#rwAdmin summary');await p.fill('#rwN','Side Quest mug');await p.fill('#rwP','100');await p.fill('#rwS','Red, Blue');await p.fill('#rwQ','5');await p.click('#rwForm button');await p.waitForTimeout(400);
{const rk=Object.keys(STORE).find(k=>k.startsWith('rewards/'));log('reward-added',!!rk&&STORE[rk].pts===100,'');globalThis.__rw=rk&&rk.slice(8)}
await as(false,'visitor1');await go('rewards');await p.waitForTimeout(300);
{const before=+(await p.textContent('#rwPts a:first-child b')).replace(/\D/g,'');const id=globalThis.__rw;await p.click('#rwList details summary');await p.selectOption('#rwo-'+id,'Blue');await p.fill('#rwn-'+id,'Sam Tester');await p.fill('#rwe-'+id,'sam@example.org');await p.fill('#rwa-'+id,'Collect from you');
 await p.click('[data-rwgo="'+id+'"]');await p.click('[data-rwgo="'+id+'"]');await p.waitForTimeout(400);
 const after=+(await p.textContent('#rwPts a:first-child b')).replace(/\D/g,'');log('reward-swap-saved',(STORE['redeem/visitor1']?.list||[]).some(r=>r.opt==='Blue'&&r.pts===100),'');log('reward-points-spent',before-after===100,before+' -> '+after);
 log('reward-rank-unchanged',(await p.textContent('#pts')).includes(String(before).replace(/\B(?=(\d{3})+(?!\d))/g,','))||(await p.textContent('#pts')).includes(String(before)),await p.textContent('#pts'));}
await as(true,'admin1');await go('rewards');await p.waitForTimeout(300);log('admin-sees-swap',(await p.textContent('#rwReqs')).includes('Collect from you'),'');
await p.click('[data-rset][data-v=sent]');await p.waitForTimeout(300);log('swap-marked-sent',Object.keys(STORE).some(k=>k.startsWith('rstat/')&&STORE[k].s==='sent'),'');
await as(false,'visitor1');await go('rewards');await p.waitForTimeout(300);log('swap-status-shown',(await p.textContent('#rwMine')).includes('Sent'),'');
await p.screenshot({path:D+'/42-rewards.png'});
// access tiers: guest sees businesses and What's on, joins free, free sees basic places, members get the rest
await as(true,'admin1');await go('whatson');await p.waitForTimeout(200);
{const d=new Date(Date.now()+3*864e5),iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 await p.fill('#evT','Mesnes Park picnic');await p.fill('#evD',iso);await p.fill('#evH','12 to 3pm');await p.fill('#evW','Mesnes Park');await p.click('#evForm .row button');await p.waitForTimeout(400);
 log('event-added',Object.keys(STORE).some(k=>k.startsWith('events/')&&STORE[k].title==='Mesnes Park picnic'&&STORE[k].area==='wigan'),'')}
await as(false,'guest1');await go('whatson');await p.waitForTimeout(300);
{const d=new Date(Date.now()+3*864e5),iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 if(!(await p.$('.cd[data-cday="'+iso+'"]'))){await p.click('[data-calm="1"]');await p.waitForTimeout(200)} // three days ahead can be next month
 log('calendar-shows-count',(await p.textContent('.cd[data-cday="'+iso+'"]')).includes('1')&&!(await p.textContent('#evList')).includes('Mesnes Park picnic'),'');
 await p.click('.calG [data-cday="'+iso+'"]');await p.waitForTimeout(200);
 log('guest-sees-whatson',(await p.textContent('#evList')).includes('Mesnes Park picnic')&&(await p.textContent('#calDayH')).includes(String(d.getDate()))&&!(await p.isVisible('#evForm')),'')}
await p.screenshot({path:D+'/46-whatson.png'});
await go('business');await p.waitForTimeout(200);log('guest-sees-business',await p.isVisible('#v-business'),'');
log('guest-tabs-locked',await p.$eval('#v-more .menu a[href="#heritage"]',a=>a.classList.contains('lk'))&&!(await p.$eval('#pubTabs a[href="#archives"]',a=>a.classList.contains('lk')))&&!(await p.$eval('#pubTabs a[href="#business"]',a=>a.classList.contains('lk'))),'');
await go('castles');await p.waitForTimeout(200);log('guest-castles-locked',!(await p.$('#castleBox iframe'))&&(await p.textContent('#castleBox')).includes('For paying members'),'');
await go('map');await p.waitForTimeout(300);log('guest-map-no-places',!(await p.$('#mapBox [data-place=faceofwigan]')),'');
await p.click('#postBtn').catch(()=>{});await p.waitForTimeout(300);log('guest-share-gated',(await p.evaluate(()=>location.hash))==='#gate'&&!!(await p.$('#regForm')),await p.evaluate(()=>location.hash));
STORE['promo/FLYER1']={where:'Flyers at Wigan Library',offer:'d14',spots:50,note:'Enjoy!',on:true,t:Date.now()};
await p.reload();await p.waitForTimeout(400);
await go('heritage');await p.waitForTimeout(300);log('guest-gate-join',(await p.textContent('#gateBox')).includes('Join free')&&!!(await p.$('#regForm')),'');
await p.screenshot({path:D+'/47-join-free.png'});
await p.fill('#rgN','Alex');await p.click('#rgGo');await p.waitForTimeout(150);log('join-needs-surname',/surname/.test(await p.textContent('#rgMsg')),await p.textContent('#rgMsg'));
await p.fill('#rgS','Smith');await p.fill('#rgE','alex@example.org');await p.fill('#rgD','2015-03-01');await p.check('#rgAge16');log('signup-agrees-to-terms',(await p.textContent('label:has(#rgOk)')).includes('terms of use'),'');await p.check('#rgOk');await p.click('#rgGo');await p.waitForTimeout(200);
log('join-under-16-refused',/16 or over/.test(await p.textContent('#rgMsg'))&&!STORE['mem/guest1'],await p.textContent('#rgMsg'));
await p.fill('#rgD','1990-06-15');await p.uncheck('#rgAge16');await p.click('#rgGo');await p.waitForTimeout(200);
log('join-needs-16-tick',/confirm/i.test(await p.textContent('#rgMsg')),await p.textContent('#rgMsg'));
// promo code from a flyer: checked for shape before joining, recorded after
await p.check('#rgAge16');await p.click('#rgGo');await p.waitForTimeout(200);log('join-needs-area',/Choose your area/.test(await p.textContent('#rgMsg')),await p.textContent('#rgMsg'));
await p.selectOption('#rgH','nw');
await p.fill('#rgP','bad code!');await p.click('#rgGo');await p.waitForTimeout(200);log('promo-bad-shape',/promo code/i.test(await p.textContent('#rgMsg'))&&!STORE['mem/guest1'],await p.textContent('#rgMsg'));
await p.fill('#rgP',' flyer1 ');await p.click('#rgGo');await p.waitForTimeout(500);
log('promo-used-at-signup',STORE['promouse/guest1']?.code==='FLYER1'&&STORE['promouse/guest1']?.where==='Flyers at Wigan Library',JSON.stringify(STORE['promouse/guest1']||{}));
{const w=new Date(Date.now()+14*864e5).toISOString().slice(0,10);log('promo-14-day-pass',STORE['memb/guest1']?.on===true&&STORE['memb/guest1']?.until===w,JSON.stringify(STORE['memb/guest1']||{}))}
{const pf=STORE['prof/guest1']||{};log('join-saves-home-area',pf.home==='nw'&&Date.now()-pf.homeT<6e4&&pf.kind==='person',JSON.stringify({home:pf.home,kind:pf.kind}))}
// back to a plain free member for the tests below
delete STORE['memb/guest1'];await p.reload();await p.waitForTimeout(400);
log('join-saved',STORE['prof/guest1']?.name==='Alex Smith'&&STORE['prof/guest1']?.last==='Smith'&&STORE['prof/guest1']?.dob==='1990-06-15'&&STORE['mem/guest1']?.age==='16'&&STORE['mem/guest1']?.first==='Alex'&&!('email' in (STORE['mem/guest1']||{}))&&!('dob' in (STORE['mem/guest1']||{})),JSON.stringify(STORE['mem/guest1']));
log('free-heritage-members-only',(await p.textContent('#gateBox')).includes('for members'),await p.evaluate(()=>location.hash));
// a free member: their home area is open for 7 days, other areas and the discovery collections are for paying members
await p.evaluate(()=>{viewMenu(true)});await p.waitForTimeout(150);
log('free-home-area-open',await p.evaluate(()=>{const r=[...document.querySelectorAll('#viewMenu .vopt')],o=r.filter(b=>!b.classList.contains('lk')).map(b=>b.dataset.view).sort().join(',');viewMenu(false);return o}).then(o=>o==='local,nw'),'');
log('free-collections-locked',await p.evaluate(()=>{setCol('fh');return localStorage.getItem('mm-col')!=='fh'&&location.hash==='#join'}));
STORE['prof/guest1']=Object.assign({},STORE['prof/guest1'],{homeT:Date.now()-8*864e5});await p.reload();await p.waitForTimeout(400);
await p.evaluate(()=>{viewMenu(true)});await p.waitForTimeout(150);
log('free-home-area-ends-after-7-days',await p.evaluate(()=>{const r=[...document.querySelectorAll('#viewMenu .vopt')].filter(b=>!b.classList.contains('lk')).map(b=>b.dataset.view).join(',');const t=document.getElementById('viewMenu').textContent;viewMenu(false);return r==='local'&&/have ended/.test(t)}));
await p.evaluate(()=>setView('local'));
await go('heritage');await p.waitForTimeout(300);
await go('map');await p.waitForTimeout(300);log('free-sees-basic-places',!!(await p.$('#mapBox [data-place=faceofwigan]')),'');
await go('explore');await p.waitForTimeout(200);log('free-explore-open',await p.isVisible('#v-explore'),'');
await go('compete');await p.waitForTimeout(200);log('free-compete-locked',await p.isVisible('#v-gate'),'');
// main admin opens competitions to free members
await as(true,'admin1');await go('join');await p.check('#jAreas input[value=compete]');await p.click('#joinAdmin button');await p.waitForTimeout(300);log('admin-free-areas',(STORE['content/site']?.freeAreas||[]).includes('compete'),'');
await as(false,'guest1');await go('compete');await p.waitForTimeout(300);log('free-compete-opened',await p.isVisible('#v-compete'),'');
// roles: main admin makes a moderator; moderators can't be suspended; only the main admin sees details
await as(true,'admin1');await go('members');await p.waitForTimeout(400);
{const t=await p.textContent('#memList');log('owner-sees-full-details',t.includes('Alex Smith')&&t.includes('alex@example.org')&&t.includes('Born 15/06/1990'),t.slice(0,200))}
await p.click('[data-role=guest1][data-on="1"]');await p.waitForTimeout(400);log('make-moderator',STORE['staff/guest1']?.role==='mod','');
log('moderator-protected',!(await p.$('[data-susp=guest1]'))&&!(await p.$('[data-freeze=guest1]')),'');
await p.click('[data-freeze=free9]').catch(()=>{});
STORE['mem/free9']={age:'16',t:Date.now()};await p.reload();await p.waitForTimeout(500);await p.click('#mOpenAll');
await p.click('[data-freeze=free9]');await p.click('[data-freeze=free9]');await p.waitForTimeout(300);log('freeze-7-days',STORE['susp/free9']?.until>Date.now()+6*864e5,'');
// safety check: an alert shows red on the member's box; the main admin sees networks and devices and can block them for good
{const now=Date.now();STORE['secq/free9']={open:true,t:now,list:[{t:now,where:'news post',level:'block',why:'A shortened link that hides where it goes (bit.ly)',sample:'Free stuff https://bit.ly/x'}]};
 STORE['seen/free9']={t:now,list:[{ip:'203.0.113.7',ipH:'iphashA',devH:'devhashB',ua:'Test browser',first:now,last:now}]};
 await p.reload();await p.waitForTimeout(500);await p.click('#mOpenAll');
 const box=await p.textContent('[data-mbox=free9] summary');log('safety-red-status',box.includes('Safety alert')&&await p.evaluate(()=>document.querySelector('[data-mbox=free9]').classList.contains('red')),box.slice(0,120));
 log('safety-panel',(await p.textContent('[data-mbox=free9]')).includes('shortened link')&&(await p.textContent('[data-mbox=free9]')).includes('203.0.113.7'),'');
 log('safety-dashboard-filter',await p.evaluate(()=>[...document.querySelectorAll('#mF option')].some(o=>o.value==='safety')),'');
 await p.click('[data-secok=free9]');for(let i=0;i<20&&STORE['secq/free9'].open;i++)await p.waitForTimeout(100);log('safety-mark-reviewed',STORE['secq/free9'].open===false,'');
 await p.click('[data-fold="net-free9"] summary');log('devices-box-closed-then-opens',await p.isVisible('[data-ban=free9]'),'');p.once('dialog',d=>d.accept());await p.click('[data-ban=free9]');for(let i=0;i<20&&!STORE['ban/ddevhashB'];i++)await p.waitForTimeout(100);
 log('safety-block-for-good',!!STORE['ban/iiphashA']&&!!STORE['ban/ddevhashB']&&STORE['susp/free9']?.on===true,'');
 await p.waitForTimeout(300);await p.screenshot({path:D+'/58-safety.png'});
 await p.click('[data-unban=free9]');for(let i=0;i<20&&STORE['ban/ddevhashB'];i++)await p.waitForTimeout(100);log('safety-lift-block',!STORE['ban/iiphashA']&&!STORE['ban/ddevhashB'],'');}
// promo codes: admin makes one, sees sign-ups per code and on each member; a flyer link fills in the code
await as(true,'admin1');await go('members');await p.waitForTimeout(300);
await p.click('#promoCard summary');await p.fill('#pCode','lib02');await p.fill('#pWhere','Posters at the market');await p.selectOption('#pOffer','half12');await p.fill('#pSpots','30');await p.fill('#pNote','Use HALF50 at checkout');await p.click('#promoForm button[type=submit]');for(let i=0;i<20&&!STORE['promo/LIB02'];i++)await p.waitForTimeout(100);
log('promo-admin-adds',STORE['promo/LIB02']?.where==='Posters at the market'&&STORE['promo/LIB02']?.on===true&&STORE['promo/LIB02']?.offer==='half12'&&STORE['promo/LIB02']?.spots===30,JSON.stringify(STORE['promo/LIB02']||{}));
await p.waitForTimeout(300);{const t=await p.textContent('#promoList');log('promo-admin-sees-signups',t.includes('FLYER1')&&/FLYER1[\s\S]*1 sign-up/.test(t)&&t.includes('?code=LIB02')&&t.includes('49 of 50 places left')&&t.includes('14 day free pass')&&t.includes('50% off the 12-month plan'),t.slice(0,220))}
log('promo-member-pill',(await p.textContent('[data-mbox=guest1]')).includes('🎟️ FLYER1'),'');
await p.click('[data-ptog=LIB02]');for(let i=0;i<20&&STORE['promo/LIB02'].on!==false;i++)await p.waitForTimeout(100);log('promo-turn-off',STORE['promo/LIB02'].on===false,'');
await p.screenshot({path:D+'/59-promo.png'});
await as(false,'guest7');await p.goto(F+'?code=lib02#heritage');await p.waitForTimeout(600);log('promo-link-fills-code',(await p.inputValue('#rgP').catch(()=>''))==='LIB02',await p.inputValue('#rgP').catch(()=>'none'));
await p.goto(F+'#map');await p.waitForTimeout(300);
// place details: every photo shows, duplicates marked; the main admin deletes, copies and removes duplicates
{const px=c=>'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==#'+c;
 STORE['posts/phA']={kind:'spotted',place:'haigh',title:'Hall in the sun',by:'Ann',img:px('AAA'),more:[px('BBB')],hash:'h1',story:'',t:Date.now()-5000};
 STORE['posts/phB']={kind:'spotted',place:'haigh',title:'Same again',by:'Bob',img:px('CCC'),more:[px('BBB')],hash:'h1',story:'',t:Date.now()-1000};
 await as(true,'admin1');await go('map');await p.reload();await p.waitForTimeout(600);await p.evaluate(()=>showPlace('haigh'));await p.waitForTimeout(300);
 log('allpics-shows-every-photo',(await p.$$('#sheet .allpics figure')).length===4&&(await p.textContent('#sheet')).includes('All photos (4)'),String((await p.$$('#sheet .allpics figure')).length));
 log('allpics-duplicates-marked',(await p.$$('#sheet .apic.dup')).length===2,'');
 await p.screenshot({path:D+'/60-allpics.png'});
 // copy Ann's second photo to Wigan Pier
 await p.click('#sheet [data-phcopy="phA|1"]');await p.selectOption('#sheet .apcopy select','pier');await p.click('#sheet [data-phcopygo]');
 for(let i=0;i<20&&!Object.keys(STORE).some(k=>STORE[k]?.copiedFrom==='phA');i++)await p.waitForTimeout(100);
 {const k=Object.keys(STORE).find(k=>STORE[k]?.copiedFrom==='phA');log('allpics-copy-to-place',!!k&&STORE[k].place==='pier'&&STORE[k].img===px('BBB'),k||'none')}
 p.once('dialog',d=>d.accept());await p.click('#sheet [data-phdedupe=haigh]');for(let i=0;i<20&&STORE['posts/phB'];i++)await p.waitForTimeout(100);
 log('allpics-remove-duplicates',!STORE['posts/phB']&&STORE['posts/phA']?.more?.length===1,JSON.stringify(Object.keys(STORE['posts/phB']||{})));
 await p.reload();await p.waitForTimeout(600);await p.evaluate(()=>showPlace('haigh'));await p.waitForTimeout(300);
 p.once('dialog',d=>d.accept());await p.click('#sheet [data-phdel="phA|1"]');for(let i=0;i<20&&STORE['posts/phA']?.more?.length;i++)await p.waitForTimeout(100);
 log('allpics-delete-one',STORE['posts/phA']?.img===px('AAA')&&STORE['posts/phA'].more.length===0,'');
 await as(false,'visitor1');await p.reload();await p.waitForTimeout(600);await p.evaluate(()=>showPlace('haigh'));await p.waitForTimeout(300);
 log('allpics-visitor-no-controls',(await p.$$('#sheet .allpics figure')).length===1&&!(await p.$('#sheet [data-phdel]')),'');
 await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(300);log('allpics-copy-shows-on-other-place',(await p.$$('#sheet .allpics img[src*="BBB"]')).length===1,'');
 for(const k of Object.keys(STORE))if(STORE[k]?.copiedFrom==='phA')Reflect.deleteProperty(STORE,k);Reflect.deleteProperty(STORE,'posts/phA');await p.keyboard.press('Escape')}
log('owner-staff-doc',STORE['staff/admin1']?.role==='owner','');
await as(true,'mod1');await go('members');await p.waitForTimeout(400);{const t=await p.textContent('#memList');
 log('mod-first-names-only',t.includes('Alex')&&!t.includes('Smith')&&!t.includes('@')&&!t.includes('Born'),t.slice(0,200));
 log('mod-no-role-buttons',!(await p.$('[data-role]'))&&!(await p.isVisible('#memCsv')),'');
 log('mod-cant-suspend-staff',!(await p.$('[data-susp=admin1]'))&&!(await p.$('[data-susp=guest1]')),'');}
// trust requests: a moderator asks, the main admin confirms or declines
await go('members');await p.waitForTimeout(300);
log('mod-cannot-grant-trust',!(await p.$('[data-trust]')),'');
await p.fill('#trw-free9','Always sends great canal photos');await p.click('[data-treq=free9]');await p.waitForTimeout(300);
log('trust-request-saved',STORE['trustreq/free9']?.why==='Always sends great canal photos'&&!STORE['trust/free9'],JSON.stringify(STORE['trustreq/free9']));
log('trust-request-waiting',(await p.textContent('#memList')).includes('Waiting for the main admin'),'');
log('trust-request-noted',(STORE['notes/free9']?.list||[]).some(x=>x.text.includes('Asked the main admin')),'');
{const base=Object.values(STORE).find(v=>v&&Array.isArray(v.subs)&&v.subs.length)?.subs[0];STORE['inbox/visitor6']={subs:[Object.assign({},base,{k:'pat1',title:'Canal at dusk',name:'Pat Fullname',email:'pat@example.org',age:'16',newPlace:null,t:Date.now()})]};}
await p.reload();await go('review');await p.waitForTimeout(500);
{const q=await p.textContent('#queue');log('mod-review-first-name-only',q.includes('Pat')&&!q.includes('Fullname')&&!q.includes('pat@example.org'),'')}
log('mod-cannot-approve',!(await p.$('[data-approve=pat1]'))&&!(await p.$('[data-reject=pat1]'))&&(await p.textContent('#queue')).includes('Only the main admin'),'');
await p.selectOption('#why-pat1','Poor quality');await p.click('[data-rec=pat1][data-v=no]');await p.waitForTimeout(300);
log('mod-recommendation-saved',STORE['recs/pat1']?.v==='no'&&STORE['recs/pat1']?.why==='Poor quality'&&!STORE['reviews/pat1'],JSON.stringify(STORE['recs/pat1']));
log('mod-recommendation-shown',(await p.textContent('#queue')).includes('recommends declining'),'');
await as(true,'admin1');await go('admin');await p.waitForTimeout(300);log('dash-trust-requests',/1\s*Trust requests/.test(await p.textContent('#stats')),'');
await p.click('#stats a[data-mf=treq]');await p.waitForTimeout(300);
{const t=await p.textContent('#memList');log('owner-sees-request',t.includes('Trust requested')&&t.includes('great canal photos'),'')}
await p.click('[data-trust=free9][data-on="1"]');await p.waitForTimeout(300);
log('owner-approves-request',STORE['trust/free9']?.on===true&&!STORE['trustreq/free9']&&(STORE['notes/free9']?.list||[]).some(x=>x.text.includes('approved by the main admin')),'');
await p.selectOption('#mF','');await p.waitForTimeout(200);
STORE['trustreq/visitor2']={by:'mod1',why:'',t:Date.now()};await p.reload();await go('members');await p.waitForTimeout(400);
await p.click('[data-tno=visitor2]');await p.waitForTimeout(300);
log('owner-declines-request',!STORE['trustreq/visitor2']&&!STORE['trust/visitor2']&&(STORE['notes/visitor2']?.list||[]).some(x=>x.text.includes('declined')),'');
await go('review');await p.waitForTimeout(300);
await p.selectOption('#rFilter','pending').catch(()=>{});await p.waitForTimeout(300);
{const q=await p.textContent('#queue');log('owner-review-full-name',q.includes('Pat Fullname'),'');log('owner-sees-recommendation',q.includes('recommends declining')&&q.includes('Poor quality'),'')}
await p.check('#ok-pat1');await p.click('[data-approve=pat1]');await p.waitForTimeout(400);
log('owner-decision-clears-recommendation',STORE['reviews/pat1']?.status==='approved'&&!STORE['recs/pat1'],'');
await go('aplaces');await p.waitForTimeout(400);
await p.fill('#hlN','Private sites');await p.click('#hlForm button');await p.waitForTimeout(400);
{const k=Object.keys(STORE).find(k=>k.startsWith('hlay/'));log('hidden-layer-created',!!k&&STORE[k].name==='Private sites','');globalThis.__hl=k&&k.slice(5)}
await p.fill('#hpN','Old air-raid shelter');await p.setInputFiles('#hpF',__dirname+'/photo2.jpg');await p.waitForTimeout(700);await p.fill('#hpLat','53.5440');await p.fill('#hpLng','-2.6300');await p.click('#hpForm button.btn:not(.ghost)');await p.waitForTimeout(400);
{const k=Object.keys(STORE).find(k=>k.startsWith('hpois/'));log('hidden-place-created',!!k&&STORE[k].layer===globalThis.__hl&&STORE[k].name==='Old air-raid shelter'&&/^data:image\//.test(STORE[k].img||''),'')}
await go('map');await p.click('#lyrBtn').catch(()=>{});await p.waitForTimeout(200);log('staff-sees-hidden-layer',(await p.textContent('#lyrPanel')).includes('Private sites'),'');
await as(false,'visitor2');await go('map');await p.waitForTimeout(300);
log('member-sees-ask-access',!!(await p.$('[data-hreq]')),'');
await p.evaluate(()=>{document.getElementById('hrqW').value='I lead the local history walks'});await p.evaluate(()=>document.querySelector('[data-hreq]').click());await p.waitForTimeout(300);
log('hidden-request-saved',STORE['haccreq/visitor2']?.why==='I lead the local history walks'&&!STORE['hacc/visitor2'],'');
await as(true,'mod1');await go('members');await p.waitForTimeout(400);log('mod-cannot-grant-hidden',!(await p.$('[data-hacc]')),'');
await as(true,'admin1');await go('admin');await p.waitForTimeout(300);log('dash-hidden-requests',/1\s*Hidden layer requests/.test(await p.textContent('#stats')),'');
await go('members');await p.selectOption('#mF','hreq');await p.waitForTimeout(300);
await p.click('[data-hacc=visitor2][data-on="1"]');await p.waitForTimeout(300);
log('owner-grants-hidden',STORE['hacc/visitor2']?.on===true&&!STORE['haccreq/visitor2']&&(STORE['notes/visitor2']?.list||[]).some(x=>x.text.includes('hidden layers')),'');
await p.selectOption('#mF','');
await as(false,'visitor2');await go('map');await p.waitForTimeout(300);log('member-access-note',(await p.textContent('#lyrPanel')).includes('You have access'),'');
await as(true,'mod1');
log('mod-staff-doc',STORE['staff/mod1']?.role==='mod','');
STORE['susp/mod1']={on:true,t:Date.now()};await p.reload();await p.waitForTimeout(400);await go('me');log('mod-suspension-ignored',!(await p.textContent('#suspBox')).includes('suspended'),'');
await p.screenshot({path:D+'/48-members-mod.png'});
// analytics: visitors' visits, place views and post views are counted; the admin dashboard totals them
await as(false,'visitor5');await go('map');await p.waitForTimeout(300);await p.evaluate(()=>{showPlace('haigh');showPlace('haigh');showPlace('pier')});
{const pk=Object.keys(STORE).find(k=>k.startsWith('posts/')&&['memory','spotted'].includes(STORE[k].kind))||'',pid=pk.slice(6);globalThis.__anaPost=pk?STORE[pk].title:'?';if(pid)await p.evaluate(id=>showPost(id),pid);await p.waitForTimeout(1600);
 const st=STORE['stats/visitor5'];log('stats-visit-saved',!!st&&st.v.length>=1,JSON.stringify(st&&st.v));
 log('stats-place-view-once-per-visit',st&&st.pv.haigh===1&&st.pv.pier===1,JSON.stringify(st&&st.pv));
 log('stats-post-view',!!pid&&st&&st.po[pid]===1,JSON.stringify(st&&st.po));}
await p.keyboard.press('Escape');
STORE['stats/old1']={v:[Date.now()-40*864e5,Date.now()-2*36e5],pv:{haigh:4},po:{},sh:{},col:{haigh:1},t:1};
await as(true,'admin1');await go('admin');await p.waitForTimeout(500);
{const t=await p.textContent('#anaStats');log('analytics-tiles',/Visits today/.test(t)&&/Visits this quarter/.test(t),t.slice(0,160));
 log('analytics-top-place',(await p.textContent('#anaPlaces tr:first-child')).includes('Haigh'),await p.textContent('#anaPlaces tr:first-child'));
 log('analytics-top-posts',(await p.textContent('#anaPosts')).includes(globalThis.__anaPost),(await p.textContent('#anaPosts')).slice(0,120));
 for(const v of ['h','d','w','m','q']){await p.selectOption('#anaBy',v);await p.waitForTimeout(50)}
 log('analytics-quarter-bars',(await p.$$('#anaBars .b')).length===4,'');
 await p.selectOption('#anaBy','d');log('analytics-day-bars',(await p.$$('#anaBars .b')).length===30,'');
 await p.$eval('#anaNote',e=>e.scrollIntoView());await p.waitForTimeout(100);await p.screenshot({path:D+'/40-analytics.png'});await p.$eval('#anaPlaces',e=>e.scrollIntoView());await p.screenshot({path:D+'/41-analytics.png'});}
// members: status, last online, away filter, nudge
STORE['stats/visitor1']={v:[Date.now()-20*864e5],pv:{},po:{},sh:{},col:{},t:Date.now()-20*864e5};
await as(true,'admin1');await go('members');await p.waitForTimeout(400);
{const t=await p.textContent('#memList');log('members-last-online',t.includes('Last online: 20 days ago'),t.slice(0,200));
 log('members-away-pill',t.includes('Not online for 7+ days'),'');
 await p.selectOption('#mF','away');await p.waitForTimeout(150);const ta=await p.textContent('#memList');
 log('members-away-filter',ta.includes('20 days ago')&&!ta.includes('Last online: today'),ta.slice(0,200));
 const nb=await p.$('[data-nudge=visitor1]');if(nb)await nb.click();log('members-nudge-fills',!!nb&&(await p.inputValue('#mt-visitor1')).startsWith('We miss you'),'');
 await p.selectOption('#mF','');
 // online lights: green if on today, red if 7+ days away; away members can be sent a sign-in reminder email
 STORE['stats/visitor3']={v:[Date.now()-60e3],pv:{},po:{},sh:{},col:{},t:Date.now()-60e3};STORE['remind/visitor1']={t:Date.now()-864e5,n:1,via:'auto'};await p.reload();await p.waitForTimeout(500);
 log('members-green-light-today',!!(await p.$('[data-mbox=visitor3] summary .olight.g'))&&(await p.textContent('[data-mbox=visitor3]')).includes('Online today'),'');
 log('members-red-light-away',!!(await p.$('[data-mbox=visitor1] summary .olight.r')),'');
 log('members-online-summary',/\d+ online today · \d+ not online for 7\+ days/.test(await p.textContent('#memOnline')),await p.textContent('#memOnline'));
 log('members-reminder-shown',(await p.textContent('[data-mbox=visitor1]')).includes('Sign-in reminders: last sent')&&(await p.textContent('[data-mbox=visitor1]')).includes('(automatic)'),'');
 await p.evaluate(()=>document.querySelectorAll('[data-mbox=visitor1]').forEach(d=>d.open=true));
 const rb=await p.$('[data-remind=visitor1]');if(rb)await rb.click();await p.waitForTimeout(200);
 log('members-reminder-button',!!rb&&/live website/.test(await p.textContent('#mm-visitor1')),rb?await p.textContent('#mm-visitor1'):'no button');
 await p.selectOption('#mF','today');await p.waitForTimeout(150);{const tt=await p.textContent('#memList');log('members-online-today-filter',tt.includes('Online today')&&!tt.includes('20 days ago'),'')}
 await p.selectOption('#mF','');await p.$eval('[data-mbox=visitor1]',e=>e.scrollIntoView());await p.screenshot({path:D+'/62-online-lights.png'});
 Reflect.deleteProperty(STORE,'remind/visitor1');}
// recommend a friend: every member has a code; 3 new friends earn 30 days free, each friend gets 7 days
{const day=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
 await as(false,'free9');await go('me');for(let i=0;i<20&&!STORE['refme/free9'];i++)await p.waitForTimeout(100);await p.waitForTimeout(200);
 const code=STORE['refme/free9']?.code||'';
 log('refer-code-made',/^FR[A-Z2-9]{6}$/.test(code)&&STORE['refc/'+code]?.uid==='free9'&&(await p.textContent('#refCode')).trim()===code,code);
 log('refer-card-offer',(await p.textContent('#refCard')).includes('3 new friends = 30 days FREE membership for you')&&(await p.textContent('#refCard')).includes('7 days free'),'');
 await p.$eval('#refCard',e=>e.scrollIntoView());await p.screenshot({path:D+'/63-refer.png'});
 const useCode=async c=>{await go('me');await p.waitForTimeout(300);await p.fill('#pmCode',c);await p.click('#pmGo');await p.waitForTimeout(500);return await p.textContent('#pmMsg')};
 const own=await useCode(code);log('refer-own-code-refused',/own code/.test(own)&&!STORE['refuse/free9'],own);
 for(const f of ['frnd1','frnd2','frnd3']){await as(false,'free'+f);await useCode(code.toLowerCase())}
 log('refer-friend-7-days',STORE['memb/freefrnd1']?.until===day(7)&&STORE['refuse/freefrnd1']?.by==='free9',JSON.stringify(STORE['memb/freefrnd1']||{}));
 log('refer-3-friends-30-days',STORE['refme/free9']?.friends.length===3&&STORE['refme/free9']?.rewards===1&&STORE['memb/free9']?.until===day(30),JSON.stringify(STORE['memb/free9']||{}));
 await as(false,'free9');await go('me');await p.waitForTimeout(300);log('refer-progress-shown',/3 friends have joined/.test(await p.textContent('#refStat'))&&/1 free month/.test(await p.textContent('#refStat')),await p.textContent('#refStat'));
 await as(true,'admin1');await go('members');await p.waitForTimeout(400);log('refer-staff-pills',(await p.textContent('[data-mbox=free9]')).includes('Brought 3 friends')&&(await p.textContent('[data-mbox=freefrnd1]')).includes('Recommended by'),'');
 for(const k of Object.keys(STORE))if(/^(memb|refme|refuse|refc|mem|prof)\/(free9|freefrnd\d|FR)/.test(k))Reflect.deleteProperty(STORE,k)}
// adventure passes: admin adds a pass; a buyer's stops become collectable; finishing adds the bonus and a badge
await as(true,'admin1');await go('passes');await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelectorAll('#passAdmin details').forEach(d=>d.open=true));
{const f='[data-pform=""] ';await p.fill(f+'[name=pid]','canal');await p.fill(f+'[name=name]','Canal and Mills Quest');await p.fill(f+'[name=badge]','🚤');await p.fill(f+'[name=price]','£3');await p.fill(f+'[name=pence]','300');
 await p.fill(f+'[name=link]','https://buy.stripe.com/test_abc');await p.fill(f+'[name=stops]','nowhere, trencherfield');await p.click(f+'button');await p.waitForTimeout(300);
 log('pass-unknown-stop-refused',!STORE['passes/canal']&&(await p.textContent(f+'.msg')).includes('nowhere'),await p.textContent(f+'.msg'));
 await p.fill(f+'[name=stops]','trencherfield, bridgewh');await p.fill(f+'[name=stopPts]','30');await p.fill(f+'[name=bonus]','250');await p.click(f+'button');await p.waitForTimeout(400);
 log('pass-saved',STORE['passes/canal']?.pence===300&&STORE['passes/canal'].stops.length===2,JSON.stringify(STORE['passes/canal']));}
await as(false,'visitor1');await go('passes');await p.waitForTimeout(300);
{const h=await p.getAttribute('#passList a.btn','href');log('pass-buy-link-carries-member',!!h&&h.includes('client_reference_id=visitor1.p.canal'),h);
 await p.context().setGeolocation({latitude:53.5430,longitude:-2.6440});await go('map');await p.waitForTimeout(400);await p.evaluate(()=>showPlace('trencherfield'));await p.waitForTimeout(200);
 log('pass-stop-locked-before-buying',!(await p.$('[data-collect=trencherfield]')),'');await p.keyboard.press('Escape');}
STORE['pown/visitor1']={list:[{id:'canal',t:Date.now()}]};await as(false,'visitor1');await go('passes');await p.waitForTimeout(300);
{log('pass-owned-progress',(await p.textContent('#passList')).includes('0 of 2 collected'),'');
 const base=await p.evaluate(()=>score());
 for(const [id,la,lo] of [['trencherfield',53.5430,-2.6440],['bridgewh',53.5432,-2.6386]]){await p.context().setGeolocation({latitude:la,longitude:lo});await go('map');await p.waitForTimeout(500);await p.evaluate(id=>showPlace(id),id);await p.waitForTimeout(200);const b=await p.$('[data-collect='+id+']');if(b)await b.click();await p.waitForTimeout(150);await p.keyboard.press('Escape')}
 const after=await p.evaluate(()=>score());log('pass-stops-and-bonus-scored',after-base===30+30+250,base+' -> '+after);
 await go('passes');await p.waitForTimeout(300);log('pass-finished-badge',(await p.textContent('#passList')).includes('Finished'),'');
 await go('me');await p.waitForTimeout(300);log('pass-badge-on-profile',(await p.textContent('#v-me')).includes('Canal and Mills Quest'),'');
 await go('passes');await p.screenshot({path:D+'/50-passes.png'});}
// My places (Steve, 30 Dec 2026): any signed-in member saves places, a photo taken at a place marks it visited, and both lists show on the profile
await as(false,'visitor4');await go('map');await p.waitForTimeout(300);await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(250);
{const t=await p.textContent('#sheet [data-xpw="pier"]').catch(()=>'');log('save-button-for-every-member',t.includes('Save this place')&&!(await p.$('#sheet [data-xpd]')),t);
 await p.click('#sheet [data-xpw="pier"]');await p.waitForTimeout(300);const t2=await p.textContent('#sheet [data-xpw="pier"]');
 log('save-place-stored',(STORE['xp/visitor4']?.want||[]).includes('pier')&&t2.includes('Saved to my places'),JSON.stringify(STORE['xp/visitor4']?.want)+' '+t2);await p.keyboard.press('Escape');}
await p.context().setGeolocation({latitude:53.5423,longitude:-2.6386});/* Bridge Warehouse, as in map.html */await go('map');await p.waitForTimeout(900);
await p.evaluate(()=>openForm('bridgewh'));await p.waitForTimeout(250);await p.selectOption('#fKind','spotted');await p.selectOption('#fPlace','bridgewh').catch(()=>{});
await p.setInputFiles('#fPhoto',__dirname+'/photo2.jpg');await p.waitForTimeout(700);await p.fill('#fTitle','Bridgewater today');await p.fill('#fStory','Easy to see from the towpath.');await p.fill('#fName','Vic');await p.fill('#fEmail','vic@example.org');await p.check('#c1');await p.check('#c2');await p.click('#fGo');await p.waitForTimeout(700);
log('photo-form-about-and-trespass',(await p.textContent('#fStoryT'))==='About this place (optional)'&&(await p.isVisible('#fTrespass'))&&(await p.textContent('#fTrespass')).includes('don\'t condone trespassing'),await p.textContent('#fStoryT'));
{const m=await msg();log('photo-at-place-marks-visited',!!STORE['xp/visitor4']?.been?.bridgewh&&/as visited/.test(m),m.slice(0,120));await p.click('#dX');await p.waitForTimeout(200);}
await go('me');await p.waitForTimeout(400);
{const pierName='Wigan Pier',bwName='Bridge Warehouse';let t=await p.textContent('#myPlaces');
 const vis=await p.isVisible('#myPlaces');log('my-places-saved-list',vis&&t.includes('Saved (1)')&&t.includes(pierName)&&/Visited \(\d+\)/.test(t),'visible '+vis+' '+t.replace(/^.*?trespassing[^.]*\./,'').slice(0,220));
 await p.click('#myPlaces [data-mpt="been"]');await p.waitForTimeout(200);t=await p.textContent('#myPlaces');
 log('my-places-visited-list',t.includes(bwName)&&t.includes('your photo'),t.slice(0,160));
 await p.click('#myPlaces [data-mpgo="bridgewh"]');await p.waitForTimeout(500);const pk=(await p.isVisible('#peek'))?await p.textContent('#peek'):'',sh=(await p.isVisible('#sheet'))?await p.textContent('#sheet'):'';log('my-places-opens-place',sh.includes(bwName)&&(await p.evaluate(()=>location.hash))==='#map',(pk+sh).slice(0,80));await p.keyboard.press('Escape');}
// signed-out visitors are asked to join instead
await as(false,'guest9');await go('map');await p.waitForTimeout(300);await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(250);
{const b=await p.$('#sheet [data-xpw="pier"]');if(b)await b.click();await p.waitForTimeout(300);const h=await p.evaluate(()=>location.hash);log('save-asks-guest-to-join',(!b||h==='#gate')&&!STORE['xp/guest9'],(b?'button shown, ':'no button, ')+h);await p.keyboard.press('Escape').catch(()=>{});}
await as(false,'visitor1');
await p.context().setGeolocation({latitude:53.5417,longitude:-2.6375});
// pie shops: their own map layer, and paid listings show as "Stop nearby" on place pages
STORE['biz/bpie1']={name:'Test Pies',type:'pies',desc:'Meat and potato, fresh every morning.',paidUntil:'2099-01-01',hidden:false,lat:53.5428,lng:-2.6420,t:1};
await as(false,'visitor1');await go('map');await p.waitForTimeout(300);
{log('pie-layer-count',await p.evaluate(()=>lyrCount('pies'))===1,'');
 await p.evaluate(()=>showPlace('pier'));await p.waitForTimeout(200);const t=await p.textContent('#sheet');log('stop-nearby-on-place',t.includes('Stop nearby')&&t.includes('Test Pies'),'');
 await p.screenshot({path:D+'/51-stop-nearby.png'});await p.keyboard.press('Escape');}
// local / region switch
{await go('map');await p.evaluate(()=>closePeek());await p.waitForTimeout(200);const lbl=await p.textContent('#viewBtn');log('view-starts-local',lbl.includes('Local')&&(await p.getAttribute('#viewBtn','aria-pressed'))==='false',lbl);
 await p.evaluate(()=>document.getElementById('viewBtn').click());await p.waitForTimeout(250);
 {const opts=await p.$$eval('#viewMenu [data-view]',b=>b.map(x=>x.dataset.view));log('area-menu-lists-regions',['local','nw','n','w','cy','s','ln','gb'].every(k=>opts.includes(k))&&await p.isVisible('#viewMenu'),opts.join(','));
  const cnt=await p.$$eval('#viewMenu [data-view] .ct',c=>c.map(x=>+x.textContent));log('area-menu-has-places',cnt.length===8&&cnt.every(n=>n>=9),cnt.join(','));}
 await p.evaluate(()=>document.querySelector('#viewMenu [data-view="nw"]').click());await p.waitForTimeout(250);log('view-region-on',(await p.getAttribute('#viewBtn','aria-pressed'))==='true'&&(await p.textContent('#viewBtn')).includes('North West')&&!(await p.isVisible('#viewMenu')),'');
 const far=await p.evaluate(()=>document.getElementById('pins').classList.contains('far'));log('region-compact-pins',far,'');
 const chester=await p.evaluate(()=>!!document.querySelector('[data-place="r-chesterwalls"]'));log('region-shows-chester',chester,'');
 for(let i=0;i<6;i++)await p.evaluate(()=>document.getElementById('zout').click());const sc1=await p.evaluate(()=>document.getElementById('mapSvg').getAttribute('viewBox').split(' ')[2]/document.getElementById('mapBox').clientWidth);log('region-zooms-beyond-local',1/sc1<.03,String(1/sc1));
 await p.evaluate(()=>{closePeek();document.getElementById('sheet').classList.add('hide');document.getElementById('all').click()});await p.waitForTimeout(1500);await p.screenshot({path:D+'/52-region.png'});
 for(const [k,id] of [['s','r-s-nationalmuseumofscotla'],['ln','r-ln-britishmuseum'],['cy','r-cy-nationalmuseumcardiff'],['n','r-n-nationalrailwaymuseum'],['w','r-w-birminghammuseumandart']]){await p.evaluate(k=>{document.getElementById('viewBtn').click();document.querySelector('#viewMenu [data-view="'+k+'"]').click()},k);await p.waitForTimeout(250);
  const r=await p.evaluate(id=>{const m=document.querySelector('[data-place="'+id+'"]'),b=document.getElementById('mapBox').getBoundingClientRect();if(!m)return 'missing';const q=m.getBoundingClientRect();return q.left>=b.left&&q.right<=b.right&&q.top>=b.top&&q.bottom<=b.bottom?'ok':'off-screen'},id);log('area-'+k+'-shows-places',r==='ok',r)}
 {await p.evaluate(()=>{document.getElementById('viewBtn').click();document.querySelector('#viewMenu [data-view="ln"]').click()});await p.waitForTimeout(250);const lb=await p.evaluate(()=>{const ls=[...document.querySelectorAll('[data-place^="r-ln-"] .lb')].filter(e=>getComputedStyle(e).display!=='none'),bs=ls.map(e=>e.getBoundingClientRect());const clash=bs.some((a,i)=>bs.some((b,j)=>j>i&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top));return {n:ls.length,clash}});log('area-names-shown',lb.n>=8&&!lb.clash,JSON.stringify(lb));
  log('area-choice-saved',await p.evaluate(()=>localStorage.getItem('mm-view'))==='ln','');}
 await p.evaluate(()=>{document.getElementById('viewBtn').click();document.querySelector('#viewMenu [data-view="local"]').click()});await p.waitForTimeout(250);for(let i=0;i<12;i++)await p.evaluate(()=>document.getElementById('zout').click());const sc2=await p.evaluate(()=>document.getElementById('mapSvg').getAttribute('viewBox').split(' ')[2]/document.getElementById('mapBox').clientWidth);
 log('local-keeps-zoom-limit',(await p.getAttribute('#viewBtn','aria-pressed'))==='false'&&1/sc2>=.0299,String(1/sc2));
 const kept=await p.evaluate(()=>localStorage.getItem('mm-view'));log('view-choice-saved',kept==='local','');
 await p.evaluate(()=>showPlace('r-anderton'));await p.waitForTimeout(200);const st=await p.textContent('#sheet');log('region-place-sheet',st.includes('Anderton Boat Lift'),'');await p.keyboard.press('Escape');}
// a photo added to a place shows in the Heritage list, and every list offers "Add a photo"
{STORE['posts/pchurch']={kind:'spotted',place:'church',img:'https://example.org/church.jpg',title:'Parish church today',uid:'visitor1',name:'visitor1',t:Date.now()};
 await as(false,'visitor1');await go('heritage');await p.waitForTimeout(300);
 {const regs=await p.$$eval('#hRegion [data-hreg]',b=>b.map(x=>x.dataset.hreg));log('heritage-region-picker',['local','nw','n','w','cy','s','ln'].every(k=>regs.includes(k)),regs.join(','));
  log('heritage-list-starts-closed',await p.getAttribute('#hSee','aria-expanded')==='false'&&!(await p.isVisible('#hProt')),await p.textContent('#hSee'));
  await p.click('#hRegion [data-hreg="local"]');await p.click('#hSee');await p.waitForTimeout(200);}
 log('heritage-shows-place-photo',!!(await p.$('#hProt img[src="https://example.org/church.jpg"]')),'');
 await (await p.$('#hProt [data-share="church"]')).scrollIntoViewIfNeeded();await p.screenshot({path:D+'/54-heritage-photo.png'});log('heritage-add-photo-btn',!!(await p.$('#hProt [data-share="church"]')),'');
 {log('heritage-photo-count',(await p.textContent('#hProt [data-hplace="church"]')).includes('📷'),'');
  await p.click('#hRegion [data-hreg="s"]');await p.waitForTimeout(200);const t=await p.textContent('#hProt');log('heritage-region-only',t.includes('National Museum of Scotland')&&!t.includes('British Museum')&&!t.includes('Trencherfield'),'');
  log('heritage-region-saved',await p.evaluate(()=>localStorage.getItem('mm-hreg'))==='s','');
  await p.screenshot({path:D+'/55-heritage-scotland.png'});
  await p.click('#hProt [data-goto="r-s-nationalmuseumofscotla"]');await p.waitForTimeout(400);
  log('heritage-show-on-map-area',(await p.textContent('#viewBtn')).includes('Scotland')&&!!(await p.$('[data-place="r-s-nationalmuseumofscotla"]')),await p.textContent('#viewBtn'));
  await p.evaluate(()=>setView('local'));}
 {await go('heritage');await p.waitForTimeout(300);await p.click('#hCol [data-hcol="ff"]');await p.click('#hRegion [data-hreg="e"]');if(await p.getAttribute('#hSee','aria-expanded')!=='true')await p.click('#hSee');await p.waitForTimeout(200);
  const t=await p.textContent('#hProt');log('heritage-collection-filter',t.includes('Orford Ness')&&t.includes('Kelvedon Hatch')&&!t.includes('Dunwich'),'');
  await p.screenshot({path:D+'/56-heritage-frontlines.png'});
  await p.click('#hCol [data-hcol=""]');await p.click('#hRegion [data-hreg="local"]');
  await go('map');await p.evaluate(()=>{closePeek();setView('gb')});await p.click('#lyrBtn');await p.waitForTimeout(200);
  log('layers-has-collections',(await p.$$('#lyrPanel [data-col]')).length===6,'');
  await p.click('#lyrPanel [data-col="ab"]');await p.waitForTimeout(250);await p.screenshot({path:D+'/57-collection-ancient.png'});
  const r=await p.evaluate(()=>({ab:!!document.querySelector('[data-place="r-n-hardknottromanfort"]'),other:!!document.querySelector('[data-place="r-ln-britishmuseum"]'),chip:!document.getElementById('colChip').classList.contains('hide')}));
  log('collection-filters-map',r.ab&&!r.other&&r.chip,JSON.stringify(r));
  await p.keyboard.press('Escape');await p.click('#colChip');await p.waitForTimeout(200);
  log('collection-chip-clears',await p.evaluate(()=>!!document.querySelector('[data-place="r-ln-britishmuseum"]')&&document.getElementById('colChip').classList.contains('hide')),'');
  await p.evaluate(()=>showPlace('r-n-hardknottromanfort'));await p.waitForTimeout(200);const sh=await p.textContent('#sheet');
  log('place-shows-record',sh.includes('Scheduled monument')&&sh.includes('Ancient Britain')&&sh.includes('Roman (2nd century)'),'');
  await p.screenshot({path:D+'/58-place-record.png'});await p.keyboard.press('Escape');await p.evaluate(()=>setView('local'));}
 {await p.evaluate(()=>{setView('e');showPlace('r-e-maunsellseaforts')});await p.waitForTimeout(250);const sh=await p.textContent('#sheet');
  log('unconfirmed-place-warns',sh.includes('Location not confirmed')&&sh.includes('accepts no responsibility'),'');await p.screenshot({path:D+'/59-unconfirmed.png'});await p.keyboard.press('Escape');
  log('unconfirmed-pin-marked',await p.evaluate(()=>{const m=document.querySelector('[data-place="r-e-maunsellseaforts"]');return !!m&&m.classList.contains('unv')}),'');
  await p.evaluate(()=>{showPlace('r-n-hardknottromanfort')});await p.waitForTimeout(200);const s2=await p.textContent('#sheet');
  log('confirmed-place-no-warning',!s2.includes('Location not confirmed')&&s2.includes('before you travel'),'');await p.keyboard.press('Escape');
  await go('privacy');await p.waitForTimeout(250);{const t=await p.textContent('#tPrivacy');log('privacy-has-travel-section',t.includes('Map locations and visiting places')&&t.includes('at your own risk')&&t.indexOf('Map locations')<t.indexOf('How long we keep it'),'')}await go('map');
  await p.evaluate(()=>setView('local'));}
 const sp=await p.$$('#stories [data-share]');log('stories-add-photo-btn',sp.length>0,String(sp.length));
 await go('explore');await p.waitForTimeout(300);log('explore-add-photo-btn',(await p.$$('#poiList [data-share]')).length>10,'');
 await p.screenshot({path:D+'/53-explore-addphoto.png'});log('explore-shows-place-photo',!!(await p.$('#poiList img[src="https://example.org/church.jpg"]')),'');
 await p.evaluate(()=>document.querySelector('#poiList [data-share="church"]').click());await p.waitForTimeout(300);
 log('add-photo-presets-place',await p.evaluate(()=>document.getElementById('fPlace').value)==='church','');
 await go('map');await p.evaluate(()=>peek('church'));await p.waitForTimeout(200);log('peek-add-photo-btn',!!(await p.$('#peek [data-share="church"]')),'');
 await p.evaluate(()=>showPlace('church'));await p.waitForTimeout(200);log('sheet-add-photo-btn',!!(await p.$('#sheet [data-share="church"]')),'');
 await p.evaluate(()=>document.getElementById('sheet').classList.add('hide'));STORE['posts/pchurch'].kind='gone';}
// admin gives a free month of membership; it ends on its own
{await as(false,'freefm');await go('map');
 await as(true,'admin1');await go('members');await p.waitForTimeout(300);await p.fill('#mQ','freefm');await p.waitForTimeout(200);
 await p.click('[data-freemonth="freefm"]:not([data-span])');for(let i=0;i<20&&!STORE['memb/freefm'];i++)await p.waitForTimeout(100);await p.waitForTimeout(300);
 const d=new Date(),y=d.getFullYear(),mo=d.getMonth()+1,last=new Date(Date.UTC(y,mo+1,0)).getUTCDate(),want=new Date(Date.UTC(y,mo,Math.min(d.getDate(),last))).toISOString().slice(0,10);
 const mb=STORE['memb/freefm']||{};log('free-month-saved',mb.on===true&&mb.free===true&&mb.until===want,JSON.stringify(mb)+' want '+want);
 const row=await p.textContent('#memList');log('free-month-pill',row.includes('Free membership until'),'');
 log('free-month-message-ready',(await p.inputValue('#mt-freefm')).includes('a FREE MONTH'),'');
 log('free-month-can-extend',(await p.textContent('[data-freemonth="freefm"]:not([data-span])')).includes('Add another'),'');
 await p.click('[data-freemonth="freefm"][data-span="14d"]');for(let i=0;i<20&&STORE['memb/freefm'].until===want;i++)await p.waitForTimeout(100);
 {const [y,m,dd]=want.split('-').map(Number),w14=new Date(Date.UTC(y,m-1,dd+14)).toISOString().slice(0,10);log('gift-14-days-adds-on',STORE['memb/freefm'].until===w14,STORE['memb/freefm'].until+' want '+w14);log('gift-14-days-message',(await p.inputValue('#mt-freefm')).includes('14 DAYS'),'')}
 await p.screenshot({path:D+'/55-free-month.png'});
 await as(false,'freefm');await go('join');log('free-month-member-sees',(await p.textContent('#joinState')).includes('free membership'),'');
 STORE['memb/freefm']={on:true,free:true,until:'2020-01-31',t:1};await p.reload();await p.waitForTimeout(500);{const js=await p.textContent('#joinState');log('free-month-expires',!js.includes('free membership')&&!js.includes('a member.'),js)}}
// news feed: 16+ only; first posts wait for approval; bulk approve; trust after 2; photos, hashtags, comments, reactions, keep longer, 7-day expiry
{STORE['mem/kid16']={age:'u16',t:Date.now()};await as(false,'kid16');await go('news');await p.waitForTimeout(300);
 log('news-under16-blocked',(await p.textContent('#newsGate')).includes('16+')&&await p.evaluate(()=>document.getElementById('newsMain').classList.contains('hide')),'');
 await as(false,'newsy');await go('news');await p.waitForTimeout(300);
 log('news-adult-sees-box',await p.evaluate(()=>!document.getElementById('newsMain').classList.contains('hide')),'');
 await p.click('label:has(input[value="day"])');await p.fill('#nwText','Lovely day at the #WiganPier with the dog');
 const ph=__dirname+'/photo.jpg';await p.setInputFiles('#nwPics',[ph,ph,ph,ph,ph]);await p.waitForTimeout(200);
 log('news-max-4-photos',(await p.$$('#nwPrev figure')).length===4&&(await p.textContent('#nwMsg')).includes('Up to 4'),'');
 await p.click('#nwPost');for(let i=0;i<30&&!(STORE['newsq/newsy']?.subs||[]).length;i++)await p.waitForTimeout(100);await p.waitForTimeout(300);
 log('news-first-post-pending',(STORE['newsq/newsy']?.subs||[]).length===1&&!Object.keys(STORE).some(k=>k.startsWith('news/')&&STORE[k].uid==='newsy'),'');
 log('news-pending-message',(await p.textContent('#nwMsg')).includes('waiting for approval'),'');
 log('news-author-sees-pending',(await p.textContent('#newsQ')).includes('Waiting for approval'),'');
 await p.fill('#nwText','Second post #hello');await p.click('#nwPost');for(let i=0;i<30&&(STORE['newsq/newsy']?.subs||[]).length<2;i++)await p.waitForTimeout(100);
 await as(true,'admin1');await go('news');await p.waitForTimeout(400);
 log('news-admin-queue',(await p.textContent('#newsQ')).includes('Waiting for approval (2)'),'');
 await p.check('#nselAll');await p.waitForTimeout(100);log('news-select-all',(await p.textContent('#nokSel')).includes('(2)'),'');
 await p.screenshot({path:D+'/56-news-approve.png'});
 await p.click('#nokSel');for(let i=0;i<40&&!STORE['trust/newsy'];i++)await p.waitForTimeout(100);await p.waitForTimeout(400);
 const mine=()=>Object.keys(STORE).filter(k=>k.startsWith('news/')&&STORE[k]&&STORE[k].uid==='newsy');
 log('news-bulk-approved',mine().length===2&&(STORE['newsq/newsy'].subs||[]).length===0,String(mine().length));
 log('news-trusted-after-2',STORE['trust/newsy']?.on===true,'');
 const first=mine().find(k=>(STORE[k].imgs||[]).length);await p.reload();await p.waitForTimeout(600);log('news-4-photos-shown',(await p.$$('#nw-'+first.slice(5)+' .nwi img')).length===4,'');
 await p.selectOption('[data-nkeep="'+first.slice(5)+'"]','1m');for(let i=0;i<20&&!STORE[first].until;i++)await p.waitForTimeout(100);
 log('news-keep-longer',STORE[first].until>Date.now()+36*864e5,'');
 await as(false,'newsy');await go('news');await p.waitForTimeout(300);await p.fill('#nwText','Now I go live #wiganpier');await p.click('#nwPost');
 for(let i=0;i<30&&mine().length<3;i++)await p.waitForTimeout(100);await p.waitForTimeout(300);log('news-trusted-goes-live',mine().length===3,'');
 const fid=first.slice(5);await p.fill('#nc-'+fid,'Thanks everyone!');await p.press('#nc-'+fid,'Enter');for(let i=0;i<30&&!Object.keys(STORE).some(k=>k.startsWith('ncom/'));i++)await p.waitForTimeout(100);await p.waitForTimeout(300);
 log('news-comment',(await p.textContent('#nw-'+fid)).includes('Thanks everyone!'),'');
 await p.click('#nw-'+fid+' [data-rx=up]');await p.waitForTimeout(300);log('news-react',!!(STORE['reacts/newsy']&&JSON.stringify(STORE['reacts/newsy']).includes('n_'+fid)),JSON.stringify(STORE['reacts/newsy']||{}).slice(0,120));
 STORE['news/nold1']={uid:'someone',by:'Old',kind:'update',text:'An old post',tags:[],imgs:[],t:Date.now()-8*864e5};await go('news');await p.waitForTimeout(300);
 log('news-7-day-expiry',!(await p.textContent('#newsList')).includes('An old post'),'');
 await p.click('#newsList .tagb[data-ntag="wiganpier"]');await p.waitForTimeout(200);log('news-hashtag-filter',(await p.$$('#newsList .nw')).length===2&&(await p.textContent('#nwTags')).includes('#wiganpier'),'');
 await p.screenshot({path:D+'/57-news-feed.png',fullPage:false});
 await as(false,'visitor1');await go('news');await p.waitForTimeout(300);await p.click('#nw-'+fid+' [data-nreport]');await p.waitForTimeout(400);
 log('news-report',JSON.stringify(STORE['flags/visitor1']||{}).includes('news/'+fid),'');}
// the bell turns yellow with a number when there's something new in the feed; the feed has 3 reactions and replies
{await as(false,'visitor2');await go('news');await p.waitForTimeout(300);
 log('news-three-reactions',await p.evaluate(()=>document.querySelectorAll('#newsList .nw')[0].querySelectorAll('[data-rx]').length)===3&&!!(await p.$('#newsList [data-rx=love]'))&&!(await p.$('#newsList [data-rx=smile]')),'');
 log('news-reply-wording',(await p.textContent('#newsList form[data-ncom] button')).trim()==='Reply','');
 await go('map');await p.waitForTimeout(50);STORE['news/nbell1']={uid:'someone2',by:'Sue',kind:'update',text:'Fresh news for the bell',tags:[],imgs:[],t:Date.now()};await p.reload();await p.waitForTimeout(600);
 log('whats-new-tab-before-whatson',await p.evaluate(()=>{const t=[...document.querySelectorAll('#pubTabs a')].map(a=>a.getAttribute('href'));return t.join(' ')==='#map #archives #business #more'&&document.querySelector('#v-more .menu a[href="#news"]').textContent.includes("What's New")&&document.querySelector('#v-news .vt .no16').textContent==='16+'}),'');
 log('news-dot-green-in-more',(await p.textContent('#newsDot')).trim()==='1'&&await p.evaluate(()=>!document.getElementById('newsDot').classList.contains('hide')&&getComputedStyle(document.getElementById('newsDot')).backgroundColor==='rgb(46, 125, 50)'),'');
 log('bell-green-with-number',await p.evaluate(()=>getComputedStyle(document.getElementById('bellBtn')).backgroundColor)==='rgb(46, 125, 50)'&&await p.evaluate(()=>document.getElementById('bellBtn').classList.contains('hot'))&&(await p.textContent('#bellDot')).trim()==='1'&&await p.isVisible('#bellBtn'),await p.textContent('#bellDot'));
 await p.screenshot({path:D+'/61-bell.png'});
 await p.click('#bellBtn');await p.waitForTimeout(400);
 log('bell-opens-feed-and-clears',(await p.evaluate(()=>location.hash))==='#news'&&!(await p.evaluate(()=>document.getElementById('bellBtn').classList.contains('hot'))),'');
 Reflect.deleteProperty(STORE,'news/nbell1')}
// history and folklore: the place sheet and the heritage cards tell each place's story
{await as(true,'admin1');await go('map');await p.evaluate(()=>showPlace('mabscross'));await p.waitForFunction(()=>/History/.test((document.getElementById('loreBox')||{}).textContent||''),null,{timeout:4000}).catch(()=>{});
 const t=await p.textContent('#loreBox').catch(()=>'');log('lore-sheet-history',/scheduled monument/.test(t)&&/History/.test(t),t.slice(0,80));
 log('lore-sheet-folklore',/Folklore/.test(t)&&/barefoot/.test(t)&&/not proven history/.test(t),'');
 log('lore-sheet-wiki',!!(await p.$('#loreBox a[href="https://en.wikipedia.org/wiki/Mab\'s_Cross"]'))||!!(await p.$('#loreBox a[href^="https://en.wikipedia.org/wiki/Mab"]')),'');
 await p.screenshot({path:D+'/lore-sheet.png'});
 await go('heritage');await p.waitForTimeout(300);if(await p.getAttribute('#hSee','aria-expanded')!=='true')await p.click('#hSee');await p.waitForTimeout(400);const n=await p.$$eval('#v-heritage .lore-t',a=>a.length).catch(()=>0);log('lore-heritage-cards',n>20,String(n));
 const btn=await p.$('#v-heritage .lore-t.folk');if(btn){await btn.click();await p.waitForTimeout(300);log('lore-card-opens-story',/Folklore/.test(await p.textContent('#loreBox').catch(()=>'')),'')}else log('lore-card-opens-story',false,'no folklore button')}
// discoveries: pins only when zoomed in, and only on screen; the card credits OpenStreetMap and labels the AI picture
{await as(false,'visitor1');await go('map');
 await p.evaluate(()=>{window.DISC_TEST={pics:{},one:{osmw1:{ok:true,about:'A Bronze Age round barrow on the hill.',src:'https://www.openstreetmap.org/way/1'}},rows:[['osmw1','Test Barrow',53.545,-2.632,'ancient','barrow'],['osmn2','Test Pillbox',53.55,-2.64,'front','pillbox'],['osmn3','Far Away Fort',50.1,-5.5,'front','fort'],['bad','Bad Cat',53.5,-2.6,'nope','x']]};return loadDisc(true)});await p.waitForTimeout(300);
 await p.evaluate(()=>flyTo(53.546,-2.634,.1));for(let i=0;i<8;i++){await p.click('#zout');await p.waitForTimeout(120)}await p.waitForTimeout(800);log('disc-hidden-zoomed-out',(await p.$$eval('.mk.dsc',a=>a.length))===0,'');
 await p.evaluate(()=>flyTo(53.546,-2.634,1.2));await p.waitForTimeout(1500);const ids=await p.$$eval('.mk.dsc',a=>a.map(x=>x.dataset.place));log('disc-pins-on-screen-only',ids.includes('d-osmw1')&&!ids.includes('d-osmn3')&&!ids.includes('d-bad'),JSON.stringify(ids));
 await p.evaluate(()=>showPlace('d-osmw1'));await p.waitForTimeout(400);const t=await p.textContent('#sheet');log('disc-card',t.includes('Test Barrow')&&t.includes('OpenStreetMap contributors')&&t.includes('A Bronze Age round barrow on the hill.')&&!!(await p.$('#sheet a[href="https://www.openstreetmap.org/way/1"]')),'');
 await p.evaluate(()=>drawChips());log('disc-layers',(await p.textContent('#lyrPanel')).includes('Discoveries'),'');
 await p.keyboard.press('Escape');await as(true,'admin1');await go('review');log('disc-review-box',!!(await p.$('#discCard')),'');}
// WW1 & WW2 defences (Defence of Britain Archive, Steve 30 Dec 2026): credited to the CBA and ADS, linked to eDoB, and free: it can't be locked
{await go('map');await p.evaluate(()=>{window.DISC_TEST={pics:{},one:{dob176:{ok:true,about:'There was once an anti-tank cube here.',src:'https://archaeologydataservice.ac.uk/archives/view/dob/ai_full_r.cfm?refno=176'},sbchis:{ok:true,about:'Miles of old chalk mine tunnels.',src:'https://www.subbrit.org.uk/sites/chislehurst-caves/'}},rows:[['dob176','Anti-tank cube, Matlock',53.546,-2.633,'dob','anti-tank'],['sbchis','Chislehurst Caves',51.41,0.07,'under','cave']]};return loadDisc(true)});await p.waitForTimeout(300);
 await p.evaluate(()=>showPlace('d-dob176'));await p.waitForTimeout(500);const t=await p.textContent('#sheet');
 log('dob-card-credits',t.includes('Council for British Archaeology')&&t.includes('There was once an anti-tank cube here.')&&!!(await p.$('#sheet a[href="https://edobmap.com/map/S0000176"]'))&&!!(await p.$('#sheet a[href="https://doi.org/10.5284/1000327"]')),t.slice(0,160));
 await p.evaluate(()=>showPlace('d-sbchis'));await p.waitForTimeout(500);log('subbrit-card-credits',(await p.textContent('#sheet')).includes('Subterranea Britannica')&&!!(await p.$('#sheet a[href="https://www.subbrit.org.uk/sites/chislehurst-caves/"]')),'');
 await p.keyboard.press('Escape');await p.click('#lyrBtn');await p.waitForTimeout(200);await p.evaluate(()=>{const d=document.querySelector('#lyrPanel details.ladm');if(d)d.open=true});
 log('dob-layer-never-locked',(await p.textContent('#lyrPanel')).includes('WW1 & WW2 defences')&&!(await p.$('#lyrPanel [data-lock="dob"]')),'');await p.keyboard.press('Escape');}
// new map engine (Steve, 30 Dec 2026): Leaflet street map behind an admin-only switch in Layers; the drawn map stays
{const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN89+7dfwAJKgPUlNVmJwAAAABJRU5ErkJggg==','base64');
 await ctx.route('https://tile.openstreetmap.org/**',r=>r.fulfill({contentType:'image/png',body:PNG})); // no outside network in tests
 const vis=sel=>p.evaluate(s=>[...document.querySelectorAll(s)].map(e=>{const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,t=document.elementFromPoint(x,y);return {x,y,ok:!!t&&(t===e||e.contains(t))}}).filter(o=>o.ok),sel);
 await as(false,'visitor1');await go('map');await p.click('#lyrBtn');await p.waitForTimeout(200);log('newmap-switch-for-everyone',!!(await p.$('#lyrPanel [data-newmap]')),'');await p.keyboard.press('Escape');
 await as(true,'admin1');await go('map');await p.waitForTimeout(400);await p.click('#lyrBtn');await p.waitForTimeout(200);await p.click('#lyrPanel [data-newmap]');await p.keyboard.press('Escape');
 await p.waitForSelector('#lfMap .leaflet-marker-icon',{timeout:10000}).catch(()=>{});
 const st=await p.evaluate(()=>({old:getComputedStyle(document.getElementById('mapSvg')).display,pins:document.querySelectorAll('#lfMap [data-place]').length,tile:!!document.querySelector('#lfMap img.leaflet-tile[src^="https://tile.openstreetmap.org/"]'),kept:localStorage.getItem('mm-newmap')}));
 log('newmap-on',st.old==='none'&&st.pins>0&&st.tile&&st.kept==='1',JSON.stringify(st));
 await p.click('#zout');await p.waitForTimeout(400);await p.click('#zout');await p.waitForTimeout(700);
 const ps=await vis('#lfMap .lfi [data-place]');if(ps[0]){await p.mouse.click(ps[0].x,ps[0].y);await p.waitForTimeout(600)}
 log('newmap-pin-opens-card',!!ps[0]&&await p.isVisible('#peek')&&!!(await p.$('#lfMap .mk.sel')),String(ps.length));
 await p.click('#zout');await p.waitForTimeout(400);await p.click('#zout');await p.waitForTimeout(400);await p.click('#zout');await p.waitForTimeout(800);
 const cs=await vis('#lfMap .lfc'),z0=(await p.evaluate(()=>lfView())).z;if(cs[0]){await p.mouse.click(cs[0].x,cs[0].y);await p.waitForTimeout(900)}
 log('newmap-group-zooms-in',cs.length>0&&(await p.evaluate(()=>lfView())).z>z0,String(cs.length));
 await p.evaluate(()=>flyTo(53.5455,-2.6327,1));await p.waitForTimeout(500);const c=await p.evaluate(()=>{const v=lfView();return [v.lat,v.lng]});
 log('newmap-follows-app-moves',Math.abs(c[0]-53.5455)<.01&&Math.abs(c[1]+2.6327)<.01,JSON.stringify(c));
 {const o=await p.evaluate(()=>{lfSet(false);return [...new Set([...document.querySelectorAll('#pins [data-place]')].map(e=>e.dataset.place))]});await p.evaluate(()=>{lfSet(true)});await p.waitForTimeout(1200);
  await p.evaluate(()=>setView('gb'));await p.waitForTimeout(1200);const n=new Set(await p.evaluate(()=>lfIds())),miss=o.filter(x=>!n.has(x));
  const far=await p.evaluate(()=>({far:document.getElementById('lfMap').classList.contains('far'),q:[...document.querySelectorAll('#lfMap .mk.qst')].every(e=>getComputedStyle(e.querySelector('.lb')).display==='none'),names:document.querySelectorAll('#lfMap .mk.lbon').length}));
  log('newmap-all-places-zoomed-out',miss.length===0&&o.length>0&&far.far&&far.q&&far.names>0,JSON.stringify([o.length,miss.slice(0,5),far]));await p.evaluate(()=>setView('local'));await p.waitForTimeout(600)}
 {await p.evaluate(()=>{window.DISC_TEST={pics:{},one:{},rows:[['osmw1','Test Barrow',53.545,-2.632,'ancient','barrow'],['osmn3','Far Away Fort',50.1,-5.5,'front','fort']]};return loadDisc(true)});await p.waitForTimeout(300);
  await p.evaluate(()=>setView('gb'));await p.waitForTimeout(1200);const ids=await p.evaluate(()=>lfIds());await p.evaluate(()=>drawViewMenu());const gb=await p.textContent('#viewMenu [data-view="gb"] .ct');
  log('newmap-discoveries-every-zoom',ids.includes('d-osmw1')&&ids.includes('d-osmn3')&&+gb.replace(/,/g,'')>=ids.length,JSON.stringify([ids.length,gb]));await p.evaluate(()=>setView('local'));await p.waitForTimeout(500)}
 await p.reload();await p.waitForTimeout(1200);log('newmap-kept-on-reload',!!(await p.$('#lfMap')),'');
 await p.click('#lyrBtn');await p.waitForTimeout(200);await p.click('#lyrPanel [data-newmap]');await p.keyboard.press('Escape');await p.waitForTimeout(400);
 log('newmap-off-restores-drawn-map',!(await p.$('#lfMap'))&&(await p.$$eval('#pins .mk',a=>a.length))>0&&(await p.evaluate(()=>localStorage.getItem('mm-newmap')))==='0','');}
// EGM review fixes (31 Dec 2026): approved places keep their photo credit, and AI pictures are labelled everywhere
{await as(false,'visitor1');STORE['pois/egmcred']={name:'Credit Test Hall',lat:53.5430,lng:-2.6390,cat:'heritage',img:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',caps:['Photo: Jane Smith, CC BY-SA 4.0, Wikimedia Commons'],by:'AI helper: Robin',hidden:false,t:Date.now()};
 STORE['pois/egmai']={name:'AI Test Hall',lat:53.5433,lng:-2.6393,cat:'heritage',img:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',imgAi:true,hidden:false,t:Date.now()};
 await p.reload();await go('map');await p.waitForTimeout(400);
 await p.evaluate(()=>showPlace('c-egmcred'));await p.waitForTimeout(300);const sh=await p.textContent('#sheet');
 log('approved-place-shows-photo-credit',/📷 Photo: Jane Smith, CC BY-SA 4\.0, Wikimedia Commons/.test(sh)&&/Added by AI helper: Robin/.test(sh),sh.slice(0,160));
 await p.keyboard.press('Escape');await p.waitForTimeout(200);
 await p.evaluate(()=>peek('c-egmai'));await p.waitForTimeout(300);
 const pk=await p.evaluate(()=>{const t=document.querySelector('#peek .im .aitag');return t?t.textContent:''});
 log('ai-picture-labelled-in-pin-preview',pk==='AI picture',pk);
 await p.evaluate(()=>{closePeek&&closePeek();showPlace('c-egmai')});await p.waitForTimeout(300);
 log('ai-picture-labelled-on-card',!!(await p.$('#sheet .hero .aitag'))&&/This is an AI generated picture/.test(await p.textContent('#sheet')),'');
 await p.keyboard.press('Escape');delete STORE['pois/egmcred'];delete STORE['pois/egmai']}
// desktop
await p.setViewportSize({width:1280,height:800});await as(true,'admin1');for(const v of ['map','explore','heritage','admin','review','members','business','abiz']){await go(v);await p.screenshot({path:D+'/d-'+v+'.png'})}
log('no-js-errors',errs.length===0,JSON.stringify(errs.slice(0,8)));
fs.writeFileSync(D+'/results.json',JSON.stringify(R,null,1));await b.close()})();
