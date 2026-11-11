import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Optional development tool, never shipped in the extension.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const extension = fileURLToPath(new URL('../extension/', import.meta.url));
const artifacts = new URL('../work/', import.meta.url);
await mkdir(artifacts, { recursive: true });
const [demoPage, demoIcon] = await Promise.all([
  readFile(new URL('./fixtures/demo.html', import.meta.url)),
  readFile(new URL('../extension/icons/icon-48.png', import.meta.url)),
]);
const server = createServer((request, response) => {
  if (request.url === '/extension-icon.png') {
    response.setHeader('Content-Type', 'image/png');
    response.end(demoIcon);
    return;
  }
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.end(demoPage);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

let context;
try {
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
    headless: true,
    viewport: { width: 1280, height: 800 },
    args: ['--enable-unsafe-extension-debugging', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
  context.setDefaultTimeout(8000);
  const worker = context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
  // A worker target is exposed before its module graph necessarily finishes
  // evaluating. Wait for the extension's action handler before simulating a click.
  await worker.evaluate(async () => {
    const deadline = Date.now() + 5000;
    while (!chrome.action.onClicked.hasListeners()) {
      if (Date.now() > deadline) throw new Error('The extension did not register its action handler.');
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  });
  const errors = [];
  worker.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const extensionId = new URL(worker.url()).host;
  const page = await context.newPage();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const url = `${origin}/a%20b?utm_source=arc&x=1&x=2&next=%2Fhome#section%202`;
  await page.goto(url);
  await page.bringToFront();
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });

  // Trigger the actual toolbar action, including Chrome's activeTab grant.
  // This exercises the registered action -> offscreen -> clipboard -> UI path.
  const browserCdp = await context.browser().newBrowserCDPSession();
  const { targetInfos } = await browserCdp.send('Target.getTargets', { filter: [{ type: 'tab' }] });
  const targetInfo = targetInfos.find((target) => target.url === url);
  assert.ok(targetInfo, 'The fixture must have a browser tab target.');

  async function copyActiveTab() {
    await browserCdp.send('Extensions.triggerAction', { id: extensionId, targetId: targetInfo.targetId });
  }

  async function waitForBadge() {
    const deadline = Date.now() + 5000;
    do {
      const state = await worker.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        return { badge: await chrome.action.getBadgeText({ tabId: tab.id }), urlAvailable: !!tab.url };
      });
      if (state.badge) return state;
      await new Promise((resolve) => setTimeout(resolve, 25));
    } while (Date.now() < deadline);
    const diagnostic = await worker.evaluate(async () => ({
      listening: chrome.action.onClicked.hasListeners(),
      tabs: await Promise.all((await chrome.tabs.query({})).map(async (tab) => ({
        id: tab.id, active: tab.active, url: tab.url,
        badge: await chrome.action.getBadgeText({ tabId: tab.id }),
      }))),
      offscreen: await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] }),
    }));
    throw new Error(`No toolbar feedback within 5 seconds: ${JSON.stringify(diagnostic)}`);
  }

  const input = page.getByRole('textbox', { name: 'Keep typing' });
  await input.focus();
  await input.evaluate((element) => element.setSelectionRange(3, 12));
  await copyActiveTab();
  assert.equal((await waitForBadge()).badge, '✓', 'The real action must complete the clipboard write.');
  await page.getByRole('status').filter({ hasText: 'Copied Current URL' }).waitFor();
  async function waitForOpaquePill() {
    await page.waitForFunction(() => {
      const pill = document.getElementById('copy-url-shortcut-feedback')?.shadowRoot?.querySelector('[role="status"]');
      return pill && getComputedStyle(pill).opacity === '1';
    });
  }
  await waitForOpaquePill();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), url);
  assert.deepEqual(await input.evaluate((element) => [document.activeElement === element, element.selectionStart, element.selectionEnd]), [true, 3, 12]);
  await page.screenshot({ path: fileURLToPath(new URL('confirmation.png', artifacts)) });
  if (process.argv.includes('--store-screenshot')) {
    const storeAssets = new URL('../store/assets/', import.meta.url);
    await mkdir(storeAssets, { recursive: true });
    await page.screenshot({ path: fileURLToPath(new URL('screenshot-copy.png', storeAssets)) });
    console.log('Saved store/assets/screenshot-copy.png (1280 × 800, actual extension confirmation on a local demo page).');
  }
  console.log('PASS: real clipboard preserves the complete URL; toast is visible; focus and selection stay unchanged.');

  const firstHost = await page.locator('#copy-url-shortcut-feedback').elementHandle();
  await page.waitForFunction(() => {
    const pill = document.getElementById('copy-url-shortcut-feedback')?.shadowRoot?.querySelector('[role="status"]');
    if (!pill?.hasAttribute('data-hidden')) return false;
    const opacity = Number(getComputedStyle(pill).opacity);
    return opacity > 0 && opacity < 1;
  });
  await copyActiveTab();
  await waitForOpaquePill();
  assert.equal(await firstHost.evaluate((host) => host.isConnected), true, 'A copy during fade-out must reuse the pill.');
  assert.equal(await page.locator('#copy-url-shortcut-feedback').count(), 1);
  await page.getByRole('status').waitFor({ state: 'detached' });
  console.log('PASS: fade-out is interruptible; repeated copies reuse the pill and reset dismissal.');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await copyActiveTab();
  await waitForOpaquePill();
  await page.screenshot({ path: fileURLToPath(new URL('reduced-motion.png', artifacts)) });
  await page.getByRole('status').waitFor({ state: 'detached' });
  console.log('PASS: reduced-motion confirmation appears and dismisses without moving.');

  const offscreenResult = await worker.evaluate(async () => {
    const invalid = await chrome.runtime.sendMessage({ target: 'offscreen', type: 'copy-url', text: '' });
    const wrong = await chrome.runtime.sendMessage({ target: 'offscreen', type: 'unknown', text: 'must not copy' }).catch(() => undefined);
    return { invalid, ignoredUnknown: wrong === undefined };
  });
  assert.equal(offscreenResult.invalid.ok, false);
  assert.equal(offscreenResult.ignoredUnknown, true);
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), url);
  console.log('PASS: empty and unknown messages do not overwrite the clipboard.');

  await page.goto('chrome://extensions/');
  await copyActiveTab();
  const restricted = await waitForBadge();
  assert.equal(restricted.badge, restricted.urlAvailable ? '✓' : '!');
  console.log(`PASS: protected page reports ${restricted.urlAvailable ? 'success' : 'unavailable URL'} truthfully with toolbar feedback.`);
  assert.deepEqual(errors, []);
} finally {
  await context?.close();
  await new Promise((resolve) => server.close(resolve));
}
