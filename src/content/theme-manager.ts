import {
  DOM_ATTRIBUTES,
  THEME_REGISTRY,
  type ThemeId,
} from '../utils/constants';
import { type ThemeSettings } from '../utils/storage';
import { detectGitHubPageType } from './github-detection';

interface ColorModeSnapshot {
  colorMode: string | null;
  lightTheme: string | null;
  darkTheme: string | null;
}

export class ThemeManager {
  private currentSettings: ThemeSettings | null = null;
  private rootObserver: MutationObserver | null = null;
  private isApplying = false;
  private originalColorMode: ColorModeSnapshot | null = null;

  public apply(settings: ThemeSettings): void {
    this.currentSettings = settings;
    const root = document.documentElement;
    if (!root) return;

    this.isApplying = true;
    try {
      if (settings.enabled) {
        const theme = THEME_REGISTRY[settings.selectedTheme];
        this.captureOriginalColorMode(root);
        this.setAttributeIfChanged(root, DOM_ATTRIBUTES.THEME, theme.id);
        this.setAttributeIfChanged(root, DOM_ATTRIBUTES.COLOR_SCHEME, theme.colorScheme);
        // Align GitHub's native color mode with the active warm theme's scheme
        // so mismatched light/dark utility variables never bleed onto warm surfaces.
        this.setAttributeIfChanged(root, 'data-color-mode', theme.colorScheme);
        if (theme.colorScheme === 'light') {
          this.setAttributeIfChanged(root, 'data-light-theme', 'light');
        } else {
          this.setAttributeIfChanged(root, 'data-dark-theme', 'dark');
        }
        this.syncPageType(root);
      } else {
        this.removeAttributeIfPresent(root, DOM_ATTRIBUTES.THEME);
        this.removeAttributeIfPresent(root, DOM_ATTRIBUTES.COLOR_SCHEME);
        this.removeAttributeIfPresent(root, DOM_ATTRIBUTES.PAGE_TYPE);
        this.restoreOriginalColorMode(root);
      }
    } finally {
      this.isApplying = false;
    }
  }

  public syncPageType(root: HTMLElement = document.documentElement): void {
    if (!this.currentSettings?.enabled || !root) return;
    const pageType = detectGitHubPageType(
      window.location.hostname,
      window.location.pathname,
      window.location.search,
    );
    this.setAttributeIfChanged(root, DOM_ATTRIBUTES.PAGE_TYPE, pageType);
  }

  public refresh(): void {
    if (!this.currentSettings) return;
    this.apply(this.currentSettings);
  }

  public getAppliedTheme(): ThemeId | null {
    const val = document.documentElement?.getAttribute(DOM_ATTRIBUTES.THEME);
    if (!val || !(val in THEME_REGISTRY)) return null;
    return val as ThemeId;
  }

  public startObservingRoot(): void {
    if (this.rootObserver || !document.documentElement) return;

    // Only observe root attributes (no subtree) so GitHub SPA/theme attribute resets
    // never strip our warm theme state, with negligible runtime overhead.
    this.rootObserver = new MutationObserver(() => {
      if (this.isApplying || !this.currentSettings) return;
      const root = document.documentElement;
      if (this.currentSettings.enabled) {
        const expected = this.currentSettings.selectedTheme;
        const expectedScheme = THEME_REGISTRY[expected].colorScheme;
        if (
          root.getAttribute(DOM_ATTRIBUTES.THEME) !== expected ||
          root.getAttribute('data-color-mode') !== expectedScheme
        ) {
          this.apply(this.currentSettings);
        }
      } else if (root.hasAttribute(DOM_ATTRIBUTES.THEME)) {
        this.apply(this.currentSettings);
      }
    });

    this.rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: [
        DOM_ATTRIBUTES.THEME,
        'data-color-mode',
        'data-light-theme',
        'data-dark-theme',
      ],
    });
  }

  public destroy(): void {
    this.rootObserver?.disconnect();
    this.rootObserver = null;
  }

  private captureOriginalColorMode(root: HTMLElement): void {
    if (this.originalColorMode) return;
    this.originalColorMode = {
      colorMode: root.getAttribute('data-color-mode'),
      lightTheme: root.getAttribute('data-light-theme'),
      darkTheme: root.getAttribute('data-dark-theme'),
    };
  }

  private restoreOriginalColorMode(root: HTMLElement): void {
    if (!this.originalColorMode) return;
    const { colorMode, lightTheme, darkTheme } = this.originalColorMode;
    this.restoreAttribute(root, 'data-color-mode', colorMode);
    this.restoreAttribute(root, 'data-light-theme', lightTheme);
    this.restoreAttribute(root, 'data-dark-theme', darkTheme);
    this.originalColorMode = null;
  }

  private restoreAttribute(el: HTMLElement, name: string, value: string | null): void {
    if (value === null) {
      this.removeAttributeIfPresent(el, name);
    } else {
      this.setAttributeIfChanged(el, name, value);
    }
  }

  private setAttributeIfChanged(el: HTMLElement, name: string, value: string): void {
    if (el.getAttribute(name) !== value) {
      el.setAttribute(name, value);
    }
  }

  private removeAttributeIfPresent(el: HTMLElement, name: string): void {
    if (el.hasAttribute(name)) {
      el.removeAttribute(name);
    }
  }
}
