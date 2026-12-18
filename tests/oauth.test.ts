import assert from 'node:assert/strict';
import { test } from 'node:test';
import { displayName, signInWith } from '../src/lib/supabase';

test('OAuth sends the selected provider and a redirect without query or hash', async t => {
  const originalLocation = Object.getOwnPropertyDescriptor(globalThis, 'location');
  Object.defineProperty(globalThis, 'location', {
    configurable: true,
    value: new URL('https://example.test/kanemichi/?source=menu#account'),
  });
  t.after(() => {
    if (originalLocation) Object.defineProperty(globalThis, 'location', originalLocation);
    else Reflect.deleteProperty(globalThis, 'location');
  });

  const signInWithOAuth = t.mock.fn(async () => ({
    data: { provider: 'google' as const, url: 'https://example.test/authorize' },
    error: null,
  }));
  const client = { auth: { signInWithOAuth } };

  await signInWith('google', client);
  await signInWith('github', client);
  assert.deepEqual(signInWithOAuth.mock.calls.map(call => call.arguments), [
    [{ provider: 'google', options: { redirectTo: 'https://example.test/kanemichi/' } }],
    [{ provider: 'github', options: { redirectTo: 'https://example.test/kanemichi/' } }],
  ]);
});

test('display name prefers full_name, name, user_name, then email prefix', () => {
  const email = 'account@example.test';
  assert.equal(displayName({ email, user_metadata: { full_name: ' Full Name ', name: 'Name', user_name: 'handle' } }), 'Full Name');
  assert.equal(displayName({ email, user_metadata: { full_name: '  ', name: 'Name', user_name: 'handle' } }), 'Name');
  assert.equal(displayName({ email, user_metadata: { name: 42, user_name: 'handle' } }), 'handle');
  assert.equal(displayName({ email }), 'account');
  assert.equal(displayName({}), 'ログイン中');
});
