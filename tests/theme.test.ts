import { describe, expect, it } from 'vitest';
import {
  DEFAULT_THEME_ID,
  getAllRegisteredThemes,
  getAvailableThemes,
  isSupportedThemeId,
  THEME_REGISTRY,
} from '../src/utils/constants';
import { detectGitHubPageType, isGitHubHost } from '../src/content/github-detection';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/utils/storage';

describe('constants & theme registry', () => {
  it('registers all four warm themes and defaults to warm-paper', () => {
    expect(DEFAULT_THEME_ID).toBe('warm-paper');
    expect(isSupportedThemeId('warm-paper')).toBe(true);
    expect(isSupportedThemeId('sepia')).toBe(true);
    expect(isSupportedThemeId('sandstone')).toBe(true);
    expect(isSupportedThemeId('warm-dark')).toBe(true);
    expect(isSupportedThemeId('unknown')).toBe(false);

    const available = getAvailableThemes();
    expect(available.map((t) => t.id)).toEqual([
      'warm-paper',
      'sepia',
      'sandstone',
      'warm-dark',
    ]);

    const registered = getAllRegisteredThemes();
    expect(registered.map((t) => t.id)).toEqual([
      'warm-paper',
      'sepia',
      'sandstone',
      'warm-dark',
    ]);
    expect(THEME_REGISTRY['warm-paper'].palette.mainBg).toBe('#F7F3EB');
  });
});

describe('storage normalization', () => {
  it('falls back to default settings when storage values are missing or invalid', () => {
    expect(normalizeSettings({})).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ enabled: 'yes', selectedTheme: 'invalid' })).toEqual(
      DEFAULT_SETTINGS,
    );
    expect(normalizeSettings({ enabled: false, selectedTheme: 'unknown-preset' })).toEqual({
      enabled: false,
      selectedTheme: 'warm-paper',
    });
  });

  it('preserves valid stored preferences including preset selection', () => {
    expect(normalizeSettings({ enabled: false, selectedTheme: 'warm-paper' })).toEqual({
      enabled: false,
      selectedTheme: 'warm-paper',
    });
    expect(normalizeSettings({ enabled: true, selectedTheme: 'sepia' })).toEqual({
      enabled: true,
      selectedTheme: 'sepia',
    });
    expect(normalizeSettings({ enabled: true, selectedTheme: 'warm-dark' })).toEqual({
      enabled: true,
      selectedTheme: 'warm-dark',
    });
  });
});

describe('github-detection', () => {
  it('matches github.com and gist.github.com hosts only', () => {
    expect(isGitHubHost('github.com')).toBe(true);
    expect(isGitHubHost('gist.github.com')).toBe(true);
    expect(isGitHubHost('docs.github.com')).toBe(false);
    expect(isGitHubHost('example.com')).toBe(false);
  });

  it('classifies major GitHub routes accurately', () => {
    expect(detectGitHubPageType('gist.github.com', '/user/123')).toBe('gist');
    expect(detectGitHubPageType('github.com', '/')).toBe('dashboard');
    expect(detectGitHubPageType('github.com', '/octocat')).toBe('profile');
    expect(detectGitHubPageType('github.com', '/octocat/hello-world')).toBe('repository');
    expect(
      detectGitHubPageType('github.com', '/octocat/hello-world/blob/main/src/index.ts'),
    ).toBe('code');
    expect(
      detectGitHubPageType('github.com', '/octocat/hello-world/pull/42/files'),
    ).toBe('pull-request');
    expect(
      detectGitHubPageType('github.com', '/octocat/hello-world/issues/10'),
    ).toBe('issue');
    expect(
      detectGitHubPageType('github.com', '/octocat/hello-world/discussions/5'),
    ).toBe('discussion');
    expect(
      detectGitHubPageType('github.com', '/octocat/hello-world/commits/main'),
    ).toBe('commits');
    expect(
      detectGitHubPageType('github.com', '/octocat/hello-world/branches'),
    ).toBe('branches');
    expect(detectGitHubPageType('github.com', '/search', '?q=warm')).toBe('search');
    expect(detectGitHubPageType('github.com', '/settings/appearance')).toBe('settings');
    expect(detectGitHubPageType('github.com', '/notifications')).toBe('notifications');
  });
});
