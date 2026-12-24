import { mkdir, readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { chromium } from 'playwright-core';
import { scenes } from './og-scenes.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, 'public', 'og');
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const fonts = {};
for (const [key, pkg, file] of [
  ['display', 'bricolage-grotesque', 'bricolage-grotesque-latin-wght-normal.woff2'],
  ['displayExt', 'bricolage-grotesque', 'bricolage-grotesque-latin-ext-wght-normal.woff2'],
  ['sans', 'geist', 'geist-latin-wght-normal.woff2'],
  ['mono', 'geist-mono', 'geist-mono-latin-wght-normal.woff2'],
]) {
  const data = await readFile(join(ROOT, 'node_modules', '@fontsource-variable', pkg, 'files', file));
  fonts[key] = `data:font/woff2;base64,${data.toString('base64')}`;
}

async function pages(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await pages(path)));
    else if (entry.name === 'index.html') found.push(path);
  }
  return found;
}

const meta = (html, attr, name) =>
  (html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))?.[1] ?? '')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const imageName = (path) => (path.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home') + '.png';

const photo = `data:image/jpeg;base64,${(await readFile(join(ROOT, 'src', 'assets', 'profile.jpeg'))).toString('base64')}`;
const bg = '#07090f';
const ink = '#eef0f7';
const tiles = Object.values(scenes)
  .slice(0, 12)
  .map(([fill], i) => `<rect x="${(i % 3) * 150}" y="${Math.floor(i / 3) * 112}" width="136" height="98" rx="18" fill="${fill}"/>`)
  .join('');

const faces = `@font-face { font-family: Display; src: url(${fonts.display}); font-weight: 200 800; }
@font-face { font-family: Display; src: url(${fonts.displayExt}); font-weight: 200 800; unicode-range: U+0100-024F; }
@font-face { font-family: Sans; src: url(${fonts.sans}); font-weight: 100 900; }
@font-face { font-family: Mono; src: url(${fonts.mono}); font-weight: 100 900; }`;

function scene([bg, art]) {
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>${faces} * { margin: 0; } svg { display: block; }</style></head>
<body><svg width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${bg}"/>${art()}</svg></body></html>`;
}

function card({ title, name, home }) {
  if (scenes[name]) return scene(scenes[name]);
  const longest = Math.max(...title.split(' ').map((word) => word.length));
  const size = Math.min(home ? 124 : 104, Math.floor(1080 / longest), title.length > 26 ? 88 : 104 + (home ? 20 : 0));
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
${faces}
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; }
body {
  display: grid; grid-template-columns: minmax(0, 1fr) 440px; gap: 56px; padding: 64px 72px;
  overflow: hidden; background: ${bg}; color: ${ink}; font-family: Sans, sans-serif;
}
.text { display: flex; flex-direction: column; justify-content: space-between; }
header { display: flex; align-items: center; gap: 18px; font-size: 30px; font-weight: 550; }
header svg { width: 52px; height: 52px; }
h1 { font-family: Display, sans-serif; font-weight: 700; letter-spacing: -.025em; line-height: .98; font-size: ${size}px; }
h1 + p { margin-top: 26px; font-size: 36px; line-height: 1.3; opacity: .8; }
.art { align-self: center; width: 440px; height: 440px; }
.photo { align-self: center; width: 440px; height: 440px; border-radius: 50%; object-fit: cover; }
</style></head><body>
<div class="text">
  <header>
    <svg viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${ink}"/><rect x="6.5" y="9" width="3.4" height="14" fill="${bg}"/><path d="M24.3 11.5A6.6 6.6 0 1 0 26 16h-5.4" fill="none" stroke="${bg}" stroke-width="3.2"/></svg>
    ${home ? 'ivan-guirola.github.io' : 'Iván Guirola'}
  </header>
  <div>
    <h1>${escape(title)}</h1>
    ${home ? '<p>Identity and access management (IAM) architect</p>' : ''}
  </div>
</div>
${name === 'projects' ? `<svg class="art" viewBox="0 0 440 440">${tiles}</svg>` : `<img class="photo" src="${photo}" alt="">`}
</body></html>`;
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const file of await pages(DIST)) {
  const html = await readFile(file, 'utf8');
  const parts = relative(DIST, file).split(sep).slice(0, -1);
  const path = parts.length ? `/${parts.join('/')}/` : '/';
  const home = path === '/';
  if (!home && !meta(html, 'property', 'og:title')) continue;
  const title = home ? 'Iván Guirola' : meta(html, 'property', 'og:title').replace(/ \| Iván Guirola$/, '');
  await page.setContent(card({ title, name: imageName(path).replace('.png', ''), home }), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(OUT, imageName(path)) });
  console.log(imageName(path));
}
await page.setContent(card({ title: 'Verifiable credentials with SD-JWT', name: 'openid4vc-demo' }), { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(OUT, 'openid4vc-demo.png') });
console.log('openid4vc-demo.png');
await browser.close();
