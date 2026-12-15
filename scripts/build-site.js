const fs = require('fs');
const path = require('path');

const root = process.cwd();
const out = path.join(root, '_site');
const site = 'https://formsuite.dev';

// Source files remain navigable off-line. Workers serves these pages without .html.
function publishedUrl(value, base) {
  if (!value.includes('.html')) return value;
  const url = new URL(value, base);
  if (url.origin !== site || !url.pathname.endsWith('.html')) return value;
  if (!fs.existsSync(path.join(root, url.pathname))) return value;
  return value.replace(/(^|\/)index\.html(?=[?#]|$)/, (_, slash) => slash || './')
    .replace(/\.html(?=[?#]|$)/, '');
}

function publishDocument(source, destination) {
  const base = new URL(path.relative(root, source).split(path.sep).join('/'), site);
  const original = fs.readFileSync(source, 'utf8');
  const published = original
    .replace(/https:\/\/formsuite\.dev\/[\w./-]+\.html\b/g, value => publishedUrl(value, base))
    .replace(/(\bhref\s*=\s*["'])([^"']+)(["'])/gi, (_, start, url, end) =>
      start + publishedUrl(url, base) + end);
  fs.writeFileSync(destination, published);
}
const includeDirs = [
  'assets',
  'docforge',
  'formflow',
  'formguard',
  'formmerge',
  'formnotifier',
  'formranger',
  'resources',
  'seo-rapid-index-checker',
  'sheetformula'
];
const includeFiles = [
  '.well-known/edtechdir-verification.txt',
  '404.html',
  'apple-touch-icon.png',
  'choose-google-workspace-addon.html',
  'favicon.ico',
  'favicon.svg',
  'formsuite-tracking.js',
  'first-result-confirmation.js',
  'homepage.css',
  'index.html',
  'install.html',
  'llms.txt',
  'more-tools.html',
  'pricing.html',
  'privacy.html',
  'product-inner.css',
  'product-landing.css',
  'review-after-first-success.html',
  'robots.txt',
  'safe-migration-google-forms-sheets-addons.html',
  'setup-help.html',
  'site.webmanifest',
  'sitemap.xml',
  'social-card.svg',
  'support.html',
  'terms.html'
];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

function copyRecursive(source, destination) {
  if (!fs.existsSync(source)) return;
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(destination, { recursive: true });
    for (const entry of fs.readdirSync(source)) {
      copyRecursive(path.join(source, entry), path.join(destination, entry));
    }
    return;
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  if (source.endsWith('.html') || ['sitemap.xml', 'llms.txt'].includes(path.basename(source))) {
    publishDocument(source, destination);
  } else {
    fs.copyFileSync(source, destination);
  }
}

for (const dir of includeDirs) {
  copyRecursive(path.join(root, dir), path.join(out, dir));
}

for (const file of includeFiles) {
  copyRecursive(path.join(root, file), path.join(out, file));
}

console.log(`Built static assets in ${out}`);
