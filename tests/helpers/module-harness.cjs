const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const repo = path.resolve(__dirname, '../..');

function loadModule(file, overrides = {}) {
  const listeners = new Map();
  const document = {
    createElement(tag) {
      return {
        tagName: String(tag).toUpperCase(), style: {}, dataset: {}, children: [],
        classList: { add() {}, remove() {} }, append() {}, appendChild() {},
        addEventListener() {}, removeEventListener() {}, setAttribute() {},
        getContext() { return {}; },
      };
    },
    getElementById() { return null; },
    head: { append() {} }, addEventListener() {}, removeEventListener() {},
  };
  const window = {
    addEventListener(name, callback) { listeners.set(name, callback); },
    removeEventListener(name) { listeners.delete(name); },
  };
  const context = {
    window, document, console, URL, Date, Math, Intl, structuredClone,
    performance: { now: () => 0 }, requestAnimationFrame: () => 1,
    cancelAnimationFrame() {}, setTimeout, clearTimeout,
    navigator: {}, state: { coins: 0, stars: 0, skills: {} },
    config: () => ({}), availableDay: () => 25, commitLife() {}, save() {},
    countStars() {}, skillGain() {}, addItem() {}, prefs: {}, panel() {},
    toast() {}, closePanel() {}, calendar() {},
    ...overrides,
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(repo, file), 'utf8'), context, { filename: file });
  return { context, window, listeners };
}

module.exports = { repo, loadModule };
