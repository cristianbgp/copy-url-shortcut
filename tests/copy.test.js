import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCopier } from '../extension/clipboard.js';

// These tests isolate Chrome's external APIs; the copy pipeline itself is real.
function browser({ clipboardFails = false, injectionFails = false } = {}) {
  const state = { clipboard: 'previous clipboard', documents: 0, messages: [], badges: [], feedback: [] };
  let exists = false;
  const api = {
    runtime: {
      getURL: (path) => `chrome-extension://test/${path}`,
      getContexts: async () => exists ? [{}] : [],
      sendMessage: async (message) => {
        state.messages.push(message);
        if (clipboardFails) return { ok: false, error: 'Copy was rejected.' };
        state.clipboard = message.text;
        return { ok: true };
      },
    },
    offscreen: {
      createDocument: async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        assert.equal(exists, false, 'Chrome allows only one offscreen document');
        exists = true;
        state.documents++;
      },
    },
    tabs: { query: async () => [{ id: 7, url: 'https://example.test/from-command?q=1#part' }] },
    scripting: {
      executeScript: async (options) => {
        if (injectionFails) throw new Error('Cannot access a chrome:// URL');
        state.feedback.push(options);
      },
    },
    action: {
      setBadgeText: async (value) => { state.badges.push(value); },
      setBadgeBackgroundColor: async () => {},
      setTitle: async () => {},
    },
  };
  return { api, state };
}

test('preserves query parameters, duplicate keys, percent encoding, and fragments verbatim', async () => {
  const { api, state } = browser();
  const result = await createCopier(api)({ id: 1, url: 'https://example.test/a%20b?utm_source=arc&x=1&x=2&next=%2Fhome#section%202' });
  assert.equal(result.ok, true);
  assert.equal(state.clipboard, 'https://example.test/a%20b?utm_source=arc&x=1&x=2&next=%2Fhome#section%202');
  assert.deepEqual(state.feedback[0].args, ['Copied Current URL', true]);
  assert.equal(state.badges.at(-1).text, '✓');
});

test('keyboard action copies the active tab instead of a cached URL', async () => {
  const { api, state } = browser();
  await createCopier(api)();
  assert.equal(state.clipboard, 'https://example.test/from-command?q=1#part');
});

test('missing or empty URL leaves the clipboard untouched and reports failure', async () => {
  for (const tab of [{ id: 2 }, { id: 2, url: '' }]) {
    const { api, state } = browser();
    assert.equal((await createCopier(api)(tab)).ok, false);
    assert.equal(state.clipboard, 'previous clipboard');
    assert.equal(state.documents, 0);
    assert.equal(state.badges.at(-1).text, '!');
    assert.equal(state.feedback[0].args[1], false);
  }
});

test('clipboard rejection shows failure and never shows success', async () => {
  const { api, state } = browser({ clipboardFails: true });
  assert.equal((await createCopier(api)({ id: 1, url: 'https://example.test/' })).ok, false);
  assert.equal(state.clipboard, 'previous clipboard');
  assert.equal(state.badges.at(-1).text, '!');
  assert.equal(state.feedback[0].args[1], false);
});

test('a missing offscreen response is a failure, not a successful copy', async () => {
  const { api, state } = browser();
  api.runtime.sendMessage = async () => undefined;
  assert.equal((await createCopier(api)({ id: 1, url: 'https://example.test/' })).ok, false);
  assert.equal(state.badges.at(-1).text, '!');
});

test('restricted-page feedback failure does not invalidate a completed copy', async () => {
  const { api, state } = browser({ injectionFails: true });
  assert.equal((await createCopier(api)({ id: 3, url: 'chrome://extensions/' })).ok, true);
  assert.equal(state.clipboard, 'chrome://extensions/');
  assert.equal(state.badges.at(-1).text, '✓');
});

test('rapid actions reuse one offscreen document and leave the latest URL on the clipboard', async () => {
  const { api, state } = browser();
  const copy = createCopier(api);
  const result = await Promise.all([
    copy({ id: 1, url: 'https://example.test/first' }),
    copy({ id: 1, url: 'https://example.test/second?q=2#last' }),
  ]);
  assert.ok(result.every((value) => value.ok));
  assert.equal(state.documents, 1);
  assert.equal(state.clipboard, 'https://example.test/second?q=2#last');
});

test('offscreen creation failure reports failure and allows the next attempt to retry', async () => {
  const { api, state } = browser();
  const createDocument = api.offscreen.createDocument;
  api.offscreen.createDocument = async () => { throw new Error('Cannot create document'); };
  const copy = createCopier(api);
  assert.equal((await copy({ id: 1, url: 'https://example.test/first' })).ok, false);
  api.offscreen.createDocument = createDocument;
  assert.equal((await copy({ id: 1, url: 'https://example.test/retry' })).ok, true);
  assert.equal(state.clipboard, 'https://example.test/retry');
});

test('tab-query rejection is reported without an unhandled promise rejection', async () => {
  const { api, state } = browser();
  api.tabs.query = async () => { throw new Error('No active browser window'); };
  assert.equal((await createCopier(api)()).ok, false);
  assert.equal(state.clipboard, 'previous clipboard');
  assert.equal(state.badges.at(-1).text, '!');
});

test('an older feedback timer cannot clear a newer copy confirmation', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { api, state } = browser();
  api.runtime.getContexts = async () => [{}];
  const copy = createCopier(api);
  await copy({ id: 1, url: 'https://example.test/first' });
  t.mock.timers.tick(1000);
  await copy({ id: 1, url: 'https://example.test/second' });
  t.mock.timers.tick(800);
  assert.equal(state.badges.at(-1).text, '✓');
  t.mock.timers.tick(1000);
  assert.equal(state.badges.at(-1).text, '');
});
