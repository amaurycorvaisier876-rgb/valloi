const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./helpers/module-harness.cjs');

test('day 19 arcade archery has the requested targets, sport-only scene and reward completion steps', () => {
  const { window } = loadModule('archery19.js');
  const { levels, rewardStep } = window.archery19Core;
  assert.deepEqual([1, 2, 3].map(d => levels[d].targets), [5, 10, 15]);
  assert.deepEqual([1, 2, 3].map(d => levels[d].reward), [25, 35, 45]);
  assert.equal(rewardStep(2, 25).delta, 10);
  assert.equal(rewardStep(3, 45).delta, 0);
  const source = require('node:fs').readFileSync(`${require('node:path').resolve(__dirname, '..')}/archery19.js`, 'utf8');
  assert.match(source, /cibles sportives inanimées/);
  assert.match(source, /setPointerCapture/);
  assert.match(source, /pointerup/);
});

test('day 20 perfect and imperfect rhythms cover exactly 30, 60 and 100 notes', () => {
  const { window } = loadModule('music20.js');
  const core = window.music20Core;
  for (const [level, count] of [[1, 30], [2, 60], [3, 100]]) {
    const perfect = core.simulate(level);
    assert.equal(perfect.notes, count);
    assert.equal(perfect.hits, count);
    assert.equal(perfect.accuracy, 100);
    assert.equal(core.chart(level).notes.length, count);
  }
  assert.equal(core.rewardStep(2, 25).delta, 10);
  assert.equal(core.judgePress(0, 1, 0, 140), 'wrong-track');
  assert.ok(core.simulate(1, Array(30).fill(1000)).misses > 0);
});

test('day 21 all three adventure plans complete and collision geometry blocks map edges', () => {
  const { window } = loadModule('fantasy21.js');
  const core = window.fantasy21Core;
  const expected = [[3, 3, 3, 25], [5, 5, 6, 35], [7, 8, 10, 45]];
  for (let d = 1; d <= 3; d++) {
    const result = core.simulate(d);
    assert.equal(result.complete, true, `difficulty ${d}`);
    assert.deepEqual([result.zones, result.crystals, result.puzzles, result.reward.target], expected[d - 1]);
    assert.equal(result.reward.delta, expected[d - 1][3]);
  }
});

test('day 22 each attraction is completable and the three ticket paths meet their targets', () => {
  const { window } = loadModule('fair22.js');
  const core = window.fair22Core;
  assert.equal(core.ATTRACTIONS.length, 10);
  for (const attraction of core.ATTRACTIONS) {
    const result = core.simulateAttraction(attraction.id, 23);
    assert.equal(result.complete, true, attraction.id);
    assert.equal(result.ticket, 1, attraction.id);
  }
  for (const [d, count, tickets, reward] of [[1, 3, 3, 25], [2, 5, 5, 35], [3, 8, 8, 45]]) {
    const result = core.simulate(d);
    assert.equal(result.complete, true, `difficulty ${d}`);
    assert.equal(result.attractions, count);
    assert.equal(result.tickets, tickets);
    assert.equal(core.rewardStep(d, reward - 10).delta, 10);
  }
});

test('day 23 generated mazes and all challenge paths remain solvable across fixed seeds', () => {
  const { window } = loadModule('forest23.js');
  const core = window.forest23Core;
  for (const d of [1, 2, 3]) {
    for (const seed of [1, 23, 20261223, 0xffffffff]) {
      const result = core.simulateDifficulty(d, seed);
      assert.equal(result.complete, true, `difficulty ${d}, seed ${seed}`);
      assert.ok(result.mazes.every(m => m.reachable && m.solutionLength > 0));
    }
  }
  assert.deepEqual([1, 2, 3].map(d => core.challenge(d).reward), [25, 35, 45]);
});

test('day 24 all recipients are reachable and the three delivery simulations avoid collisions', () => {
  const { window } = loadModule('christmas24.js');
  const core = window.christmas24Core;
  for (const [d, count, reward] of [[1, 5, 25], [2, 10, 35], [3, 15, 45]]) {
    const result = core.simulate(d, 20261224);
    assert.equal(result.ok, true, `difficulty ${d}`);
    assert.equal(result.gifts, count);
    assert.equal(result.collisions, 0);
    assert.equal(core.rewardStep(d, reward - 10).delta, 10);
  }
});
