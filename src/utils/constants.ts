export type ThemeId = 'warm-paper' | 'sepia' | 'sandstone' | 'warm-dark';

export interface ThemePalettePreview {
  mainBg: string;
  secondaryBg: string;
  cardBg: string;
  primaryText: string;
  accent: string;
  codeBg: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  colorScheme: 'light' | 'dark';
  available: boolean;
  palette: ThemePalettePreview;
}

export const THEME_REGISTRY: Record<ThemeId, ThemeDefinition> = {
  'warm-paper': {
    id: 'warm-paper',
    name: 'Warm Paper',
    description: 'Soft ivory and parchment surfaces with warm charcoal text and terracotta accents.',
    colorScheme: 'light',
    available: true,
    palette: {
      mainBg: '#F7F3EB',
      secondaryBg: '#F0EADF',
      cardBg: '#FBF8F2',
      primaryText: '#38332D',
      accent: '#B66B45',
      codeBg: '#F1EBDD',
    },
  },
  sepia: {
    id: 'sepia',
    name: 'Sepia',
    description: 'Classic warm reading experience with richer toasted paper tones.',
    colorScheme: 'light',
    available: false,
    palette: {
      mainBg: '#F2E8D5',
      secondaryBg: '#E7DAC2',
      cardBg: '#F8F1E3',
      primaryText: '#3A2E23',
      accent: '#A45A36',
      codeBg: '#EADEC8',
    },
  },
  sandstone: {
    id: 'sandstone',
    name: 'Sandstone',
    description: 'Muted earthy neutrals with calm mineral accents.',
    colorScheme: 'light',
    available: false,
    palette: {
      mainBg: '#EFEBE4',
      secondaryBg: '#E4DFD5',
      cardBg: '#F7F4EE',
      primaryText: '#33302B',
      accent: '#9C6B4E',
      codeBg: '#E8E2D7',
    },
  },
  'warm-dark': {
    id: 'warm-dark',
    name: 'Warm Dark',
    description: 'Deep espresso surfaces with soft cream typography.',
    colorScheme: 'dark',
    available: false,
    palette: {
      mainBg: '#1F1B18',
      secondaryBg: '#27221E',
      cardBg: '#2C2621',
      primaryText: '#EDE4D8',
      accent: '#D1865E',
      codeBg: '#241F1B',
    },
  },
};

export const DEFAULT_THEME_ID: ThemeId = 'warm-paper';

export const STORAGE_KEYS = {
  ENABLED: 'enabled',
  SELECTED_THEME: 'selectedTheme',
} as const;

export const DOM_ATTRIBUTES = {
  THEME: 'data-gh-warm-theme',
  COLOR_SCHEME: 'data-gh-warm-scheme',
  PAGE_TYPE: 'data-gh-warm-page',
} as const;

export const MESSAGE_TYPES = {
  GET_STATE: 'GHWT_GET_STATE',
  SET_ENABLED: 'GHWT_SET_ENABLED',
  SET_THEME: 'GHWT_SET_THEME',
  STATE_UPDATED: 'GHWT_STATE_UPDATED',
} as const;

export const GITHUB_HOSTNAMES = new Set(['github.com', 'gist.github.com']);

export function isSupportedThemeId(value: unknown): value is ThemeId {
  if (typeof value !== 'string') return false;
  return value in THEME_REGISTRY && THEME_REGISTRY[value as ThemeId].available;
}

export function getAvailableThemes(): ThemeDefinition[] {
  return Object.values(THEME_REGISTRY).filter((theme) => theme.available);
}

export function getAllRegisteredThemes(): ThemeDefinition[] {
  return Object.values(THEME_REGISTRY);
}
