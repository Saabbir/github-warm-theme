import {
  MESSAGE_TYPES,
  THEME_REGISTRY,
  type ThemeId,
} from '../utils/constants';
import {
  ensureDefaultSettings,
  getThemeSettings,
  saveThemeSettings,
  type ThemeSettings,
} from '../utils/storage';

type BackgroundMessage =
  | { type: typeof MESSAGE_TYPES.GET_STATE }
  | { type: typeof MESSAGE_TYPES.SET_ENABLED; payload: { enabled: boolean } }
  | { type: typeof MESSAGE_TYPES.SET_THEME; payload: { selectedTheme: ThemeId } };

async function syncActionTitle(settings: ThemeSettings): Promise<void> {
  const themeName = THEME_REGISTRY[settings.selectedTheme].name;
  const title = settings.enabled
    ? `GitHub Warm Theme — ${themeName} (On)`
    : 'GitHub Warm Theme (Off)';

  try {
    await chrome.action.setTitle({ title });
  } catch (error) {
    console.warn('[GitHub Warm Theme] Failed to update action title:', error);
  }
}

async function broadcastToGitHubTabs(settings: ThemeSettings): Promise<void> {
  try {
    const tabs = await chrome.tabs.query({
      url: ['https://github.com/*', 'https://gist.github.com/*'],
    });
    await Promise.allSettled(
      tabs
        .filter((tab): tab is chrome.tabs.Tab & { id: number } => typeof tab.id === 'number')
        .map((tab) =>
          chrome.tabs.sendMessage(tab.id, {
            type: MESSAGE_TYPES.STATE_UPDATED,
            payload: settings,
          }),
        ),
    );
  } catch (error) {
    console.warn('[GitHub Warm Theme] Could not broadcast state to tabs:', error);
  }
}

chrome.runtime.onInstalled.addListener(() => {
  void (async () => {
    const settings = await ensureDefaultSettings();
    await syncActionTitle(settings);
  })();
});

chrome.runtime.onStartup.addListener(() => {
  void (async () => {
    const settings = await getThemeSettings();
    await syncActionTitle(settings);
  })();
});

chrome.runtime.onMessage.addListener((message: BackgroundMessage, _sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') return;

  if (message.type === MESSAGE_TYPES.GET_STATE) {
    void (async () => {
      const settings = await getThemeSettings();
      sendResponse({ ok: true, settings });
    })();
    return true;
  }

  if (message.type === MESSAGE_TYPES.SET_ENABLED) {
    void (async () => {
      const settings = await saveThemeSettings({
        enabled: Boolean(message.payload?.enabled),
      });
      await syncActionTitle(settings);
      await broadcastToGitHubTabs(settings);
      sendResponse({ ok: true, settings });
    })();
    return true;
  }

  if (message.type === MESSAGE_TYPES.SET_THEME) {
    void (async () => {
      const settings = await saveThemeSettings({
        selectedTheme: message.payload?.selectedTheme,
      });
      await syncActionTitle(settings);
      await broadcastToGitHubTabs(settings);
      sendResponse({ ok: true, settings });
    })();
    return true;
  }
});
