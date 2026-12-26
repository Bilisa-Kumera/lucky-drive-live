import { chromium } from 'playwright-core';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const base = process.argv[2] || 'http://localhost:3100/';
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, w, h] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('console', m => { if (m.type() === 'error') console.log(name, 'console:', m.text().slice(0, 200)); });
  await page.goto(base, { waitUntil: 'networkidle', timeout: 90000 });
  await page.getByText('Choose your car').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelectorAll('canvas').length >= 4, null, { timeout: 60000 }).catch(() => console.log(name, 'CANVAS COUNT LOW'));
  await page.waitForTimeout(3500);
  console.log(name, 'canvases', await page.evaluate(() => document.querySelectorAll('canvas').length),
    'tap badges', await page.getByText('TAP TO SPIN').count());
  await page.screenshot({ timeout: 120000, path: `screenshot-${name}-cars3d.png` });
  // open detail (first Pick Numbers in cards section)
  await page.evaluate(() => [...document.querySelectorAll('button')].filter(b=>b.textContent.includes('Pick Numbers')).at(-1).click());
  await page.waitForTimeout(3000);
  console.log(name, 'detail drag badges', await page.getByText('DRAG TO ROTATE').count());
  await page.screenshot({ timeout: 120000, path: `screenshot-${name}-detail3d.png` });
  await page.close();
}
await browser.close();
console.log('done');
