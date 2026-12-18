const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
for(const [slug,appId] of [['formguard','410120194423'],['formranger','18856558524'],['formflow','1082615279531']]){
 test(slug+' starts with an authenticated Marketplace destination and a copy-first guide',()=>{
   const doc=read(slug+'/index.html');
   const hero=doc.split('class="hero-copy">')[1].split('<article')[0];
   const actions=hero.split('class="hero-actions">')[1].split('</div>')[0];
   const buttons=[...actions.matchAll(/href="([^"]+)"/g)].map(x=>x[1]);
   assert.equal(buttons.length,2);
   const listing=new URL(buttons[0].replaceAll('&amp;','&'));
   assert.equal(listing.origin,'https://workspace.google.com');
   assert.ok(listing.pathname.endsWith('/'+appId));
   assert.ok(listing.searchParams.get('utm_content'));
   assert.match(buttons[1],/test-google-forms/);
   assert.ok(hero.indexOf('workspace.google.com')<hero.indexOf('creem.io'));
   assert.ok(hero.includes('data-setup="/'+slug+'/"'));
   assert.match(hero,/on a computer/);
 });
}
test('handoff copies only a fixed public route and retains the plans fragment',()=>{
 const s=read('assets/install-start.js');
 assert.doesNotMatch(s,/fetch\(|sendBeacon|localStorage|location\.(href|search)|readText\(/);
 assert.match(s,/clipboard\.writeText\(link\)/);
 assert.match(s,/choice-plans/);
 assert.match(read('formranger/index.html'),/id="choice-plans"/);
 assert.match(read('install.html'),/924 installs/);
});
