const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.resolve(__dirname, '../backend.js'), 'utf8');

class Storage {
  #data = new Map();
  getItem(key) { return this.#data.get(key) ?? null; }
  setItem(key, value) { this.#data.set(key, String(value)); }
  removeItem(key) { this.#data.delete(key); }
  keys() { return [...this.#data.keys()]; }
}

function client(serverDay = 24) {
  const users = {
    'synthetic-admin': { id: '00000000-0000-4000-8000-000000000001', role: 'admin' },
    'synthetic-player': { id: '00000000-0000-4000-8000-000000000002', role: 'player' },
    'synthetic-outsider': { id: '00000000-0000-4000-8000-000000000003', role: null },
  };
  const tokens = new Map();
  const calls = [];
  let tokenIndex = 0;
  const response = (status, payload) => ({
    ok: status >= 200 && status < 300, status,
    async json() { return payload; },
    async text() { return payload == null ? '' : JSON.stringify(payload); },
    async blob() { return new Blob(); },
  });
  const fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    const path = new URL(url).pathname;
    if (path === '/auth/v1/token') {
      const email = options.body && JSON.parse(options.body).email;
      const user = users[email];
      if (!user) return response(400, { message: 'invalid login credentials' });
      const token = `synthetic-token-${++tokenIndex}`;
      tokens.set(token, user);
      return response(200, { access_token: token, refresh_token: `refresh-${tokenIndex}`, expires_at: Math.floor(Date.now() / 1000) + 3600 });
    }
    if (path === '/auth/v1/user') {
      const token = (options.headers?.Authorization || '').replace('Bearer ', '');
      const user = tokens.get(token);
      return user ? response(200, { id: user.id }) : response(401, { message: 'invalid token' });
    }
    if (path === '/rest/v1/valloi_members') {
      const token = (options.headers?.Authorization || '').replace('Bearer ', '');
      const user = tokens.get(token);
      return user?.role ? response(200, [{ user_id: user.id, role: user.role }]) : response(200, []);
    }
    if (path === '/rest/v1/rpc/valloi_server_day') return response(200, serverDay);
    if (path === '/auth/v1/logout') return response(204, null);
    return response(404, { message: 'unexpected synthetic route' });
  };
  const localStorage = new Storage(), sessionStorage = new Storage();
  const window = {};
  const context = { window, fetch, localStorage, sessionStorage, navigator: {}, Blob, crypto: require('node:crypto').webcrypto, URL, Date, Math, atob };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'backend.js' });
  return { api: window.ValloiBackend, calls, localStorage, sessionStorage };
}

test('synthetic admin and player sessions stay in separate role slots', async () => {
  const { api, calls, localStorage, sessionStorage } = client();
  const admin = await api.loginPrivate('synthetic-admin', 'synthetic-only', false);
  const player = await api.loginPrivate('synthetic-player', 'synthetic-only', true);
  assert.equal(admin.role, 'admin');
  assert.equal(player.role, 'player');
  assert.equal(api.session('admin').access_token, 'synthetic-token-1');
  assert.equal(api.session('player').access_token, 'synthetic-token-2');
  assert.ok(sessionStorage.keys().includes('valloi.admin.session.v2'));
  assert.ok(localStorage.keys().includes('valloi.player.session.v2'));
  assert.equal((await api.verify('admin')).id, '00000000-0000-4000-8000-000000000001');
  assert.equal((await api.verify('player')).id, '00000000-0000-4000-8000-000000000002');
  assert.ok(calls.every(call => call.options.credentials === 'omit'));
  assert.ok(calls.every(call => !String(call.options.headers?.Authorization || '').includes('service_role')));
});

test('an unassigned synthetic user is rejected and its credentials are not retained', async () => {
  const { api, localStorage, sessionStorage, calls } = client();
  await assert.rejects(api.loginPrivate('synthetic-outsider', 'synthetic-only'), /pas autorisé/i);
  assert.equal(api.session('admin'), null);
  assert.equal(api.session('player'), null);
  assert.deepEqual(localStorage.keys(), []);
  assert.deepEqual(sessionStorage.keys(), []);
  assert.ok(calls.some(call => new URL(call.url).pathname === '/auth/v1/logout'));
});

test('server calendar values are range checked', async () => {
  const ok = client(25);
  await ok.api.loginPrivate('synthetic-player', 'synthetic-only');
  assert.equal(await ok.api.serverDay('player'), 25);
  const invalid = client(26);
  await invalid.api.loginPrivate('synthetic-player', 'synthetic-only');
  await assert.rejects(invalid.api.serverDay('player'), /Date serveur indisponible/);
});
