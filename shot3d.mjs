import { chromium } from 'playwright-core';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const base = process.argv[2] || 'http://localhost:3100/';
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, w, h] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('console', m => { if (m.type() === 'error') console.log(name, 'console:', m.text().slice(0, 200)); });
  await page.goto(base, { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForSelector('text=DRAG TO ROTATE', { timeout: 60000 }).catch(() => console.log(name, 'NO 3D BADGE'));
  await page.locator('canvas').scrollIntoViewIfNeeded(); await page.waitForTimeout(2500);
  const canvas = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    return c ? { w: c.width, h: c.height } : null;
  });
  console.log(name, 'canvas', JSON.stringify(canvas));
  await page.screenshot({ path: `screenshot-${name}-3d.png` });
  if (name === 'mobile') {
    // drag rotate + colour switch proof
    const box = await page.locator('canvas').boundingBox();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.45);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.45, { steps: 18 });
    await page.mouse.up();
    await page.getByRole('button', { name: 'Crimson' }).click();
    await page.waitForTimeout(900);
    await page.screenshot({ path: 'screenshot-mobile-3d-red.png' });
    console.log('drag+colour ok');
  }
  await page.close();
}
await browser.close();
