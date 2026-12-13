const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");

test("school page counts its listing click without reading storage or forwarding inbound attribution", () => {
  const events = [];
  const location = new URL("https://formsuite.dev/formguard/schools.html?qa=1&utm_source=private");
  const window = { location, fetch(url, options) {
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    events.push(JSON.parse(options.body));
    return Promise.resolve();
  } };
  let listener;
  const document = { currentScript: { dataset: { installCountsOnly: "true", endpoint: "/counter" } },
    addEventListener(type, fn) { if (type === "click") listener = fn; } };
  const context = { window, document, navigator: {}, URL, URLSearchParams };
  const code = fs.readFileSync(path.join(root, "formsuite-tracking.js"), "utf8");
  vm.runInNewContext(code, context);
  const click = href => listener({ target: { closest: () => ({ href }) } });
  click("https://formsuite.dev/formguard/workshop-signup-google-forms.html#test-session-quota");
  click("https://workspace.google.com/marketplace/app/formguard_response_limits_for_google_for/410120194423?utm_content=school_intro");
  assert.deepEqual(events.map(e => e.event), ["seo_page_view", "marketplace_cta_click"]);
  assert.equal(events[1].destination_utm_content, "school_intro");
  assert.equal(events[1].source, "codex_smoke_test");
  assert.doesNotMatch(JSON.stringify(events), /private|session_id|visitor_id|referrer_path/);
  for (const navigator of [{ doNotTrack: "1" }, { globalPrivacyControl: true }]) {
    listener = undefined;
    vm.runInNewContext(code, { ...context, navigator });
    assert.equal(listener, undefined);
    assert.equal(events.length, 2);
  }
});

function checkbox() {
  return { checked: false, dataset: {}, listeners: {}, addEventListener(type, handler) { this.listeners[type] = handler; } };
}

test("clean URLs count the matching canonical document and ignore the homepage fallback", () => {
  const code = fs.readFileSync(path.join(root, "formsuite-tracking.js"), "utf8");
  for (const [page, canonical, expected] of [
    ["/formguard/schools", "/formguard/schools.html", "seo_page_view"],
    ["/formguard/schools", "/formguard/schools", "seo_page_view"],
    ["/install", "/install.html", "install_center_view"],
    ["/choose-google-workspace-addon", "/choose-google-workspace-addon.html", "chooser_view"],
    ["/formguard/unlisted", "/", null],
    ["/formguard/schools", "https://other.example/formguard/schools.html", null],
  ]) {
    const location = new URL(page, "https://formsuite.dev");
    const events = [];
    const window = { location, fetch(url, options) {
      events.push(JSON.parse(options.body).event);
      return Promise.resolve();
    } };
    const document = {
      currentScript: { dataset: { installCountsOnly: "true", endpoint: "/counter" } },
      querySelector: () => ({ href: new URL(canonical, location).href }),
      addEventListener() {}
    };
    vm.runInNewContext(code, { window, document, navigator: {}, URL, URLSearchParams });
    assert.deepEqual(events, expected ? [expected] : [], page);
  }
});

for (const ready of [true, false]) {
  test("FormFlow completion requires all checks and supports " + (ready ? "ready tracking" : "queued tracking"), () => {
    const events = [];
    const button = checkbox();
    const checks = [checkbox(), checkbox(), checkbox()];
    const status = {};
    const section = {
      querySelector(selector) { return selector === "button" ? button : status; },
      querySelectorAll() { return checks; },
      addEventListener() {},
      getAttribute(name) { return name === "data-product" ? "FormFlow" : "formflow_sheet_approved_confirmed"; },
      hasAttribute(name) { return name === "data-checklist-complete"; }
    };
    const window = ready ? { FormSuiteTrack: { event(name, data) { events.push({ name, data }); } } } : {};
    const document = { querySelectorAll() { return [section]; } };
    vm.runInNewContext(fs.readFileSync(path.join(root, "first-result-confirmation.js"), "utf8"), { window, document });
    button.listeners.click();
    assert.equal(events.length, 0);
    assert.equal(window.formsuiteTrackQueue, undefined);
    checks.forEach((input) => { input.checked = true; });
    button.listeners.click();
    const sent = ready ? events : window.formsuiteTrackQueue;
    assert.deepEqual(Array.from(sent, (event) => event.name), ["formflow_sheet_approved_confirmed", "checklist_complete"]);
    assert.equal(sent[1].data.source, "self_reported_copied_form_test");
    assert.equal(button.hidden, true);
  });
}

test("Choice Sync completion requires all steps and public preview, once per page", () => {
  const inputs = [checkbox(), checkbox(), checkbox(), checkbox()];
  const confirm = checkbox();
  const fields = { "[data-preview-confirm]": confirm, "[data-review-outcome]": {}, "[data-support-outcome]": {}, "[data-first-run-progress]": {} };
  const workspace = { querySelectorAll() { return inputs; }, querySelector(selector) { return fields[selector]; } };
  const document = { querySelectorAll() { return []; }, querySelector(selector) { return selector === "[data-formranger-first-run]" ? workspace : null; } };
  const localStorage = { getItem() { return null; }, setItem() {} };
  const window = { FormRangerFirstSuccessState: require("../formranger/first-success-state.js") };
  vm.runInNewContext(fs.readFileSync(path.join(root, "formranger/first-success.js"), "utf8"), { window, document, localStorage });
  inputs.forEach((input) => { input.checked = true; input.listeners.change(); });
  const completions = () => (window.formsuiteTrackQueue || []).filter((event) => event.name === "checklist_complete");
  assert.equal(completions().length, 0);
  confirm.checked = true;
  confirm.listeners.change();
  assert.equal(completions().length, 1);
  assert.equal(fields["[data-review-outcome]"].hidden, false);
  confirm.checked = false;
  confirm.listeners.change();
  confirm.checked = true;
  confirm.listeners.change();
  assert.equal(completions().length, 1);
});
