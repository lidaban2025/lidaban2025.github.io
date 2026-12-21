const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const page = fs.readFileSync(path.join(__dirname, '../formflow/test-google-forms-approval-workflow-before-launch.html'), 'utf8');
const demo = page.match(/<section id="approval-example"[\s\S]*?<\/section>/)[0];

test('First-run instructions, original heading and result confirmation remain separate from the simulation', () => {
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  assert.match(page, /<h1>Test one approval workflow before launch\.<\/h1>/);
  assert.match(page, /<h2>Pass condition<\/h2>/);
  assert.match(page, /data-result-confirmation="formflow_sheet_approved_confirmed"/);
  assert.match(demo, /Local simulation only/);
  assert.match(demo, /role="status"/);
  assert.match(demo, /<noscript>/);
  assert.equal((demo.match(/type="button"/g) || []).length, 2);
  assert.doesNotMatch(demo, /<a\b|<form\b|<input\b|<iframe\b|data-result-confirmation|data-checklist-complete|fetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|https?:|innerHTML/);
});
function simulate() {
  const nodes = {};
  for (const [, name] of demo.matchAll(/id="ff-example-([a-z]+)"/g)) {
    nodes[name] = { dataset: {}, textContent: '', hidden: name === 'actions',
      addEventListener(type, fn) { this[type] = fn; }, focus() {} };
  }
  nodes.status.textContent = demo.match(/id="ff-example-status">([^<]+)/)[1];
  vm.runInNewContext(demo.match(/<script>([\s\S]*?)<\/script>/)[1], {
    document: { getElementById(id) { return nodes[id.replace(/^ff-example-/, '')]; } }
  }, { timeout: 1000 });
  return nodes;
}
for (const [decision, button] of [['Approved','first'], ['Rejected','second']]) {
  test('Review before ' + decision + ', then back, confirm and reset', () => {
    const n = simulate();
    assert.equal(n.actions.hidden, false);
    n[button].click();
    assert.equal(n.status.textContent, 'Pending Level 1');
    assert.equal(n.first.textContent, decision === 'Approved' ? 'Confirm approval' : 'Confirm rejection');
    n.second.click();
    assert.equal(n.status.textContent, 'Pending Level 1');
    assert.equal(n.first.textContent, 'Approve');
    n[button].click();
    n.first.click();
    assert.equal(n.status.textContent, decision);
    assert.equal(n.second.hidden, true);
    assert.match(n.message.textContent, /Row 3 is unchanged/);
    n.first.click();
    assert.equal(n.status.textContent, 'Pending Level 1');
    assert.equal(n.second.hidden, false);
    assert.equal(n.second.textContent, 'Reject');
  });
}
