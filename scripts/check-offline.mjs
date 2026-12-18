import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const scope = 'https://localhost/kanemichi/';
const listeners = new Map();
const stores = new Map();
const excluded = ['api/ai/chat', '../api/ai', '?mode=demo',
  'https://storage.example.supabase.co/data', 'https://db.example.firebaseio.com/data'];

let offline = false;
let networkCalls = 0;
const fetch = async request => {
  networkCalls++;
  if (offline) throw new Error('offline');
  return 'network:' + request.url;
};
const absolute = path => new URL(path, scope).href;
const caches = {
  async open(key) {
    if (!stores.has(key)) stores.set(key, new Set());
    const store = stores.get(key);
    return { async addAll(paths) { for (const path of paths) store.add(absolute(path)); } };
  },
  async keys() { return [...stores.keys()]; },
  async delete(key) { return stores.delete(key); },
  async match(request) {
    const url = typeof request === 'string' ? absolute(request) : request.url;
    return [...stores.values()].some(store => store.has(url)) ? 'cached:' + url : undefined;
  },
};
const self = {
  addEventListener(name, handler) { listeners.set(name, handler); },
  location: new URL(scope),
  registration: { scope },
  clients: { async claim() {} },
};

const worker = await readFile('dist/sw.js', 'utf8');
const manifest = JSON.parse(await readFile('dist/manifest.webmanifest', 'utf8'));
assert.equal(manifest.name, 'Kanemichi');
assert.equal(manifest.start_url, './');
assert.equal(manifest.scope, './');
assert.equal(manifest.display, 'standalone');
assert.deepEqual(manifest.icons.map(icon => [icon.sizes, icon.purpose]), [
  ['192x192', 'any'], ['512x512', 'any'], ['512x512', 'maskable'],
]);

runInNewContext(worker, { self, caches, URL, fetch });
stores.set('kanemichi-previous', new Set());
stores.set('other-app', new Set());
for (const phase of ['install', 'activate']) {
  let task;
  listeners.get(phase)({ waitUntil(promise) { task = promise; } });
  await task;
}
assert(!stores.has('kanemichi-previous'));
assert(stores.has('other-app'));

function handle(path, mode = 'navigate', method = 'GET') {
  let response;
  listeners.get('fetch')({
    request: { url: absolute(path), mode, method },
    respondWith(promise) { response = promise; },
  });
  return response;
}

assert.equal(await handle('./'), 'network:' + scope);
assert.equal(networkCalls, 1);
for (const path of excluded) assert.equal(handle(path), undefined, path);
assert.equal(handle('./', 'navigate', 'POST'), undefined);
offline = true;
assert.equal(await handle('./'), 'cached:' + scope);
for (const file of await readdir('dist/assets')) {
  const path = './assets/' + file;
  assert.equal(await handle(path, 'cors'), 'cached:' + absolute(path));
}
assert.equal(networkCalls, 2);
console.log('PWA manifest, asset precache, offline navigation and exclusions passed');
