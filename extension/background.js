import { createCopier } from './clipboard.js';

const copy = createCopier(chrome);

// _execute_action routes both the keyboard shortcut and toolbar click here.
chrome.action.onClicked.addListener((tab) => {
  void copy(tab);
});
