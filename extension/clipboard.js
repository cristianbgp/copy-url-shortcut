import { showCopyFeedback } from './feedback.js';

export function createCopier(api) {
  let queue = Promise.resolve();
  const resetTimers = new Map();

  async function ensureClipboardDocument() {
    const contexts = await api.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [api.runtime.getURL('offscreen.html')],
    });
    if (contexts.length === 0) {
      await api.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['CLIPBOARD'],
        justification: 'Copy the current URL only when the user invokes the extension.',
      });
    }
  }

  async function feedback(tab, success) {
    const target = Number.isInteger(tab?.id) && tab.id >= 0 ? { tabId: tab.id } : {};
    const key = target.tabId ?? 'global';
    clearTimeout(resetTimers.get(key));
    const message = success ? 'Copied Current URL' : "Couldn't copy this URL";
    const updates = [
      api.action.setBadgeText({ ...target, text: success ? '✓' : '!' }),
      api.action.setBadgeBackgroundColor({ ...target, color: '#424242' }),
      api.action.setTitle({
        ...target,
        title: success ? 'Copied Current URL' : "Couldn't copy. Try again on a regular webpage.",
      }),
    ];
    if (target.tabId !== undefined) {
      updates.push(api.scripting.executeScript({
        target,
        func: showCopyFeedback,
        args: [message, success],
      }));
    }
    // Protected pages cannot show injected UI. The toolbar still gives feedback.
    await Promise.allSettled(updates);
    const timer = setTimeout(() => {
      if (resetTimers.get(key) !== timer) return;
      resetTimers.delete(key);
      void Promise.allSettled([
        api.action.setBadgeText({ ...target, text: '' }),
        api.action.setTitle({ ...target, title: 'Copy current URL' }),
      ]);
    }, success ? 1800 : 3500);
    timer.unref?.();
    resetTimers.set(key, timer);
  }

  return function copy(tab) {
    // Capture the tab now, before a queued copy or a tab switch can change it.
    const selection = (tab ? Promise.resolve(tab) : api.tabs.query({ active: true, currentWindow: true }).then((tabs) => tabs[0]))
      .then((selectedTab) => ({ tab: selectedTab }), (error) => ({ error }));

    const task = queue.then(async () => {
      const selected = await selection;
      const currentTab = selected.tab;
      let success = false;
      try {
        if (selected.error) throw selected.error;
        if (typeof currentTab?.url !== 'string' || currentTab.url.length === 0) {
          throw new Error('Chrome did not expose the current URL.');
        }
        await ensureClipboardDocument();
        const result = await api.runtime.sendMessage({
          target: 'offscreen',
          type: 'copy-url',
          text: currentTab.url,
        });
        if (result?.ok !== true) throw new Error('The clipboard write did not succeed.');
        success = true;
      } catch {
        // A failed copy must never show the success confirmation.
      }
      await feedback(currentTab, success);
      return { ok: success };
    });
    // Serializing includes offscreen creation and writes: the latest action wins.
    queue = task.catch(() => {});
    return task;
  };
}
