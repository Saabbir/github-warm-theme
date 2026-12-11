import {
  MESSAGE_TYPES,
  STORAGE_KEYS,
} from '../utils/constants';
import { getThemeSettings, normalizeSettings, type ThemeSettings } from '../utils/storage';
import { isGitHubHost } from './github-detection';
import { ThemeManager } from './theme-manager';

const GLOBAL_GUARD_KEY = '__ghWarmThemeInitialized__';

type ExtensionMessage =
  | { type: typeof MESSAGE_TYPES.STATE_UPDATED; payload: ThemeSettings }
  | { type: typeof MESSAGE_TYPES.GET_STATE };

function initializeContentScript(): void {
  if (!isGitHubHost(window.location.hostname)) return;

  const guardWindow = window as unknown as Record<string, boolean | undefined>;
  if (guardWindow[GLOBAL_GUARD_KEY]) return;
  guardWindow[GLOBAL_GUARD_KEY] = true;

  const manager = new ThemeManager();
  manager.startObservingRoot();

  const applyFromStorage = async (): Promise<void> => {
    const settings = await getThemeSettings();
    manager.apply(settings);
  };

  void applyFromStorage();

  // React instantly to storage changes from popup or other tabs without reloading.
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (!(STORAGE_KEYS.ENABLED in changes) && !(STORAGE_KEYS.SELECTED_THEME in changes)) {
      return;
    }
    void applyFromStorage();
  });

  // React to direct runtime messages (for immediate popup feedback).
  chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
    if (message?.type === MESSAGE_TYPES.STATE_UPDATED && message.payload) {
      manager.apply(normalizeSettings(message.payload as unknown as Record<string, unknown>));
      sendResponse({ ok: true });
      return;
    }

    if (message?.type === MESSAGE_TYPES.GET_STATE) {
      sendResponse({ appliedTheme: manager.getAppliedTheme() });
    }
  });

  // Update theme & page-type context on GitHub's Turbo/PJAX SPA navigation events.
  const handleNavigation = (): void => {
    manager.refresh();
  };

  document.addEventListener('turbo:before-render', handleNavigation, { passive: true });
  document.addEventListener('turbo:load', handleNavigation, { passive: true });
  document.addEventListener('turbo:render', handleNavigation, { passive: true });
  document.addEventListener('turbo:frame-load', handleNavigation, { passive: true });
  document.addEventListener('pjax:end', handleNavigation, { passive: true });
  window.addEventListener('popstate', handleNavigation, { passive: true });
  window.addEventListener('hashchange', handleNavigation, { passive: true });
}

initializeContentScript();
