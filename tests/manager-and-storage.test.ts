import { describe, expect, it, vi, beforeEach } from 'vitest';
import { DOM_ATTRIBUTES } from '../src/utils/constants';

function createMockElement() {
  const attrs = new Map<string, string>();
  return {
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => {
      attrs.set(name, value);
    },
    hasAttribute: (name: string) => attrs.has(name),
    removeAttribute: (name: string) => {
      attrs.delete(name);
    },
    snapshot: () => Object.fromEntries(attrs.entries()),
  };
}

describe('ThemeManager & storage persistence', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('applies and removes root attributes cleanly and restores original color mode', async () => {
    const mockRoot = createMockElement();
    mockRoot.setAttribute('data-color-mode', 'dark');
    mockRoot.setAttribute('data-dark-theme', 'dark');
    mockRoot.setAttribute('data-light-theme', 'light');
    vi.stubGlobal('document', { documentElement: mockRoot });
    vi.stubGlobal('window', {
      location: {
        hostname: 'github.com',
        pathname: '/octocat/Hello-World/blob/main/README.md',
        search: '',
      },
    });

    const { ThemeManager } = await import('../src/content/theme-manager');
    const manager = new ThemeManager();

    manager.apply({ enabled: true, selectedTheme: 'warm-paper' });
    expect(mockRoot.snapshot()).toEqual({
      'data-color-mode': 'light',
      'data-dark-theme': 'dark',
      'data-light-theme': 'light',
      [DOM_ATTRIBUTES.THEME]: 'warm-paper',
      [DOM_ATTRIBUTES.COLOR_SCHEME]: 'light',
      [DOM_ATTRIBUTES.PAGE_TYPE]: 'code',
    });

    manager.apply({ enabled: true, selectedTheme: 'warm-dark' });
    expect(mockRoot.snapshot()).toEqual({
      'data-color-mode': 'dark',
      'data-dark-theme': 'dark',
      'data-light-theme': 'light',
      [DOM_ATTRIBUTES.THEME]: 'warm-dark',
      [DOM_ATTRIBUTES.COLOR_SCHEME]: 'dark',
      [DOM_ATTRIBUTES.PAGE_TYPE]: 'code',
    });

    manager.apply({ enabled: false, selectedTheme: 'warm-dark' });
    expect(mockRoot.snapshot()).toEqual({
      'data-color-mode': 'dark',
      'data-dark-theme': 'dark',
      'data-light-theme': 'light',
    });
  });

  it('reads and persists settings via chrome.storage.local', async () => {
    const store: Record<string, unknown> = {};
    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: vi.fn(async (keys: string[]) => {
            const out: Record<string, unknown> = {};
            for (const k of keys) {
              if (k in store) out[k] = store[k];
            }
            return out;
          }),
          set: vi.fn(async (patch: Record<string, unknown>) => {
            Object.assign(store, patch);
          }),
        },
      },
    });

    const { ensureDefaultSettings, getThemeSettings, saveThemeSettings } = await import(
      '../src/utils/storage'
    );

    const initial = await ensureDefaultSettings();
    expect(initial).toEqual({ enabled: true, selectedTheme: 'warm-paper' });

    const updated = await saveThemeSettings({ enabled: false });
    expect(updated).toEqual({ enabled: false, selectedTheme: 'warm-paper' });

    const reloaded = await getThemeSettings();
    expect(reloaded).toEqual({ enabled: false, selectedTheme: 'warm-paper' });
  });
});
