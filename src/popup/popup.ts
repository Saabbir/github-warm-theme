import {
  MESSAGE_TYPES,
  THEME_REGISTRY,
  type ThemeDefinition,
  type ThemeId,
  getAllRegisteredThemes,
} from '../utils/constants';
import {
  getThemeSettings,
  saveThemeSettings,
  type ThemeSettings,
} from '../utils/storage';

interface PopupElements {
  shell: HTMLElement;
  toggle: HTMLInputElement;
  statusPill: HTMLElement;
  statusText: HTMLElement;
  previewName: HTMLElement;
  previewSchemeBadge: HTMLElement;
  previewDescription: HTMLElement;
  miniGithub: HTMLElement;
  swatchRow: HTMLElement;
  themeGrid: HTMLElement;
  version: HTMLElement;
}

function getPopupElements(): PopupElements {
  const byId = <T extends HTMLElement>(id: string): T => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing popup element #${id}`);
    return el as T;
  };

  return {
    shell: byId('popup-shell'),
    toggle: byId<HTMLInputElement>('theme-toggle'),
    statusPill: byId('status-pill'),
    statusText: byId('status-text'),
    previewName: byId('preview-theme-name'),
    previewSchemeBadge: byId('preview-scheme-badge'),
    previewDescription: byId('preview-theme-description'),
    miniGithub: byId('mini-github'),
    swatchRow: byId('swatch-row'),
    themeGrid: byId('theme-grid'),
    version: byId('extension-version'),
  };
}

function renderSwatches(container: HTMLElement, theme: ThemeDefinition): void {
  const swatches: Array<{ label: string; color: string }> = [
    { label: 'Canvas', color: theme.palette.mainBg },
    { label: 'Surface', color: theme.palette.secondaryBg },
    { label: 'Card', color: theme.palette.cardBg },
    { label: 'Code', color: theme.palette.codeBg },
    { label: 'Text', color: theme.palette.primaryText },
    { label: 'Accent', color: theme.palette.accent },
  ];

  container.replaceChildren(
    ...swatches.map((swatch) => {
      const item = document.createElement('div');
      item.className = 'swatch-item';

      const chip = document.createElement('span');
      chip.className = 'swatch-chip';
      chip.style.backgroundColor = swatch.color;
      chip.title = `${swatch.label}: ${swatch.color}`;

      const label = document.createElement('span');
      label.className = 'swatch-label';
      label.textContent = swatch.label;

      item.append(chip, label);
      return item;
    }),
  );
}

function renderThemeSelector(
  container: HTMLElement,
  activeThemeId: ThemeId,
  onSelect: (themeId: ThemeId) => Promise<void>,
): void {
  const themes = getAllRegisteredThemes();

  container.replaceChildren(
    ...themes.map((theme) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-option';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(theme.id === activeThemeId));
      btn.disabled = !theme.available;

      const left = document.createElement('span');
      left.className = 'theme-option-left';

      const dot = document.createElement('span');
      dot.className = 'theme-option-dot';
      dot.style.background = `linear-gradient(135deg, ${theme.palette.mainBg} 50%, ${theme.palette.accent} 50%)`;

      const name = document.createElement('span');
      name.className = 'theme-option-name';
      name.textContent = theme.name;

      left.append(dot, name);
      btn.append(left);

      if (!theme.available) {
        const tag = document.createElement('span');
        tag.className = 'theme-option-tag';
        tag.textContent = 'Soon';
        btn.append(tag);
      }

      btn.addEventListener('click', () => {
        if (!theme.available) return;
        void onSelect(theme.id);
      });

      return btn;
    }),
  );
}

function renderState(
  els: PopupElements,
  settings: ThemeSettings,
  onSelectTheme: (themeId: ThemeId) => Promise<void>,
): void {
  const theme = THEME_REGISTRY[settings.selectedTheme];

  els.shell.setAttribute('data-enabled', String(settings.enabled));
  els.toggle.checked = settings.enabled;
  els.toggle.setAttribute('aria-checked', String(settings.enabled));
  els.statusPill.setAttribute('data-enabled', String(settings.enabled));
  els.statusText.textContent = settings.enabled
    ? `${theme.name} active`
    : 'Original GitHub theme';

  els.previewName.textContent = theme.name;
  els.previewSchemeBadge.textContent = theme.colorScheme === 'dark' ? 'Dark' : 'Light';
  els.previewDescription.textContent = theme.description;

  els.miniGithub.style.setProperty('--mini-main-bg', theme.palette.mainBg);
  els.miniGithub.style.setProperty('--mini-secondary-bg', theme.palette.secondaryBg);
  els.miniGithub.style.setProperty('--mini-card-bg', theme.palette.cardBg);
  els.miniGithub.style.setProperty('--mini-code-bg', theme.palette.codeBg);
  els.miniGithub.style.setProperty('--mini-text', theme.palette.primaryText);
  els.miniGithub.style.setProperty('--mini-accent', theme.palette.accent);
  els.miniGithub.style.setProperty(
    '--mini-border',
    theme.colorScheme === 'dark' ? 'rgba(237, 228, 216, 0.16)' : 'rgba(56, 51, 45, 0.14)',
  );

  renderSwatches(els.swatchRow, theme);
  renderThemeSelector(els.themeGrid, settings.selectedTheme, onSelectTheme);
}

async function notifyActiveStateUpdate(
  type: typeof MESSAGE_TYPES.SET_ENABLED | typeof MESSAGE_TYPES.SET_THEME,
  payload: Record<string, unknown>,
): Promise<ThemeSettings | null> {
  try {
    const response = await chrome.runtime.sendMessage({ type, payload });
    if (response?.ok && response.settings) {
      return response.settings as ThemeSettings;
    }
  } catch (error) {
    console.warn('[GitHub Warm Theme] Background sync fallback to storage:', error);
  }
  return null;
}

async function initPopup(): Promise<void> {
  const els = getPopupElements();
  const manifest = chrome.runtime.getManifest();
  els.version.textContent = `v${manifest.version}`;

  const handleSelectTheme = async (themeId: ThemeId): Promise<void> => {
    const updated =
      (await notifyActiveStateUpdate(MESSAGE_TYPES.SET_THEME, { selectedTheme: themeId })) ??
      (await saveThemeSettings({ selectedTheme: themeId }));
    renderState(els, updated, handleSelectTheme);
  };

  els.toggle.addEventListener('change', () => {
    void (async () => {
      const enabled = els.toggle.checked;
      const updated =
        (await notifyActiveStateUpdate(MESSAGE_TYPES.SET_ENABLED, { enabled })) ??
        (await saveThemeSettings({ enabled }));
      renderState(els, updated, handleSelectTheme);
    })();
  });

  const initialSettings = await getThemeSettings();
  renderState(els, initialSettings, handleSelectTheme);

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (!('enabled' in changes) && !('selectedTheme' in changes)) return;
    void (async () => {
      const latest = await getThemeSettings();
      renderState(els, latest, handleSelectTheme);
    })();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  void initPopup();
});
