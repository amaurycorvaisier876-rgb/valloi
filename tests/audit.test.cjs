const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { repo, loadModule } = require('./helpers/module-harness.cjs');

const html = fs.readFileSync(`${repo}/index.html`, 'utf8');

function extractFunction(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} exists`);
  const open = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = open; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`Could not extract ${name}`);
}

test('all inline scripts parse and every referenced local JavaScript module exists', () => {
  for (const [i, source] of [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].entries()) {
    if (source[1].trim()) assert.doesNotThrow(() => new vm.Script(source[1]), `inline script ${i + 1}`);
  }
  const paths = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(paths).size, paths.length, 'script tags are unique');
  for (const src of paths) {
    const pathname = src.split('?')[0];
    assert.ok(!/^https?:/.test(pathname), `unexpected remote script ${src}`);
    assert.ok(fs.existsSync(`${repo}/${pathname}`), `missing script ${pathname}`);
  }
  for (const day of [19, 20, 21, 22, 23, 24, 25]) {
    assert.ok(paths.some(src => src.startsWith(({19:'archery19',20:'music20',21:'fantasy21',22:'fair22',23:'forest23',24:'christmas24',25:'finale25'})[day] + '.js?')),
      `day ${day} module is loaded by the game`);
  }
  assert.match(html, /class="version">V 0\.27\.0 · ENFIN RÉUNIS/);
  assert.match(html, /version 0\.27\.0/);
  assert.match(html, /mode19\.js\?v=0270/);
  assert.match(html, /archery19\.js\?v=0270/);
  assert.match(fs.readFileSync(`${repo}/admin/index.html`, 'utf8'), /Administration · 0\.27\.0/);
});

test('day 4 puzzle geometry preserves the full source image in 3x3, 4x4 and 5x5 grids', () => {
  const context = { Math };
  vm.createContext(context);
  vm.runInContext(extractFunction(html, 'puzzlePieceRect') + '\n' + extractFunction(html, 'puzzleBoardSize'), context);
  const width = 1152, height = 2048;
  for (const n of [3, 4, 5]) {
    const rects = Array.from({ length: n * n }, (_, tile) => context.puzzlePieceRect(width, height, n, tile));
    assert.equal(rects.length, n * n);
    assert.ok(Math.abs(rects.reduce((sum, r) => sum + r.sw * r.sh, 0) - width * height) < 1e-6);
    for (const r of rects) {
      assert.ok(r.sx >= 0 && r.sy >= 0 && r.sx + r.sw <= width && r.sy + r.sh <= height);
      assert.ok(Math.abs(r.sw / r.sh - width / height) < 1e-12);
    }
    const board = context.puzzleBoardSize(width, height, 320, 430);
    assert.ok(board.width <= 320 && board.height <= 430);
    assert.ok(Math.abs(board.width / board.height - width / height) < 1e-12);
  }
  assert.match(html, /c\.width=width;c\.height=height;let g=c\.getContext\('2d'\);g\.drawImage\(img,0,0,width,height\)/);
  assert.match(html, /PUZZLE_REWARDS=\[0,25,35,45\]/);
});

test('day 4 rewards remain cumulative and unique across difficulties', () => {
  const context = { PUZZLE_REWARDS: [0, 25, 35, 45], countStars: s => { s.stars = Number(s.day4Best > 0); } };
  vm.createContext(context);
  vm.runInContext(extractFunction(html, 'puzzleReward'), context);
  const save = { coins: 10, day4Best: 0, stars: 0 };
  assert.equal(context.puzzleReward(save, 1), 25);
  assert.equal(context.puzzleReward(save, 1), 0);
  assert.equal(context.puzzleReward(save, 2), 10);
  assert.equal(context.puzzleReward(save, 3), 10);
  assert.equal(save.coins, 55);
  assert.equal(save.day4Best, 3);
  assert.equal(save.stars, 1);
});

test('calendar unlock uses Europe/Paris wall time at both sides of local midnight', () => {
  const availableDay = extractFunction(html, 'availableDay');
  const context = { LAB_MODE: false, testAuthorized: false, serverDay: null, Intl };
  vm.createContext(context);
  vm.runInContext(availableDay, context);
  const day = context.availableDay;
  assert.equal(day(new Date('2026-12-18T22:59:00Z')), 18);
  assert.equal(day(new Date('2026-12-18T23:00:00Z')), 19);
  assert.equal(day(new Date('2026-12-24T22:59:00Z')), 24);
  assert.equal(day(new Date('2026-12-24T23:00:00Z')), 25);
  assert.equal(day(new Date('2026-11-30T22:59:00Z')), 0);
});

test('version 0.19 wardrobe has 100 catalog entries and renders all four directions', () => {
  const { window } = loadModule('mode19.js');
  const core = window.mode19Core;
  const catalog = core.catalog();
  assert.equal(catalog.length, 100);
  assert.equal(new Set(catalog.map(x => x.id)).size, 100);
  const calls = [];
  const ctx = new Proxy({}, { get: (_, key) => (...args) => calls.push([key, ...args]) });
  let width = 180, height = 240, resizes = 0;
  const canvas = {
    get width() { return width; }, set width(value) { width = value; resizes++; },
    get height() { return height; }, set height(value) { height = value; resizes++; },
    getContext: () => ctx,
  };
  for (const direction of [0, 1, 2, 3]) {
    const before = calls.length;
    assert.doesNotThrow(() => core.draw(canvas, { top: catalog[0].id, bottom: catalog[10].id, shoes: catalog[70].id }, direction));
    assert.ok(calls.length - before > 20, `direction ${direction} drew the garment and character`);
  }
  assert.equal(canvas.width, 180);
  assert.equal(canvas.height, 240);
  assert.equal(resizes, 0, 'steady-state drawing does not reset the canvas');
  const source = fs.readFileSync(`${repo}/mode19.js`, 'utf8');
  assert.match(source, /prefs\?\.animations!==false/);
  assert.match(source, /document\.hidden/);
});

test('private character and personal media remain opt-in and are not shipped in the public tree', () => {
  const backend = fs.readFileSync(`${repo}/backend.js`, 'utf8');
  const runtime = fs.readFileSync(`${repo}/runtime.js`, 'utf8');
  assert.match(backend, /credentials:'omit'/);
  assert.match(backend, /valloi-private/);
  assert.doesNotMatch(backend, /service_role|SUPABASE_SERVICE_ROLE_KEY/i);
  assert.match(runtime, /p\.enabled===true/);
  assert.match(runtime, /!PERSONAL_MODE/);
  assert.match(fs.readFileSync(`${repo}/admin/index.html`, 'utf8'), /content="default-src 'self'/);
  for (const file of fs.readdirSync(repo)) {
    assert.ok(!/\.(mp3|wav|mp4|mov|webm)$/i.test(file), `personal media is not bundled: ${file}`);
  }
});
