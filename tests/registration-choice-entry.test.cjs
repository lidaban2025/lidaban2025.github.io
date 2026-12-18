const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = path => fs.readFileSync(require('node:path').join(__dirname,'..',path),'utf8');
test('Limits guide provides direct paths to session setup, preview and waitlist',()=>{
  const guide=read('formguard/google-forms-limits-guides.html');
  for (const dest of ['workshop-signup-google-forms.html#repeat-workshop','google-forms-rsvp-deadline-capacity-limit.html#next-workshop','google-forms-waitlist-after-capacity.html#seat-demo']){
    assert.ok(guide.includes('href="'+dest+'"'));
    const [file,id]=dest.split('#');
    assert.ok(read('formguard/'+file).includes('id="'+id+'"'));
  }
});
test('Choice demo uses the same verified Marketplace destination and keeps the copy-first guide',()=>{
  const doc=read('formranger/formranger-alternative-google-forms.html');
  const anchor=/href="(https:\/\/workspace\.google\.com\/marketplace\/app\/formsuite_choice_sync\/18856558524\?[^"]+)"/;
  const demo=doc.split('id="choice-preview"')[1].split('</section>')[0];
  assert.equal(demo.match(anchor)[1],doc.match(anchor)[1]);
  assert.match(demo,/#owner-path/);
  assert.match(demo,/#choice-plans/);
  assert.match(doc,/Preview a Sheets dropdown update with sample data/);
});
