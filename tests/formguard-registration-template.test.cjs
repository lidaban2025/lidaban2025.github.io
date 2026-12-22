const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const guide = fs.readFileSync(path.join(__dirname, '../formguard/event-registration-google-forms.html'), 'utf8');
const preview = guide.split('id="template-preview"')[1].split('</aside>')[0];

test('Event registration previews the required questions and optional note without collecting responses', () => {
  assert.match(preview, /Questions 1–3 are required/);
  const questions = [...preview.matchAll(/<li><strong>([^<]+)<\/strong><span>([^<]+)<\/span>/g)];
  assert.deepEqual(questions.map(q => [q[1], q[2]]), [
    ['Full name', 'Short answer'],
    ['Email address', 'Short answer'],
    ['Workshop', 'Multiple choice'],
    ['Question for the organizer (optional)', 'Paragraph']
  ]);
  assert.match(preview, /<span>Monday<\/span><span>Tuesday<\/span>/);
  assert.doesNotMatch(guide, /<form\b|<iframe\b|\/formResponse|\/viewform\b|entry\.\d+/i);
  assert.match(preview, /blank form in your own Drive/);
});

test('Seat limits stay separate from the form and use the current Workshop quota example', () => {
  assert.match(guide, /href="workshop-signup-google-forms\.html#repeat-workshop"/);
  assert.match(guide, /href="google-forms-waitlist-after-capacity\.html#seat-demo"/);
  assert.match(guide, /simultaneous signups can exceed capacity/i);
  const data = [...guide.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(m => JSON.parse(m[1]));
  const faq = data.find(d => d['@type'] === 'FAQPage');
  const copy = faq.mainEntity.find(q => q.name === 'Does copying the form also copy the seat limits?');
  assert.match(copy.acceptedAnswer.text, /^No\./);
  const body = guide.split('<body>')[1];
  assert.ok(body.includes(copy.name));
  assert.ok(body.includes(copy.acceptedAnswer.text));
});

test('The product page and quota builder link to the registration template', () => {
  for (const name of ['index', 'workshop-signup-google-forms']) {
    const page = fs.readFileSync(path.join(__dirname, '../formguard', name+'.html'), 'utf8');
    assert.match(page, /href="event-registration-google-forms\.html"/);
  }
});

const wording = preview.match(/<textarea readonly[^>]*>([^<]+)<\/textarea>/)[1].replaceAll('\r\n','\n');
function textCopy(writeText, window = {}) {
  const text = { value: wording, focus() { this.focused = true; }, select() { this.selected = true; } };
  const panel = { open: false, querySelector: () => text };
  const button = { hidden: true, addEventListener: (type, fn) => { button[type] = fn; } };
  const status = {};
  const nodes = { 'template-text': panel, 'template-copy': button, 'template-copy-status': status, 'template-result': {} };
  const script = guide.match(/<script>\s*([\s\S]*?template-text[\s\S]*?)<\/script>/)[1];
  assert.doesNotMatch(script, /fetch\(|sendBeacon|localStorage|sessionStorage|innerHTML|readText\(/);
  vm.runInNewContext(script, { window, document: { getElementById: id => nodes[id] }, navigator: { clipboard: { writeText } } });
  return { text, panel, button, status };
}

test('Copy includes the full form wording, required fields and the last-seat warning', async () => {
  let copied;
  const { button, status } = textCopy(async value => { copied = value; });
  assert.equal(button.hidden, false);
  await button.click();
  assert.equal(copied, wording);
  assert.deepEqual(copied.split('\n\n'), [
    'Workshop registration',
    'Choose one workshop. The organizer will email you to confirm your place. Submitting this form does not guarantee a seat.',
    'Full name\nShort answer (required)',
    'Email address\nShort answer (required)',
    'Workshop\nMultiple choice (required)\nMonday\nTuesday',
    'Question for the organizer (optional)\nParagraph'
  ]);
  assert.match(status.textContent, /Text copied/);
});

test('If clipboard access fails the wording is selected for manual copying', async () => {
  const { panel, text, button, status } = textCopy(async () => { throw new Error('denied'); });
  await button.click();
  assert.ok(panel.open && text.focused && text.selected);
  assert.match(status.textContent, /Copy the selected text/);
});

test('Only completed copies count, and the event carries no clipboard data', async () => {
  const sent = [];
  const host = { FormSuiteTrack: { event: (...args) => sent.push(args) } };
  await textCopy(async () => { throw Error('denied'); }, host).button.click();
  assert.equal(sent.length, 0);
  await textCopy(async () => {}, host).button.click();
  assert.deepEqual(sent, [['formguard_template_copied']]);
  assert.ok(guide.indexOf('#seat-demo') < guide.indexOf('id="template-preview"'));
});

test('Seat release only counts promotion, not initial render or restoring the seat', () => {
  const text = fs.readFileSync(path.join(__dirname, '../formguard/google-forms-waitlist-after-capacity.html'), 'utf8');
  const code = text.split('<script>').find(s => s.trimStart().startsWith('const seatSwitch')).split('</script>')[0];
  const nodes = {
    'seat-switch': { addEventListener(type, fn) { this[type] = fn; } },
    'seat-one': { dataset: { state: 'confirmed' } },
    'seat-two': { dataset: { state: 'waiting' } },
    'seat-status': {}
  };
  const sent = [];
  vm.runInNewContext(code, { document: { getElementById: id => nodes[id] },
    window: { FormSuiteTrack: { event(name) { sent.push(name); } } } });
  assert.equal(sent.length, 0);
  nodes['seat-switch'].click();
  assert.equal(nodes['seat-two'].dataset.state, 'confirmed');
  nodes['seat-switch'].click();
  assert.equal(nodes['seat-two'].dataset.state, 'waiting');
  assert.deepEqual(sent, ['formguard_demo_promoted']);
});
