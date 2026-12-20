const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = path => fs.readFileSync(require('node:path').join(__dirname, '..', path), 'utf8');
for (const [product,app,guide,pages] of [
  ['formguard','410120194423','test-google-forms-response-limit-before-launch',
    ['event-registration-google-forms','google-forms-rsvp-deadline-capacity-limit']],
  ['formranger','18856558524','test-google-forms-dynamic-choices-before-launch',
    ['formranger-alternative-google-forms']]
]) {
  test(product + ' guides use a canonical handoff and one product-specific install action',()=>{
    const setup='/'+product+'/'+guide;
    assert.ok(read('assets/install-start.js').includes("'"+setup+"'"));
    for (const page of [...pages,guide]) {
      const html=read(product+'/'+page+'.html');
      const hero=html.split('class="hero setup-guide"')[1].split('</section>')[0];
      assert.ok(hero.includes('data-setup="'+setup+'"'));
      assert.ok(hero.includes('class="setup-result" role="status"'));
      const links=[...hero.matchAll(/href="(https:\/\/workspace\.google\.com\/marketplace\/app\/[^"]+)"/g)];
      assert.equal(links.length,1);
      const url=new URL(links[0][1].replaceAll('&amp;','&'));
      assert.ok(url.pathname.endsWith('/'+app));
      assert.ok(url.searchParams.get('utm_content'));
      assert.ok(html.includes('/assets/guide-setup.css'));
    }
  });
}
