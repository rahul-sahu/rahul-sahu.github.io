// Make a 2400x1260 share image for a post: the title over the site's share photo.
// Usage (from the repo root):
//   npm install --prefix tools
//   node tools/og.js <slug> "<post title>"
// Writes assets/og-<slug>.jpg
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [slug, title] = process.argv.slice(2);
if (!slug || !title) {
  console.error('Usage: node tools/og.js <slug> "<title>"');
  process.exit(1);
}
const root = path.resolve(__dirname, '..');
const mods = path.join(__dirname, 'node_modules', '@fontsource');
const b64 = (p, type) => `data:${type};base64,${fs.readFileSync(p).toString('base64')}`;
const font = (pkg, file) => b64(path.join(mods, pkg, 'files', file), 'font/woff2');
const photo = b64(path.join(root, 'assets', 'share-photo.jpg'), 'image/jpeg');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const css = `
@font-face{font-family:SS;font-weight:500;src:url(${font('source-serif-4', 'source-serif-4-latin-500-normal.woff2')})}
@font-face{font-family:IN;font-weight:500;src:url(${font('inter', 'inter-latin-500-normal.woff2')})}
@font-face{font-family:IN;font-weight:600;src:url(${font('inter', 'inter-latin-600-normal.woff2')})}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;padding:72px 84px;display:flex;flex-direction:column;justify-content:space-between;
  color:#fff;position:relative;isolation:isolate;background:#0b0d14 url(${photo}) center 38%/cover no-repeat}
body::before{content:'';position:absolute;inset:0;z-index:-1;
  background:linear-gradient(90deg,rgba(8,10,18,.86) 0%,rgba(8,10,18,.62) 55%,rgba(8,10,18,.2) 100%)}
.k{font:500 24px IN;color:rgba(255,255,255,.8)}
h1{font:500 64px/1.1 SS;letter-spacing:-.015em;max-width:900px;text-shadow:0 2px 24px rgba(0,0,0,.35)}
.f{display:flex;justify-content:space-between;align-items:center;border-top:1.5px solid rgba(255,255,255,.7);padding-top:26px;font:500 24px IN}
.f b{font-weight:600}.f span{color:rgba(255,255,255,.8)}`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  await page.setContent(`<style>${css}</style><div class="k">Blog</div><h1>${esc(title)}</h1>
    <div class="f"><b>Rahul Sahu</b><span>rahul-sahu.github.io</span></div>`);
  await page.evaluate(() => document.fonts.ready);
  // Shrink long titles until they fit
  await page.evaluate(() => {
    const h = document.querySelector('h1');
    let s = 64;
    while (h.scrollHeight > 300 && s > 40) { s -= 2; h.style.fontSize = s + 'px'; }
  });
  const out = path.join(root, 'assets', `og-${slug}.jpg`);
  await page.screenshot({ path: out, type: 'jpeg', quality: 93 });
  await browser.close();
  console.log('wrote', path.relative(root, out));
})();
