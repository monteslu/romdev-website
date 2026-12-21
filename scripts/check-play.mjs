import { chromium } from 'playwright';
import { existsSync as exists } from 'node:fs';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  headless: true,
  args: ['--disable-gpu', '--disable-webgl', '--disable-software-rasterizer'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 880 } });
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url());
    const p = decodeURIComponent(url.pathname);
    const file = 'dist' + p + (p.endsWith('/') ? 'index.html' : '');
    if (!exists(file)) {
      console.log('missing', file);
      return r.abort();
    }
    return r.fulfill({ path: file });
  });
  page.on('pageerror', (err) => console.log('PAGE', String(err).slice(0, 220)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log('err', msg.text().slice(0, 165));
  });
  for (const p of ['nes', 'ps2', 'snes', 'gb', 'dos', 'mac', 'nds', 'sms', 'atari5200', 'atari800']) {
    await page.setViewportSize({ width: p === 'nes' ? 1200 : 390, height: 845 });
    await page.goto(
      'http://localhost/systems/' + p + '/' + (p === 'nes' || p === 'atari5200' ? '#fox-hollow' : ''),
    );
    const id = await page.locator('#game-id').innerText();
    assert((await page.locator('#download').getAttribute('href')).includes(id + '.'));
    await page.locator('#launch').click({ timeout: 4000 });
    await page.waitForFunction(() => document.querySelector('#message').hidden, null, { timeout: 9000 });
    if (p === 'nes') {
      await page.locator('#enlarge').click();
      await page.waitForFunction(() => !!document.fullscreenElement);
      await page.evaluate(() => document.exitFullscreen());
    }
    await page.keyboard.press('Enter');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(900);
    await page.keyboard.up('ArrowRight');
    console.log(
      id,
      await page.locator('canvas').evaluate((c) => [c.width, c.height]),
      await page.evaluate(() => document.documentElement.scrollWidth),
    );
    await page.locator('#pause-game').click();
    await page.waitForSelector('text=Resume', { timeout: 1500 });
    await page.locator('#restart').click();
    await page.waitForFunction(() => document.querySelector('#message').hidden, null, { timeout: 8500 });
    await page.locator('#leave').click();
    await page.waitForTimeout(80);
    assert.equal(page.workers().length, 0);
  }
} finally {
  await browser.close();
}
