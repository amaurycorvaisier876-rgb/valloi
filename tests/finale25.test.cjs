const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const repo = path.resolve(__dirname, '..');
const finaleSource = fs.readFileSync(path.join(repo, 'finale25.js'), 'utf8');
const indexSource = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');

function loadCore() {
  const listeners = new Map();
  const context = {
    console,
    URL,
    state: {},
    LAB_MODE: false,
    testAuthorized: false,
    PERSONAL_MODE: false,
    personalAuthorized: true,
    availableDay: () => 25,
    document: {
      getElementById: () => null,
      createElement: tag => ({ tagName: tag.toUpperCase(), id: '', textContent: '' }),
      head: { append() {} },
    },
    window: { addEventListener(name, callback) { listeners.set(name, callback); }, fire(name) { listeners.get(name)?.(); } },
    commitLife() {},
    addItem(target, id) { target.items ||= []; target.items.push(id); },
    normalizeLook(look) { return { ...look }; },
    countStars(target) {
      target.stars = Math.min(25, (target.previousStars || 0) + (target.day25Star === 1 ? 1 : 0));
      if (context.window.final25Core) context.window.final25Core.checkFullReward(target);
    },
  };
  vm.createContext(context);
  vm.runInContext(finaleSource, context, { filename: 'finale25.js' });
  return context;
}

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

test('published page cache-busts the corrected finale module', () => {
  assert.match(indexSource, /src=\"finale25\.js\?v=0261\"/);
});

test('all three deterministic maze seeds are bounded and fully solvable', () => {
  const core = loadCore().window.final25Core;
  for (const seed of [20261225, 20261527, 20261934, 1, 0xffffffff, 42, 20261225 + 6 * 97]) {
    const maze = core.maze(seed);
    const dist = core.distances(maze.a, maze.start);
    assert.equal(dist[maze.goal.join(',')] !== undefined, true, `seed ${seed} reaches its goal`);
    assert.equal(maze.a[maze.start[1]][maze.start[0]], 0);
    assert.equal(maze.a[maze.goal[1]][maze.goal[0]], 0);
    assert.ok(Object.keys(dist).length >= 30, `seed ${seed} has explorable paths`);
    assert.ok(maze.a.flat().some(cell => cell === 1), `seed ${seed} has walls`);
  }
});

test('completion rewards, experience, items, star and all-stars bonus are idempotent', () => {
  const core = loadCore().window.final25Core;
  const player = {
    coins: 7, xp: 2, stars: 23, previousStars: 23,
    inv: {}, outfits: [], profile: { name: 'Personnage synthétique' },
    day25Awarded: false, day25Gifted: false, day25XpAwarded: false,
  };
  core.finishDay(player);
  assert.equal(player.coins, 107);
  assert.equal(player.xp, 52);
  assert.equal(player.day25Star, 1);
  assert.equal(player.day25Complete, true);
  assert.equal(player.day25FullAwarded, undefined);
  assert.deepEqual(player.items, ['christmasTrophy', 'christmasFinalDecor', 'christmasFinalOutfit']);
  assert.equal(player.outfits.length, 1);
  player.previousStars = 24;
  const ctx = loadCore();
  ctx.countStars(player);
  assert.equal(player.stars, 25);
  assert.equal(player.day25FullAwarded, true);
  assert.equal(player.coins, 157);
  assert.equal(core.checkFullReward(player), false);
  core.finishDay(player);
  assert.equal(player.coins, 157);
  assert.equal(player.xp, 52);
  assert.equal(player.items.filter(id => id === 'christmasTrophy').length, 1);
});


test('closing or pausing repeatedly stops finale timers without throwing', () => {
  const ctx = loadCore();
  assert.doesNotThrow(() => ctx.window.final25Stop());
  assert.doesNotThrow(() => ctx.window.final25Stop());
  assert.doesNotThrow(() => ctx.window.fire('pagehide'));
  assert.doesNotThrow(() => ctx.window.fire('beforeunload'));
});

test('private finale rows require published state, supported use and server reveal time', () => {
  const core = loadCore().window.final25Core;
  const rows = [
    { recipient_id: 'p1', day: 25, published: false, reveal_at: core.RELEASE, content: { use: 'finale25' } },
    { recipient_id: 'p1', day: 25, published: true, reveal_at: '2026-12-26T00:00:00+01:00', content: { use: 'finale25' } },
    { recipient_id: 'p1', day: 25, published: true, reveal_at: core.RELEASE, content: { use: 'finale25' } },
    { recipient_id: 'p1', day: 25, published: true, reveal_at: core.RELEASE, content: { use: 'finale25_config' } },
    { recipient_id: 'p1', day: 25, published: true, reveal_at: core.RELEASE, content: { use: 'letter' } },
    { recipient_id: 'other', day: 25, published: true, reveal_at: core.RELEASE, content: { use: 'finale25' } },
    { recipient_id: 'p1', day: 24, published: true, reveal_at: core.RELEASE, content: { use: 'finale25' } },
    { recipient_id: 'p1', day: 25, published: true, reveal_at: 'invalid', content: { use: 'finale25' } },
  ];
  const visible = core.sanitizeRows(rows, Date.parse(core.RELEASE), 'p1');
  assert.deepEqual(visible.map(row => row.content.use), ['finale25', 'finale25_config']);
});

test('calendar gate stays closed on Dec 24 and opens only when game server day is 25', () => {
  const ctx = loadCore();
  ctx.state = {};
  ctx.availableDay = () => 24;
  assert.equal(ctx.window.final25Core.canLoad.gate(), false);
  ctx.availableDay = () => 25;
  assert.equal(ctx.window.final25Core.canLoad.gate(), true);
});

test('0.25 synthetic save migration preserves existing progression and initializes finale state', () => {
  const migration = extractFunction(indexSource, 'migrateLife');
  const defaults = {
    coins: 50, found: [], replayFound: [], inv: {}, quick: Array(8).fill(null),
    furniture: { bed: [120, 94] }, quests: {},
    profile: { name: 'Personnage synthétique', skin: '#e4b496', hair: '#6d453a', coat: '#782f40' },
    skills: {}, day24: { run: null, records: {}, history: [] }, forest23: { unlocked: true },
    fair22: {}, magic22: {}, fantasy21: {}, magic21: {}, day20Music: {}, sport19: {},
    finale25: { chapter: 0, complete: false, seen: [], visited: [], memorySeen: [], photo: false, world: { x: 1, y: 1, seed: 20261225 }, reading: 0 },
  };
  const noOp = () => {};
  const ctx = {
    lifeDefaults: () => structuredClone(defaults),
    runtimeInt: (n, min, max, fallback) => Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback,
    normalizeLook: look => look,
    countStars: noOp,
    life07Migrate: noOp, life08Migrate: noOp, life09Migrate: noOp, loveMigrate: noOp,
    memoryMigrate: noOp, decor10Migrate: noOp, inv11Migrate: noOp, v12Migrate: noOp,
    ext12Migrate: noOp, m13Migrate: noOp, q14Migrate: noOp, c15Migrate: noOp,
    s16Migrate: noOp, c17Migrate: noOp, m18Migrate: noOp,
  };
  vm.createContext(ctx);
  vm.runInContext(migration, ctx);
  const old = {
    profile: { name: 'Sauvegarde antérieure', skin: '#e4b496', hair: '#6d453a', coat: '#782f40' },
    coins: 63, stars: 18, found: [0, 2], replayFound: [], inv: { pomme: 2 }, quick: Array(8).fill(null),
    furniture: { bed: [130, 100] }, quests: {}, day24: { run: { checkpoint: 3 } },
    forest23: { unlocked: true, progress: 'kept' }, customPrivateField: 'kept',
  };
  const migrated = ctx.migrateLife(old);
  assert.equal(migrated.profile.name, 'Sauvegarde antérieure');
  assert.equal(migrated.coins, 63);
  assert.equal(migrated.stars, 18);
  assert.deepEqual(Array.from(migrated.found), [0, 2]);
  assert.equal(migrated.inv.pomme, 2);
  assert.equal(JSON.stringify(migrated.day24), JSON.stringify({ run: { checkpoint: 3 } }));
  assert.equal(JSON.stringify(migrated.forest23), JSON.stringify({ unlocked: true, progress: 'kept' }));
  assert.equal(migrated.customPrivateField, 'kept');
  assert.equal(migrated.day25Star, 0);
  assert.equal(migrated.finale25.chapter, 0);
});
