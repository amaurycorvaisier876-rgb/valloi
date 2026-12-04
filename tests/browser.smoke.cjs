const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

async function main() {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const target = path.resolve(root, relative);
    if (!target.startsWith(`${root}${path.sep}`) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
      res.writeHead(404); res.end('Not found'); return;
    }
    res.writeHead(200, { 'content-type': mime[path.extname(target)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(target).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  const errors = [];
  try {
    browser = await chromium.launch({ headless: true });
    const base = `http://127.0.0.1:${server.address().port}/`;
    for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      page.on('pageerror', error => errors.push(`${viewport.width}px: ${error.message}`));
      page.on('console', message => { if (message.type() === 'error') errors.push(`${viewport.width}px: ${message.text()}`); });
      await page.addInitScript(() => {
        if (localStorage.getItem('valloi.save.v1')) return;
        localStorage.setItem('valloi.save.v1', JSON.stringify({
          version: 1,
          profile: { name: 'QA synthétique', skin: '#d9ad85', hair: '#6d453a', coat: '#782f40' },
          coins: 37, stars: 0, found: [],
        }));
      });
      await page.goto(base, { waitUntil: 'load' });
      await page.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
      assert.equal(await page.locator('#title').isVisible(), true, 'title screen renders');
      assert.equal(await page.locator('#continue').isEnabled(), true, 'synthetic save is recognized');
      await page.locator('#title [data-menu="calendar"]').click();
      const day25 = page.locator('.calendar-grid .day').nth(24);
      const unlocked25 = await page.evaluate(() => {
        const parts = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', {
          timeZone: 'Europe/Paris', day: 'numeric', month: 'numeric', year: 'numeric',
        }).formatToParts(new Date()).map(part => [part.type, Number(part.value)]));
        return parts.year > 2026 || (parts.year === 2026 && (parts.month > 12 || (parts.month === 12 && parts.day >= 25)));
      });
      assert.equal(await day25.isDisabled(), !unlocked25, 'day 25 gate follows the official local date');
      await page.locator('#close').click();
      await page.locator('#continue').click();
      await page.waitForFunction(() => !document.querySelector('#play')?.hidden, null, { timeout: 10000 });
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('valloi.save.v1')));
      assert.equal(saved.profile.name, 'QA synthétique', 'existing synthetic save is preserved');
      await page.reload({ waitUntil: 'load' });
      await page.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
      assert.equal(await page.locator('#continue').isEnabled(), true, 'save survives reload');
      await page.close();
    }
    assert.deepEqual(errors, [], `browser reported errors: ${errors.join(' | ')}`);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
