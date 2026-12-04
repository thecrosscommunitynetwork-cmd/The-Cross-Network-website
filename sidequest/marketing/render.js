// Renders each .art in templates.html to graphics/<id>.png at its own size.
// Run: node sidequest/marketing/render.js
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({deviceScaleFactor:1,viewport:{width:1800,height:1200}});
await p.goto('file://'+path.join(__dirname,'templates.html'));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
const fam=await p.evaluate(()=>document.fonts.check('800 40px PJS'));console.log('font loaded',fam);
for(const el of await p.$$('.art')){const id=await el.getAttribute('id');await el.screenshot({path:path.join(__dirname,'graphics',id+'.png')});console.log('saved',id)}
await b.close()})();
