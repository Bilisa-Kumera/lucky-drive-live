import { chromium } from 'playwright-core';
const exe = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
for (const [name, w, h] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto('http://localhost:3100/', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(8000);
  await page.screenshot({ path: `screenshot-${name}.png` });
  console.log(name, await page.title());
  if (name === 'mobile') {
    await page.getByRole('button', { name: /Buy Ticket/ }).first().click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'screenshot-mobile-numbers.png' });
    console.log('numbers screen ok');
  }
  await page.close();
}
await browser.close();
