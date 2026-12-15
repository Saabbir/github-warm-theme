# GitHub Warm Theme

A lightweight Manifest V3 Chrome extension that transforms GitHub (`github.com` and `gist.github.com`) into a warm, paper-inspired workspace without altering GitHub's layout, typography, or native functionality.

## Design Direction & Palette

**Warm Paper** replaces stark cool whites and clinical grays with soft ivory surfaces, warm espresso text, muted parchment borders, and terracotta accents:

| Purpose | Hex |
|---|---|
| Main background | `#F7F3EB` |
| Secondary background | `#F0EADF` |
| Card background | `#FBF8F2` |
| Primary text | `#38332D` |
| Secondary text | `#756C61` |
| Border | `#E4DBCE` |
| Accent | `#B66B45` |
| Accent hover | `#9C5838` |
| Success | `#66845D` |
| Warning | `#B68A48` |
| Danger | `#B85D50` |
| Code background | `#F1EBDD` |

## Features

- **Four Curated Warm Themes:** Switch live between **Warm Paper** (soft ivory), **Sepia** (classic toasted paper), **Sandstone** (muted earthy neutrals), and **Warm Dark** (deep espresso with cream typography).
- **Native-feeling Primer Integration:** Overrides GitHub Primer CSS design tokens (`--bgColor-*`, `--fgColor-*`, `--borderColor-*`, `--button-*`, `--diffBlob-*`, and legacy `--color-*` aliases) alongside targeted component rules.
- **Full GitHub Coverage:** Dashboard, repositories, file explorer, React & classic code viewer, pull requests, issues, discussions, commit history, branches/tags, search, settings, profiles, notifications, and GitHub Gists.
- **Instant Toggle & Theme Switching:** Enable, disable, or switch theme presets from the toolbar popup and watch open GitHub tabs update immediately without reloading, persisted via `chrome.storage.local`.
- **SPA-Safe Dynamic Navigation:** Preserves theme state across Turbo (`turbo:load`, `turbo:render`, `turbo:frame-load`), PJAX, and History navigation with zero duplicate stylesheets and no subtree `MutationObserver` overhead.

## Installation (Local Development)

1. Install dependencies and build the extension:
   ```bash
   npm install
   npm run build
   ```
2. Open Google Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the generated `dist/` directory.
5. Open any page on `https://github.com` or `https://gist.github.com`.

## Scripts

- `npm run build` — Type-check (`tsc --noEmit`), build popup/background/CSS with Vite, and bundle the self-contained content script.
- `npm test` — Run the Vitest unit and build-integrity test suite.
- `npm run icons` — Regenerate `16x16`, `48x48`, and `128x128` PNG icons in `public/icons/`.
- `npm run package` — Build and create a Chrome Web Store-ready archive under `release/`.

## Project Structure

```text
github-warm-theme/
├── public/
│   ├── icons/
│   │   ├── icon-16.png
│   │   ├── icon-48.png
│   │   └── icon-128.png
│   └── manifest.json
├── scripts/
│   ├── generate-icons.mjs
│   ├── generate-promo.py
│   ├── generate-store-screenshots.mjs
│   ├── package-extension.mjs
│   └── verify-e2e.mjs
├── src/
│   ├── background/
│   │   └── service-worker.ts
│   ├── content/
│   │   ├── content.ts
│   │   ├── github-detection.ts
│   │   └── theme-manager.ts
│   ├── popup/
│   │   ├── popup.css
│   │   ├── popup.html
│   │   └── popup.ts
│   ├── styles/
│   │   ├── components/
│   │   │   ├── code-viewer.css
│   │   │   ├── components.css
│   │   │   ├── forms.css
│   │   │   ├── navigation.css
│   │   │   └── repository.css
│   │   ├── themes/
│   │   │   ├── sandstone.css
│   │   │   ├── sepia.css
│   │   │   ├── warm-dark.css
│   │   │   └── warm-paper.css
│   │   ├── index.css
│   │   └── variables.css
│   └── utils/
│       ├── constants.ts
│       └── storage.ts
├── tests/
│   ├── build-integrity.test.ts
│   ├── manager-and-storage.test.ts
│   └── theme.test.ts
├── CHROMEWEBSTORE.md
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vite.content.config.ts
└── vitest.config.ts
```

## How to Add a New Theme

The extension separates theme colours from component rules:

1. **Create a theme stylesheet** in `src/styles/themes/<theme-id>.css` defining `--ghwt-*` variables under `:root[data-gh-warm-theme="<theme-id>"]`.
2. **Import it** in `src/styles/index.css`.
3. **Enable the theme in `THEME_REGISTRY`** inside `src/utils/constants.ts` by setting `available: true` (or adding a new `ThemeDefinition` entry and updating the `ThemeId` union).
4. **Rebuild and test** with `npm run build && npm test`. The popup UI dynamically renders all entries in `THEME_REGISTRY`.
