# Chrome Web Store Listing — GitHub Warm Theme

> Last Updated: 2026-12-15

## Store Listing

**Extension Name**
GitHub Warm Theme

> Note on naming: `manifest.json` currently uses `GitHub Warm Theme`. If Chrome Web Store trademark review asks to avoid leading with a third-party brand name, rename `name` in `public/manifest.json` and this field to `Warm Theme for GitHub` and rebuild (`npm run package`).

**Short Description** *(121 / 132 chars — matches `manifest.json`)*
Transform GitHub into a warm, paper-inspired workspace with soft ivory surfaces, espresso text, and terracotta accents.

**Detailed Description** *(plain text formatted for CWS dashboard copy-paste)*
Applies a warm, paper-inspired Warm Paper colour theme to github.com and gist.github.com while preserving GitHub's layout, typography, and native functionality.

FEATURES
• 4 Warm Theme Presets — Switch live between Warm Paper (soft ivory), Sepia (toasted paper), Sandstone (earthy neutrals), and Warm Dark (deep espresso with soft cream text).
• Full GitHub & Gist Coverage — Styles dashboards, repositories, file explorer, code viewer, pull request conversations and diffs, issues, discussions, commit history, search results, profiles, settings, notifications, and GitHub Gists.
• Code & Diff Readability — Uses comfortable warm code backgrounds with high-contrast syntax highlighting and muted sage/terracotta diff additions and deletions.
• Dark-Mode Account Safe — Works cleanly whether your GitHub appearance is set to Light, Dark, or Auto, and restores your original GitHub appearance immediately when toggled off.
• Instant Toolbar Toggle — Enable, disable, or switch themes from the popup and see open GitHub tabs update immediately without reloading.

HOW TO USE
1. Install the extension and open any page on github.com or gist.github.com.
2. Click the GitHub Warm Theme toolbar icon to preview the palette or toggle the theme on and off at any time.

PRIVACY
Your preferences (enabled state and selected theme) are stored locally in your browser using chrome.storage.local. This extension does not collect, track, sell, or transmit any user data, browsing history, or page content.

PERMISSIONS
• "Read and change your data on github.com and gist.github.com" — Needed solely to inject the Warm Paper stylesheet and toggle the theme attribute on GitHub and Gist pages.
• Storage — Saves your local on/off toggle and theme preset across browser restarts.

SUPPORT
Questions or bug reports: open an issue at https://github.com/Saabbir/github-warm-theme/issues or contact thesaabbir@gmail.com.

Version 1.1.0 — Added Sepia, Sandstone, and Warm Dark theme presets with live preset switching in the popup.

**Category**
Developer Tools

**Single Purpose**
Applies a warm, paper-inspired colour theme to GitHub and GitHub Gist web pages.

**Primary Language**
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|---|---|---|---|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `public/icons/icon-128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-1-code-viewer.png` |
| Screenshot 2 [RECOMMENDED] | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-2-pull-request.png` |
| Screenshot 3 [RECOMMENDED] | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-3-commit-diff.png` |
| Screenshot 4 | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-4-repository-home.png` |
| Screenshot 5 | 1280×800 PNG | ✅ Ready | `store-assets/screenshot-5-profile-contributions.png` |
| Small Promo Tile [RECOMMENDED] | 440×280 PNG | ✅ Ready | `store-assets/promo-small-440x280.png` |

## Permissions Justification

| Permission | Type | Justification |
|---|---|---|
| `storage` | permissions | Stores the user's local theme preferences (`enabled` state and `selectedTheme` preset) in `chrome.storage.local` so preferences persist across browser restarts. |
| `https://github.com/*` | host_permissions | Injects the local Warm Paper CSS stylesheet and lightweight attribute controller on GitHub pages so repositories, code views, pull requests, and issues render with the warm palette. |
| `https://gist.github.com/*` | host_permissions | Injects the local Warm Paper CSS stylesheet and attribute controller on GitHub Gist pages so gists and code snippets match the warm palette. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|---|---|---|---|---|
| Personally identifiable info | No | No | — | No |
| Health info | No | No | — | No |
| Financial info | No | No | — | No |
| Authentication info | No | No | — | No |
| Personal communications | No | No | — | No |
| Location | No | No | — | No |
| Web history | No | No | — | No |
| User activity | No | No | — | No |
| Website content | No | No | — | No |

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

- Template included in repo: [PRIVACY.md](PRIVACY.md)
- **Privacy Policy URL**: `https://github.com/Saabbir/github-warm-theme/blob/main/PRIVACY.md`

## Distribution

- **Visibility**: Public
- **Regions**: All regions
- **Pricing**: Free

## Developer Info *(fill in on Chrome Developer Dashboard)*

- **Publisher Name**: `Saabbir Hossain`
- **Contact Email**: `thesaabbir@gmail.com`
- **Support URL / Email**: `https://github.com/Saabbir/github-warm-theme/issues`
- **Homepage URL**: `https://github.com/Saabbir/github-warm-theme`

## Version History

| Version | Date | Changes | Status |
|---|---|---|---|
| 1.1.0 | 2026-12-15 | Implemented Sepia, Sandstone, and Warm Dark presets with live popup switching and per-theme syntax highlighting tokens. | Ready for Upload |
| 1.0.1 | 2026-12-12 | Updated toolbar/store icons to warm parchment GitHub mark and regenerated promo assets. | Published |
| 1.0.0 | 2026-12-11 | Initial release featuring the Warm Paper theme, instant popup toggle, SPA navigation support, and high-contrast dark-mode isolation. | Superseded |
