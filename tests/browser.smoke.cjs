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
    const puzzlePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    puzzlePage.on('pageerror', error => errors.push(`day 4 puzzle: ${error.message}`));
    await puzzlePage.addInitScript(() => {
      localStorage.setItem('valloi.test.save.v1', JSON.stringify({
        version: 1,
        profile: { name: 'QA synthétique', skin: '#d9ad85', hair: '#6d453a', coat: '#782f40' },
        coins: 91, stars: 5, found: [], day4Best: 1,
      }));
      localStorage.setItem('valloi.admin.session.v2', JSON.stringify({
        access_token: 'synthetic.test.token', refresh_token: 'synthetic.refresh', expires_at: 4102444800,
      }));
    });
    await puzzlePage.route('https://exqwjrdzitoxoneehxwx.supabase.co/**', async route => {
      const url = new URL(route.request().url());
      const respond = (body, contentType = 'application/json') => route.fulfill({ status: 200, contentType, body: typeof body === 'string' ? body : JSON.stringify(body) });
      if (url.pathname === '/auth/v1/user') return respond({ id: 'synthetic-admin' });
      if (url.pathname === '/rest/v1/valloi_members') return respond([{ user_id: 'synthetic-admin', role: 'admin' }]);
      if (url.pathname === '/rest/v1/valloi_surprises') return respond([{
        id: 'synthetic-puzzle', recipient_id: 'synthetic-player', day: 4, kind: 'photo', title: 'Image synthétique',
        content: { use: 'puzzle', path: 'media/00000000-0000-0000-0000-000000000001.webp' },
        reveal_at: '2026-12-04T00:00:00+01:00', published: true,
      }]);
      if (url.pathname.includes('/storage/v1/object/authenticated/')) return respond(
        '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="640"><rect width="360" height="640" fill="#8ac"/><path d="M0 400L180 180 360 400V640H0" fill="#345"/></svg>',
        'image/svg+xml',
      );
      if (url.pathname === '/rest/v1/valloi_settings') return respond([]);
      if (url.pathname === '/rest/v1/valloi_calendar') return respond([]);
      return respond([]);
    });
    await puzzlePage.goto(base + '?laboratoire=1&day=4', { waitUntil: 'load' });
    await puzzlePage.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
    const expected = [/Facile/, /Normal/, /Difficile/];
    for (const [i, count] of [9, 16, 25].entries()) {
      await puzzlePage.getByRole('button', { name: expected[i] }).click();
      const board = puzzlePage.locator('#panel-content .puzzle-board');
      await board.waitFor({ state: 'visible', timeout: 10000 });
      assert.equal(await board.locator('button').count(), count, `day 4 difficulty ${i + 1} has ${count} pieces`);
      const boardRatio = await board.evaluate(el => {
        const rect = el.getBoundingClientRect();
        return rect.width / rect.height;
      });
      assert.ok(Math.abs(boardRatio - 360 / 640) < 0.02, 'synthetic portrait image remains uncropped');
      await puzzlePage.getByRole('button', { name: 'Quitter' }).click();
      if (i < 2) await puzzlePage.reload({ waitUntil: 'load' });
      if (i < 2) await puzzlePage.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
    }
    const puzzleSave = await puzzlePage.evaluate(() => JSON.parse(localStorage.getItem('valloi.test.save.v1')));
    assert.equal(puzzleSave.coins, 91, 'opening and quitting a puzzle does not change virtual currency');
    assert.equal(puzzleSave.day4Best, 1, 'opening and quitting does not change the existing difficulty reward');
    await puzzlePage.close();

    const playerGame = await browser.newPage({ viewport: { width: 390, height: 844 } });
    playerGame.on('pageerror', error => errors.push(`day 4 live player: ${error.message}`));
    let playerPhotoDownloads = 0;
    await playerGame.addInitScript(() => {
      localStorage.setItem('valloi.save.v1', JSON.stringify({
        version: 1, profile: { name: 'Aya synthétique' }, coins: 37, stars: 0, found: [], day4Best: 1,
      }));
      localStorage.setItem('valloi.player.session.v2', JSON.stringify({
        access_token: 'synthetic.player.token', refresh_token: 'synthetic.player.refresh', expires_at: 4102444800,
      }));
    });
    await playerGame.route('https://exqwjrdzitoxoneehxwx.supabase.co/**', async route => {
      const url = new URL(route.request().url());
      const respond = (body, contentType = 'application/json') => route.fulfill({ status: 200, contentType, body: typeof body === 'string' ? body : JSON.stringify(body) });
      if (url.pathname === '/auth/v1/user') return respond({ id: 'synthetic-player' });
      if (url.pathname === '/rest/v1/valloi_members') return respond([{ user_id: 'synthetic-player', role: 'player' }]);
      if (url.pathname === '/rest/v1/rpc/valloi_server_day') return respond(4);
      if (url.pathname === '/rest/v1/valloi_surprises') return respond([{
        id: 'synthetic-puzzle-for-player', recipient_id: 'synthetic-player', day: 4, kind: 'photo', title: 'Souvenir synthétique',
        content: { use: 'puzzle', path: 'media/00000000-0000-0000-0000-000000000001.webp' },
        reveal_at: '2026-12-04T00:00:00+01:00', published: true,
      }]);
      if (url.pathname.includes('/storage/v1/object/authenticated/')) {
        assert.match(route.request().headers().authorization || '', /Bearer synthetic\.player\.token/, 'live puzzle reads the private object with the player session');
        playerPhotoDownloads++;
        return respond('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="640"><rect width="360" height="640" fill="#8ac"/></svg>', 'image/svg+xml');
      }
      if (url.pathname === '/rest/v1/valloi_settings' || url.pathname === '/rest/v1/valloi_calendar') return respond([]);
      return respond([]);
    });
    await playerGame.goto(base + '?connexion=1', { waitUntil: 'load' });
    await playerGame.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
    await playerGame.waitForFunction(() => !document.querySelector('#play')?.hidden, null, { timeout: 10000 });
    assert.equal(await playerGame.locator('#modal').isVisible(), false, 'existing player session skips the second-login form even on the legacy connection URL');
    const liveBeforePuzzle = await playerGame.evaluate(() => JSON.parse(localStorage.getItem('valloi.save.v1')));
    await playerGame.locator('#play [data-menu="calendar"]').click();
    await playerGame.locator('.calendar-grid .day').nth(3).click();
    await playerGame.getByRole('button', { name: /Facile · 3 × 3/ }).waitFor({ state: 'visible', timeout: 10000 });
    for (const [i, count] of [9, 16, 25].entries()) {
      await playerGame.getByRole('button', { name: [/Facile · 3 × 3/, /Normal · 4 × 4/, /Difficile · 5 × 5/][i] }).click();
      const board = playerGame.locator('#panel-content .puzzle-board');
      await board.waitFor({ state: 'visible', timeout: 10000 });
      assert.equal(await board.locator('button').count(), count, `real player route shows the private photo puzzle with ${count} pieces`);
      await playerGame.getByRole('button', { name: 'Quitter' }).click();
      if (i < 2) {
        await playerGame.locator('#play [data-menu="calendar"]').click();
        await playerGame.locator('.calendar-grid .day').nth(3).click();
        await playerGame.getByRole('button', { name: /Facile · 3 × 3/ }).waitFor({ state: 'visible', timeout: 10000 });
      }
    }
    assert.ok(playerPhotoDownloads >= 1, 'live game retrieves the photo through the authenticated player role');
    const realRouteSave = await playerGame.evaluate(() => JSON.parse(localStorage.getItem('valloi.save.v1')));
    assert.equal(realRouteSave.coins, liveBeforePuzzle.coins, 'opening and quitting the live puzzle does not alter Cœurs');
    assert.equal(realRouteSave.day4Best, liveBeforePuzzle.day4Best, 'opening and quitting the live puzzle does not alter existing progress');
    await playerGame.close();

    const adminGame = await browser.newPage({ viewport: { width: 390, height: 844 } });
    adminGame.on('pageerror', error => errors.push(`day 4 live admin: ${error.message}`));
    let adminPhotoDownloads = 0;
    await adminGame.addInitScript(() => {
      localStorage.setItem('valloi.personal.save.v1', JSON.stringify({
        version: 1, profile: { name: 'Amaury synthétique' }, coins: 123, stars: 7, found: [], day4Best: 2,
      }));
      localStorage.setItem('valloi.admin.session.v2', JSON.stringify({
        access_token: 'synthetic.admin.token', refresh_token: 'synthetic.admin.refresh', expires_at: 4102444800,
      }));
    });
    await adminGame.route('https://exqwjrdzitoxoneehxwx.supabase.co/**', async route => {
      const url = new URL(route.request().url());
      const respond = (body, contentType = 'application/json') => route.fulfill({ status: 200, contentType, body: typeof body === 'string' ? body : JSON.stringify(body) });
      if (url.pathname === '/auth/v1/user') return respond({ id: 'synthetic-admin' });
      if (url.pathname === '/rest/v1/valloi_members') return respond([{ user_id: 'synthetic-admin', role: 'admin' }]);
      if (url.pathname === '/rest/v1/rpc/valloi_server_day') return respond(4);
      if (url.pathname === '/rest/v1/valloi_surprises') return respond([
        { id: 'admin-puzzle', recipient_id: 'synthetic-player', day: 4, kind: 'photo', title: 'Puzzle privé publié', content: { use: 'puzzle', path: 'media/synthetic.webp' }, reveal_at: '2026-12-04T00:00:00+01:00', published: true },
        { id: 'admin-memory', recipient_id: 'synthetic-player', day: 4, kind: 'letter', title: 'Souvenir publié', content: { text: 'Souvenir autorisé', use: 'letter' }, reveal_at: '2026-12-04T00:00:00+01:00', published: true },
        { id: 'admin-draft', recipient_id: 'synthetic-player', day: 4, kind: 'letter', title: 'Brouillon secret', content: { text: 'NE PAS AFFICHER', use: 'letter' }, reveal_at: '2026-12-04T00:00:00+01:00', published: false },
        { id: 'admin-future', recipient_id: 'synthetic-player', day: 4, kind: 'letter', title: 'Souvenir futur', content: { text: 'PAS ENCORE', use: 'letter' }, reveal_at: '2026-12-25T00:00:00+01:00', published: true },
      ]);
      if (url.pathname.includes('/storage/v1/object/authenticated/')) {
        assert.match(route.request().headers().authorization || '', /Bearer synthetic\.admin\.token/, 'admin reads the private object with the admin session');
        adminPhotoDownloads++;
        return respond('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="640"><rect width="360" height="640" fill="#8ac"/></svg>', 'image/svg+xml');
      }
      if (url.pathname === '/rest/v1/valloi_settings' || url.pathname === '/rest/v1/valloi_calendar') return respond([]);
      return respond([]);
    });
    await adminGame.goto(base, { waitUntil: 'load' });
    await adminGame.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
    await adminGame.waitForFunction(() => !document.querySelector('#play')?.hidden, null, { timeout: 10000 });
    assert.equal(new URL(adminGame.url()).searchParams.get('personnel'), '1', 'admin session without a route marker is automatically recognized');
    const adminBeforePuzzle = await adminGame.evaluate(() => JSON.parse(localStorage.getItem('valloi.personal.save.v1')));
    assert.equal(adminBeforePuzzle.profile.name, 'Amaury synthétique', 'Amaury personal profile is loaded from its own save slot');
    await adminGame.locator('#play [data-menu="calendar"]').click();
    await adminGame.locator('.calendar-grid .day').nth(3).click();
    await adminGame.getByRole('button', { name: /Facile · 3 × 3/ }).waitFor({ state: 'visible', timeout: 10000 });
    await adminGame.getByRole('button', { name: /Facile · 3 × 3/ }).click();
    assert.equal(await adminGame.locator('#panel-content .puzzle-board button').count(), 9, 'admin can open the real day 4 private-photo puzzle');
    await adminGame.getByRole('button', { name: 'Quitter' }).click();
    assert.ok(adminPhotoDownloads > 0, 'admin photo is downloaded via authenticated private storage');
    const adminAfterPuzzle = await adminGame.evaluate(() => JSON.parse(localStorage.getItem('valloi.personal.save.v1')));
    assert.equal(adminAfterPuzzle.coins, adminBeforePuzzle.coins, 'admin puzzle access leaves Cœurs unchanged');
    assert.equal(adminAfterPuzzle.day4Best, adminBeforePuzzle.day4Best, 'admin puzzle access leaves rewards and progress unchanged');
    assert.equal(adminAfterPuzzle.profile.name, adminBeforePuzzle.profile.name, 'admin puzzle access preserves Amaury character identity');
    await adminGame.locator('#play [data-menu="album"]').click();
    await adminGame.getByText('Souvenir publié', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(await adminGame.getByText('Brouillon secret', { exact: true }).count(), 0, 'admin album does not expose unpublished drafts');
    assert.equal(await adminGame.getByText('Souvenir futur', { exact: true }).count(), 0, 'admin album does not expose future-revealed memories');
    await adminGame.close();

    const noPlayer = await browser.newPage({ viewport: { width: 390, height: 844 } });
    noPlayer.on('pageerror', error => errors.push(`day 4 no player: ${error.message}`));
    await noPlayer.addInitScript(() => localStorage.setItem('valloi.save.v1', JSON.stringify({
      version: 1, profile: { name: 'QA sans compte' }, coins: 12, stars: 0, found: [],
    })));
    await noPlayer.goto(base, { waitUntil: 'load' });
    await noPlayer.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
    await noPlayer.locator('#continue').click();
    await noPlayer.locator('#play [data-menu="calendar"]').click();
    await noPlayer.locator('.calendar-grid .day').nth(3).click();
    await noPlayer.getByText('Connecte-toi à ton compte Valloi autorisé pour ouvrir ce souvenir privé.', { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(await noPlayer.locator('#panel-content .puzzle-board').count(), 0, 'live game never substitutes neutral artwork when private photo access is missing');
    await noPlayer.close();

    assert.deepEqual(errors, [], `browser reported errors: ${errors.join(' | ')}`);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
