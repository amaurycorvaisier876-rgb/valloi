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

test('Google OAuth uses PKCE and only stores a session for an assigned Valloi role', async () => {
  const localStorage = new Storage(), sessionStorage = new Storage(), calls = [];
  const user = { id: '00000000-0000-4000-8000-000000000002', app_metadata: { providers: ['google'] } };
  const response = (status, payload) => ({
    ok: status >= 200 && status < 300, status,
    async json() { return payload; },
    async text() { return payload == null ? '' : JSON.stringify(payload); },
    async blob() { return new Blob(); },
  });
  const fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    const path = new URL(url).pathname;
    if (path === '/auth/v1/token' && new URL(url).searchParams.get('grant_type') === 'pkce') {
      assert.equal(JSON.parse(options.body).auth_code, 'synthetic-google-code');
      assert.ok(JSON.parse(options.body).code_verifier);
      return response(200, { access_token: 'google-player-token', refresh_token: 'google-refresh-token', expires_in: 3600 });
    }
    if (path === '/auth/v1/user') return response(200, user);
    if (path === '/rest/v1/valloi_members') return response(200, [{ user_id: user.id, role: 'player' }]);
    return response(404, { message: 'unexpected synthetic route' });
  };
  const location = {
    origin: 'https://example.test', pathname: '/valloi/', href: 'https://example.test/valloi/?connexion=1',
    assign(value) { this.href = value; },
  };
  const window = {};
  const context = { window, fetch, localStorage, sessionStorage, navigator: {}, Blob, crypto: require('node:crypto').webcrypto, URL, Date, Math, atob, btoa, TextEncoder, location };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'backend.js' });

  await window.ValloiBackend.loginGoogle(location.href, true);
  const authorize = new URL(location.href);
  assert.equal(authorize.searchParams.get('provider'), 'google');
  assert.equal(authorize.searchParams.get('code_challenge_method'), 's256');
  assert.ok(authorize.searchParams.get('code_challenge'));
  assert.equal(sessionStorage.keys().includes('valloi.google.pkce.v1'), true);

  location.href = 'https://example.test/valloi/?code=synthetic-google-code';
  const result = await window.ValloiBackend.completeGoogleLogin('synthetic-google-code');
  assert.equal(result.role, 'player');
  assert.equal(window.ValloiBackend.session('player').access_token, 'google-player-token');
  assert.equal(window.ValloiBackend.session('admin'), null);
  assert.equal(sessionStorage.keys().includes('valloi.google.pkce.v1'), false);
  assert.ok(calls.every(call => call.options.credentials === 'omit'));
});

test('Google identity without an assigned role is rejected and discarded', async () => {
  const localStorage = new Storage(), sessionStorage = new Storage();
  const user = { id: '00000000-0000-4000-8000-000000000003', app_metadata: { providers: ['google'] } };
  const calls = [];
  const response = (status, payload) => ({ ok: status >= 200 && status < 300, status, async json() { return payload; }, async text() { return payload == null ? '' : JSON.stringify(payload); }, async blob() { return new Blob(); } });
  const fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    const path = new URL(url).pathname;
    if (path === '/auth/v1/token' && new URL(url).searchParams.get('grant_type') === 'pkce') return response(200, { access_token: 'outsider-token', refresh_token: 'outsider-refresh', expires_in: 3600 });
    if (path === '/auth/v1/user') return response(200, user);
    if (path === '/rest/v1/valloi_members') return response(200, []);
    if (path === '/auth/v1/logout') return response(204, null);
    return response(404, { message: 'unexpected synthetic route' });
  };
  const location = { origin: 'https://example.test', pathname: '/valloi/', href: 'https://example.test/valloi/' };
  const window = {}, context = { window, fetch, localStorage, sessionStorage, navigator: {}, Blob, crypto: require('node:crypto').webcrypto, URL, Date, Math, atob, btoa, TextEncoder, location };
  vm.createContext(context);
  vm.runInContext(source, context, { filename: 'backend.js' });
  sessionStorage.setItem('valloi.google.pkce.v1', JSON.stringify({ verifier: 'synthetic-verifier', remember: true, redirectTo: location.origin + location.pathname, started: Date.now() }));
  await assert.rejects(window.ValloiBackend.completeGoogleLogin('synthetic-code'), /pas partie des deux comptes/i);
  assert.equal(window.ValloiBackend.session('player'), null);
  assert.equal(window.ValloiBackend.session('admin'), null);
  assert.equal(localStorage.keys().length, 0);
  assert.ok(calls.some(call => new URL(call.url).pathname === '/auth/v1/logout'));
});
