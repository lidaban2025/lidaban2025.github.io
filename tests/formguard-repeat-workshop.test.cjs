const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const folder = path.resolve(__dirname, '../formguard');
const html = fs.readFileSync(path.join(folder,'workshop-signup-google-forms.html'),'utf8');
const js = fs.readFileSync(path.join(folder,'workshop-template.js'),'utf8');

function build(writeText) {
  const elements = {};
  const links = [];
  const get = id => {
    assert.ok(html.includes('id="' + id + '"'));
    if (!elements[id]) elements[id] = {
      value: id === 'monday-seats' ? '1' : '2',
      setAttribute(){}, toggleAttribute(){}, querySelector(){return {};},
      focus(){}, select(){this.selected = true;},
      addEventListener(kind,fn){this[kind]=fn;}
    };
    return elements[id];
  };
  vm.runInNewContext(js, {
    document: { getElementById:get, body:{append(a){links.push(a);}},
      createElement(){return {click(){},remove(){}};} },
    Blob, URL:{createObjectURL(blob){return blob;},revokeObjectURL(){}},
    navigator:{clipboard:{writeText}}, setTimeout(fn){fn();}
  });
  return {get,links};
}

test('FormGuard workshop links lead to a reusable quota template',()=>{
  for (const file of ['index','google-forms-rsvp-deadline-capacity-limit','google-forms-waitlist-after-capacity']) {
    assert.match(fs.readFileSync(path.join(folder,file+'.html'),'utf8'),/workshop-signup-google-forms\.html#repeat-workshop/);
  }
  assert.match(html,/id="repeat-workshop"/);
  assert.match(html,/src="workshop-template.js"/);
  assert.doesNotMatch(js,/fetch\(|sendBeacon|localStorage|sessionStorage|innerHTML/);
});

test('Workshop defaults match the two options tested in the published sidebar',async()=>{
  let copied;
  const {get,links}=build(async text=>{copied=text;});
  await get('quota-copy').click();
  assert.deepEqual(JSON.parse(copied),{version:1,questions:[{title:'Workshop',type:'MULTIPLE_CHOICE',labels:['Monday','Tuesday'],rule:{limits:{Monday:1,Tuesday:2}}}]});
  get('quota-file').click();
  assert.equal(await links[0].href.text(),copied);
});

test('Invalid seats clear old content and block both paths. Clipboard denial allows manual copy.',async()=>{
  const {get,links}=build(async()=>{throw Error('denied');});
  for(const value of ['','0','-1','1.5','2e1','9007199254740992']){
    get('monday-seats').value=value;
    get('monday-seats').input();
    assert.ok(get('quota-file').disabled && get('quota-copy').disabled);
    assert.equal(get('quota-code').value,'');
    get('quota-file').click();
    assert.equal(links.length,0);
  }
  get('monday-seats').value='14';
  get('monday-seats').input();
  await get('quota-copy').click();
  assert.equal(get('quota-code').selected,true);
  assert.equal(get('quota-text').open,true);
  assert.equal(JSON.parse(get('quota-code').value).questions[0].rule.limits.Monday,14);
});
