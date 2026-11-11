chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || message?.target !== 'offscreen' || message.type !== 'copy-url') {
    return false;
  }
  if (typeof message.text !== 'string' || message.text.length === 0) {
    sendResponse({ ok: false });
    return false;
  }

  const textarea = document.getElementById('clipboard');
  try {
    textarea.value = message.text;
    textarea.select();
    // Offscreen documents cannot receive focus for navigator.clipboard. Chrome
    // supports this clipboardWrite + execCommand path for background copying.
    sendResponse({ ok: document.execCommand('copy') });
  } catch {
    sendResponse({ ok: false });
  } finally {
    textarea.value = '';
    window.getSelection()?.removeAllRanges();
  }
  return false;
});
