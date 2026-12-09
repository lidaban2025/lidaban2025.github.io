const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("homepage offers an install path for each featured Google Forms add-on", () => {
  assert.match(html, /<title>FormFlow, Choice Sync, and FormGuard \| Google Forms add-ons \| FormSuite<\/title>/);
  for (const [id, listing] of [["formflow","1082615279531"], ["choice-sync","18856558524"], ["formguard","410120194423"]]) {
    const card = Array.from(html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/g), match => match[0])
      .find(article => article.includes(`id="${id}"`));
    assert.ok(card, id);
    assert.match(card, new RegExp(`href="https://workspace\\.google\\.com/marketplace/app/[^"]+/${listing}[?"]`));
  }
});

test("structured data lists the three featured add-ons in homepage order", () => {
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const list = JSON.parse(json)["@graph"].find(entry => entry["@type"] === "ItemList");
  assert.deepEqual(list.itemListElement.map(entry => [entry.position,entry.name]),
    [[1,"FormFlow"],[2,"FormSuite Choice Sync"],[3,"FormGuard"]]);
});
