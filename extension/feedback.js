// Chrome serializes this function for execution in the page's isolated world.
// Keep it self-contained: it cannot refer to variables from this module.
export function showCopyFeedback(message, success) {
  const stateKey = '__copyUrlShortcutFeedback';
  let state = globalThis[stateKey];
  if (state?.host.isConnected) {
    clearTimeout(state.hideTimer);
    clearTimeout(state.removeTimer);
    cancelAnimationFrame(state.frame);
    state.text.textContent = message;
    state.icon.textContent = success ? '✓' : '!';
    // A CSS transition resumes from the current opacity if a new copy arrives
    // during the exit; reusing the element avoids a flash back to transparent.
    state.pill.removeAttribute('data-hidden');
  } else {
    if (state) {
      clearTimeout(state.hideTimer);
      clearTimeout(state.removeTimer);
      cancelAnimationFrame(state.frame);
    }
    const id = 'copy-url-shortcut-feedback';
    document.getElementById(id)?.remove();
    const host = document.createElement('div');
    host.id = id;
    host.style.cssText = 'all:initial!important;position:fixed!important;left:50%!important;top:24px!important;transform:translateX(-50%)!important;z-index:2147483647!important;pointer-events:none!important;display:block!important;max-width:calc(100vw - 32px)!important;color-scheme:dark!important;';
    const root = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      [role="status"] {
        opacity: 1;
        transition: opacity 140ms cubic-bezier(0.2, 0.8, 0.2, 1);
      }
      [role="status"][data-hidden] {
        opacity: 0;
        transition-duration: 120ms;
      }
      @media (prefers-reduced-motion: reduce) {
        [role="status"], [role="status"][data-hidden] {
          transition-duration: 60ms;
        }
      }
    `;
    const pill = document.createElement('div');
    pill.setAttribute('data-hidden', '');
    pill.setAttribute('role', 'status');
    pill.setAttribute('aria-live', 'polite');
    pill.setAttribute('aria-atomic', 'true');
    pill.style.cssText = 'box-sizing:border-box;display:flex;align-items:center;gap:9px;max-width:100%;padding:11px 17px 11px 12px;border:1px solid rgba(255,255,255,.14);border-radius:16px;background:#292929;color:#ffffff;box-shadow:0 4px 12px #0002,0 12px 36px #0002;font:500 13px/20px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:.05px;overflow-wrap:anywhere;';
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.style.cssText = 'display:grid;place-items:center;flex:0 0 20px;width:20px;height:20px;border-radius:50%;background:#000000;color:#ffffff;font:600 12px/1 -apple-system,BlinkMacSystemFont,sans-serif;';
    icon.textContent = success ? '✓' : '!';
    const text = document.createElement('span');
    text.textContent = message;
    pill.append(icon, text);
    root.append(style, pill);
    document.documentElement.append(host);
    state = { host, pill, icon, text };
    globalThis[stateKey] = state;
    // Two frames allow the initial transparent state to paint before fading in.
    state.frame = requestAnimationFrame(() => {
      state.frame = requestAnimationFrame(() => {
        state.pill.removeAttribute('data-hidden');
        state.frame = null;
      });
    });
  }

  state.hideTimer = setTimeout(() => {
    state.pill.setAttribute('data-hidden', '');
    // Keep the element mounted until the exit transition has finished.
    state.removeTimer = setTimeout(() => {
      state.host.remove();
      if (globalThis[stateKey] === state) delete globalThis[stateKey];
    }, 120);
  }, success ? 1800 : 3500);
}
