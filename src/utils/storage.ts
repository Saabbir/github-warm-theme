import {
  DEFAULT_THEME_ID,
  STORAGE_KEYS,
  type ThemeId,
  isSupportedThemeId,
} from './constants';

export interface ThemeSettings {
  enabled: boolean;
  selectedTheme: ThemeId;
}

export const DEFAULT_SETTINGS: ThemeSettings = {
  enabled: true,
  selectedTheme: DEFAULT_THEME_ID,
};

export function normalizeSettings(raw: Partial<Record<string, unknown>>): ThemeSettings {
  const rawEnabled = raw[STORAGE_KEYS.ENABLED];
  const enabled = typeof rawEnabled === 'boolean'
    ? rawEnabled
    : DEFAULT_SETTINGS.enabled;

  const candidateTheme = raw[STORAGE_KEYS.SELECTED_THEME];
  const selectedTheme = isSupportedThemeId(candidateTheme)
    ? candidateTheme
    : DEFAULT_SETTINGS.selectedTheme;

  return { enabled, selectedTheme };
}

export async function getThemeSettings(): Promise<ThemeSettings> {
  try {
    const raw = await chrome.storage.local.get([
      STORAGE_KEYS.ENABLED,
      STORAGE_KEYS.SELECTED_THEME,
    ]);
    return normalizeSettings(raw);
  } catch (error) {
    console.warn('[GitHub Warm Theme] Failed to read storage, using defaults:', error);
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveThemeSettings(
  patch: Partial<ThemeSettings>,
): Promise<ThemeSettings> {
  const current = await getThemeSettings();
  const next = normalizeSettings({
    [STORAGE_KEYS.ENABLED]: patch.enabled ?? current.enabled,
    [STORAGE_KEYS.SELECTED_THEME]: patch.selectedTheme ?? current.selectedTheme,
  });

  await chrome.storage.local.set({
    [STORAGE_KEYS.ENABLED]: next.enabled,
    [STORAGE_KEYS.SELECTED_THEME]: next.selectedTheme,
  });

  return next;
}

export async function ensureDefaultSettings(): Promise<ThemeSettings> {
  const raw = await chrome.storage.local.get([
    STORAGE_KEYS.ENABLED,
    STORAGE_KEYS.SELECTED_THEME,
  ]);
  const normalized = normalizeSettings(raw);

  if (
    raw[STORAGE_KEYS.ENABLED] === undefined ||
    raw[STORAGE_KEYS.SELECTED_THEME] === undefined
  ) {
    await chrome.storage.local.set({
      [STORAGE_KEYS.ENABLED]: normalized.enabled,
      [STORAGE_KEYS.SELECTED_THEME]: normalized.selectedTheme,
    });
  }

  return normalized;
}
