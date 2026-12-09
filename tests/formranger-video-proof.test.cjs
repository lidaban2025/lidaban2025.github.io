const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../formranger/google-forms-dropdown-not-updating-from-google-sheets.html"), "utf8");

test("dropdown troubleshooting uses the scheduled-sync poster and links its full tutorial to a copied-form test", () => {
  const poster = "https://img.youtube.com/vi/il0ZJYrp9UA/hqdefault.jpg";
  assert.ok(html.includes(`<meta property="og:image" content="${poster}">`));
  assert.ok(html.includes(`<meta name="twitter:image" content="${poster}">`));
  const sections = Array.from(html.matchAll(/<section\b[^>]*>[\s\S]*?<\/section>/g), match => match[0]);
  const answer = sections.findIndex(section => section.includes('aria-labelledby="answer-title"'));
  assert.ok(answer >= 0);
  const short = sections[answer + 1], full = sections[answer + 2];
  assert.ok(short.includes('data-video-proof="safe_scheduled_sync" data-video-id="il0ZJYrp9UA"'));
  assert.ok(short.includes('href="https://youtube.com/shorts/il0ZJYrp9UA"'));
  assert.ok(full.includes('data-video-proof="choice_full_tutorial" data-video-id="tGH7qXetLTU"'));
  assert.match(full, /href="https:\/\/youtu\.be\/tGH7qXetLTU"[^>]*>Watch the full tutorial</);
  assert.match(full, /href="\.\/test-google-forms-dynamic-choices-before-launch\.html">Run the Alpha\/Beta checklist</);
  for (const section of [short, full]) {
    assert.match(section, /<button[^>]+aria-label="Play [^"]+"/);
    assert.match(section, /<iframe[^>]* hidden><\/iframe>/);
    assert.doesNotMatch(section, /<iframe[^>]*\ssrc=/);
  }
});
