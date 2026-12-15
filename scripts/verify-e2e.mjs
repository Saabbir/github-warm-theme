import { chromium } from 'playwright';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const ROOT = process.cwd();
const DIST_DIR = resolve(ROOT, 'dist');
const SCREENSHOT_DIR = process.env.E2E_SCREENSHOT_DIR ?? '';
const CHROME_PATH =
  process.env.CHROME_EXECUTABLE_PATH ??
  `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;

function log(step, detail = '') {
  console.log(`[E2E] ${step}${detail ? `: ${detail}` : ''}`);
}

async function launchExtensionContext(userDataDir) {
  const launchArgs = [
    `--disable-extensions-except=${DIST_DIR}`,
    `--load-extension=${DIST_DIR}`,
    '--no-first-run',
    '--no-default-browser-check',
  ];

  // Google Chrome for Testing supports MV3 extensions in --headless=new
  if (process.env.E2E_HEADFUL !== '1') {
    launchArgs.push('--headless=new');
  }

  const context = await chromium.launchPersistentContext(userDataDir, {
    executablePath: CHROME_PATH,
    headless: false,
    args: launchArgs,
    viewport: { width: 1366, height: 860 },
  });

  let [serviceWorker] = context.serviceWorkers();
  if (!serviceWorker) {
    serviceWorker = await context.waitForEvent('serviceworker', { timeout: 15000 });
  }
  const extensionId = new URL(serviceWorker.url()).host;
  return { context, serviceWorker, extensionId };
}

async function saveShot(page, name) {
  if (!SCREENSHOT_DIR) return;
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({ path: resolve(SCREENSHOT_DIR, `${name}.png`), fullPage: false });
}

async function readThemeMetrics(page) {
  return page.evaluate(() => {
    const html = document.documentElement;
    const bodyStyle = getComputedStyle(document.body);
    const appHeader = document.querySelector('.AppHeader, .Header, .HeaderMktg');
    const appHeaderStyle = appHeader ? getComputedStyle(appHeader) : null;
    const codeEl = document.querySelector(
      '[data-testid="code-lines-container"], .react-code-lines, table.highlight, .blob-wrapper, pre',
    );
    const codeStyle = codeEl ? getComputedStyle(codeEl) : null;
    const diffAddEl = document.querySelector('td.blob-code-addition, .diff-text-cell.right-side-diff-cell');
    const diffDelEl = document.querySelector('td.blob-code-deletion, .diff-text-cell.left-side-diff-cell');
    const diffHunkEl = document.querySelector('td.blob-num-hunk, .diff-hunk-cell');
    return {
      themeAttr: html.getAttribute('data-gh-warm-theme'),
      schemeAttr: html.getAttribute('data-gh-warm-scheme'),
      pageAttr: html.getAttribute('data-gh-warm-page'),
      bodyBg: bodyStyle.backgroundColor,
      bodyFg: bodyStyle.color,
      headerBg: appHeaderStyle?.backgroundColor ?? null,
      codeBg: codeStyle?.backgroundColor ?? null,
      diffAddBg: diffAddEl ? getComputedStyle(diffAddEl).backgroundColor : null,
      diffDelBg: diffDelEl ? getComputedStyle(diffDelEl).backgroundColor : null,
      diffHunkBg: diffHunkEl ? getComputedStyle(diffHunkEl).backgroundColor : null,
      horizontalOverflow:
        document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
}

async function run() {
  assert.ok(existsSync(DIST_DIR), 'dist/ must exist (run npm run build first)');
  assert.ok(existsSync(CHROME_PATH), `Chromium binary missing at ${CHROME_PATH}`);

  const userDataDir = mkdtempSync(resolve(tmpdir(), 'ghwt-e2e-'));
  let context;

  try {
    log('1. Launch Chrome with unpacked MV3 extension');
    let session = await launchExtensionContext(userDataDir);
    context = session.context;
    const extensionId = session.extensionId;
    log('Extension loaded', extensionId);

    const extErrors = [];
    session.serviceWorker.on('pageerror', (err) => extErrors.push(err.message));

    // 2. Test Popup UI
    log('2. Verify extension popup UI');
    const popupPage = await context.newPage();
    await popupPage.goto(`chrome-extension://${extensionId}/popup/popup.html`, {
      waitUntil: 'domcontentloaded',
    });
    await popupPage.waitForSelector('#theme-toggle');
    const popupChecks = await popupPage.evaluate(() => {
      const icon = document.querySelector('.brand-icon');
      const toggle = document.getElementById('theme-toggle');
      const status = document.getElementById('status-text')?.textContent;
      const version = document.getElementById('extension-version')?.textContent;
      const swatches = document.querySelectorAll('.swatch-item').length;
      const options = Array.from(document.querySelectorAll('.theme-option')).map((b) => ({
        text: b.textContent?.trim(),
        checked: b.getAttribute('aria-checked'),
        disabled: b.hasAttribute('disabled'),
      }));
      return {
        iconLoaded: icon instanceof HTMLImageElement && icon.complete && icon.naturalWidth > 0,
        checked: toggle instanceof HTMLInputElement && toggle.checked,
        status,
        version,
        swatches,
        options,
      };
    });
    assert.equal(popupChecks.iconLoaded, true, 'Popup icon should load');
    assert.equal(popupChecks.checked, true, 'Toggle should default to ON');
    assert.equal(popupChecks.status, 'Warm Paper active');
    assert.equal(popupChecks.version, 'v1.1.0');
    assert.equal(popupChecks.swatches, 6);
    assert.equal(
      popupChecks.options.every((o) => !o.disabled),
      true,
      'All 4 theme options should be enabled',
    );
    await saveShot(popupPage, '01-popup-on');
    log('Popup verified', JSON.stringify(popupChecks));

    // 3. Test GitHub pages coverage & computed colors
    const ghPage = await context.newPage();
    const ghErrors = [];
    ghPage.on('pageerror', (err) => ghErrors.push(err.message));

    const routes = [
      {
        name: '02-repo-home',
        url: 'https://github.com/octocat/Hello-World',
        expectedPage: 'repository',
      },
      {
        name: '03-code-viewer',
        url: 'https://github.com/octocat/Spoon-Knife/blob/main/index.html',
        expectedPage: 'code',
      },
      {
        name: '04-commit-diff',
        url: 'https://github.com/octocat/Hello-World/commit/7fd1a60b01f91b314f59955a4e4d4e80d8edf11d',
        expectedPage: 'commits',
      },
      {
        name: '05-issues-list',
        url: 'https://github.com/octocat/Hello-World/issues',
        expectedPage: 'issue',
      },
      {
        name: '06-pulls-list',
        url: 'https://github.com/octocat/Hello-World/pulls',
        expectedPage: 'pull-request',
      },
      {
        name: '06b-pull-conversation',
        url: 'https://github.com/octocat/Hello-World/pull/6',
        expectedPage: 'pull-request',
      },
      {
        name: '07-search-results',
        url: 'https://github.com/search?q=hello-world&type=repositories',
        expectedPage: 'search',
      },
      {
        name: '08-profile-page',
        url: 'https://github.com/octocat',
        expectedPage: 'profile',
      },
      {
        name: '09-gist-discover',
        url: 'https://gist.github.com/discover',
        expectedPage: 'gist',
      },
    ];

    for (const route of routes) {
      log(`3. Visit ${route.name}`, route.url);
      await ghPage.goto(route.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await ghPage.waitForSelector('html[data-gh-warm-theme="warm-paper"]', { timeout: 10000 });
      await ghPage.waitForTimeout(700);
      const metrics = await readThemeMetrics(ghPage);
      assert.equal(metrics.themeAttr, 'warm-paper', `${route.name}: themeAttr`);
      assert.equal(metrics.schemeAttr, 'light', `${route.name}: schemeAttr`);
      assert.equal(metrics.pageAttr, route.expectedPage, `${route.name}: pageAttr`);
      assert.equal(metrics.bodyBg, 'rgb(247, 243, 235)', `${route.name}: bodyBg`);
      assert.equal(metrics.bodyFg, 'rgb(56, 51, 45)', `${route.name}: bodyFg`);
      assert.equal(
        metrics.horizontalOverflow,
        false,
        `${route.name}: no horizontal overflow`,
      );
      await saveShot(ghPage, route.name);
      log(`Verified ${route.name}`, JSON.stringify(metrics));
    }

    // 4. Test SPA navigation without full reload
    log('4. Test GitHub SPA navigation across repository tabs');
    await ghPage.goto('https://github.com/octocat/Hello-World', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    const issuesTab = ghPage.locator('a#issues-tab, a[href="/octocat/Hello-World/issues"]').first();
    await issuesTab.waitFor({ state: 'visible', timeout: 10000 });
    await ghPage.evaluate(() => {
      window.__ghwtNavMarker = 'same-window';
    });
    await issuesTab.click();
    await ghPage.waitForURL('**/issues*', { timeout: 15000 });
    await ghPage.waitForTimeout(700);
    const spaState = await ghPage.evaluate(() => ({
      marker: window.__ghwtNavMarker,
      themeAttr: document.documentElement.getAttribute('data-gh-warm-theme'),
      pageAttr: document.documentElement.getAttribute('data-gh-warm-page'),
      bodyBg: getComputedStyle(document.body).backgroundColor,
    }));
    assert.equal(spaState.marker, 'same-window', 'Navigation should happen client-side without full reload');
    assert.equal(spaState.themeAttr, 'warm-paper');
    assert.equal(spaState.pageAttr, 'issue');
    assert.equal(spaState.bodyBg, 'rgb(247, 243, 235)');
    log('SPA navigation verified', JSON.stringify(spaState));

    // 5. Test live toggle OFF & ON without reloading GitHub tab
    log('5. Test instant toggle OFF/ON without page reload');
    await popupPage.bringToFront();
    await popupPage.click('.switch-control');
    await popupPage.waitForFunction(
      () => document.getElementById('status-text')?.textContent === 'Original GitHub theme',
    );
    await saveShot(popupPage, '10-popup-off');

    await ghPage.waitForFunction(
      () => !document.documentElement.hasAttribute('data-gh-warm-theme'),
      null,
      { timeout: 5000 },
    );
    const offMetrics = await readThemeMetrics(ghPage);
    assert.equal(offMetrics.themeAttr, null);
    assert.notEqual(offMetrics.bodyBg, 'rgb(247, 243, 235)');
    await saveShot(ghPage, '11-github-disabled');
    log('Disabled without reload verified', JSON.stringify(offMetrics));

    // 6. Test persistence across browser restart (while OFF)
    log('6. Test persistence across browser restart (OFF -> relaunch -> still OFF)');
    await context.close();
    context = null;

    session = await launchExtensionContext(userDataDir);
    context = session.context;
    const ghAfterRestartOff = await context.newPage();
    await ghAfterRestartOff.goto('https://github.com/octocat/Hello-World', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await ghAfterRestartOff.waitForTimeout(800);
    const persistedOff = await readThemeMetrics(ghAfterRestartOff);
    assert.equal(persistedOff.themeAttr, null, 'Theme should remain OFF after restart');

    // Toggle back ON via popup and verify persistence after second restart
    const popupAfterRestart = await context.newPage();
    await popupAfterRestart.goto(
      `chrome-extension://${session.extensionId}/popup/popup.html`,
      { waitUntil: 'domcontentloaded' },
    );
    await popupAfterRestart.click('.switch-control');
    await popupAfterRestart.waitForFunction(
      () => document.getElementById('status-text')?.textContent === 'Warm Paper active',
    );
    await ghAfterRestartOff.waitForSelector('html[data-gh-warm-theme="warm-paper"]', {
      timeout: 5000,
    });
    const reEnabledMetrics = await readThemeMetrics(ghAfterRestartOff);
    assert.equal(reEnabledMetrics.bodyBg, 'rgb(247, 243, 235)');
    log('Re-enabled without reload verified');

    // 7. Test responsive mobile viewport
    log('7. Test responsive mobile viewport (390x844)');
    await ghAfterRestartOff.setViewportSize({ width: 390, height: 844 });
    await ghAfterRestartOff.waitForTimeout(400);
    const mobileMetrics = await readThemeMetrics(ghAfterRestartOff);
    assert.equal(mobileMetrics.themeAttr, 'warm-paper');
    assert.equal(mobileMetrics.horizontalOverflow, false, 'Mobile viewport has no overflow');
    await saveShot(ghAfterRestartOff, '12-mobile-repo');

    // 7b. Verify contrast & dark-mode resilience (simulate GitHub dark mode + OS dark mode)
    log('7b. Test GitHub dark-mode / auto-dark-mode resilience on PR page');
    await ghAfterRestartOff.emulateMedia({ colorScheme: 'dark' });
    await ghAfterRestartOff.goto('https://github.com/octocat/Hello-World/pull/6', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await ghAfterRestartOff.waitForSelector('html[data-gh-warm-theme="warm-paper"]', {
      timeout: 10000,
    });
    // Force GitHub attributes to dark/auto to trigger rootObserver + dark CSS override check
    await ghAfterRestartOff.evaluate(() => {
      document.documentElement.setAttribute('data-color-mode', 'dark');
      document.documentElement.setAttribute('data-dark-theme', 'dark');
    });
    await ghAfterRestartOff.waitForTimeout(300);
    const darkResilience = await ghAfterRestartOff.evaluate(() => {
      function parseRgb(str) {
        const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
      }
      function lum(rgb) {
        const [r, g, b] = rgb.map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      function ratio(fg, bg) {
        const l1 = lum(fg);
        const l2 = lum(bg);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }
      function effectiveBg(el) {
        let cur = el;
        while (cur && cur instanceof Element) {
          const cs = getComputedStyle(cur);
          const m = cs.backgroundColor.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
          if (m && (m[4] === undefined || Number(m[4]) > 0.2)) {
            return [Number(m[1]), Number(m[2]), Number(m[3])];
          }
          cur = cur.parentElement;
        }
        return parseRgb(getComputedStyle(document.body).backgroundColor);
      }

      const selectors = [
        '.gh-header-title',
        '.timeline-comment-header .author',
        '.timeline-comment-header relative-time',
        '.discussion-sidebar-heading',
        '.tabnav-tab',
        '.Link--primary',
        '.Link--secondary',
        '.btn',
      ];
      const results = [];
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const fg = parseRgb(getComputedStyle(el).color);
        const bg = effectiveBg(el);
        if (fg && bg) {
          results.push({ sel, ratio: Number(ratio(fg, bg).toFixed(2)) });
        }
      }
      return {
        colorMode: document.documentElement.getAttribute('data-color-mode'),
        theme: document.documentElement.getAttribute('data-gh-warm-theme'),
        bodyBg: getComputedStyle(document.body).backgroundColor,
        results,
      };
    });
    assert.equal(darkResilience.colorMode, 'light');
    assert.equal(darkResilience.theme, 'warm-paper');
    assert.equal(darkResilience.bodyBg, 'rgb(247, 243, 235)');
    for (const item of darkResilience.results) {
      assert.ok(item.ratio >= 4.5, `Contrast too low for ${item.sel}: ${item.ratio}:1`);
    }
    await saveShot(ghAfterRestartOff, '13-pr-dark-resilience');
    log('Dark-mode resilience & contrast verified', JSON.stringify(darkResilience));

    // 7c. Test live theme switching across Sepia, Sandstone, and Warm Dark via popup
    log('7c. Test live switching between Sepia, Sandstone, and Warm Dark');
    const presetChecks = [
      {
        label: 'Sepia',
        id: 'sepia',
        scheme: 'light',
        bodyBg: 'rgb(242, 232, 213)',
        bodyFg: 'rgb(58, 46, 35)',
        shot: '14-pr-sepia',
      },
      {
        label: 'Sandstone',
        id: 'sandstone',
        scheme: 'light',
        bodyBg: 'rgb(239, 235, 228)',
        bodyFg: 'rgb(51, 48, 43)',
        shot: '15-pr-sandstone',
      },
      {
        label: 'Warm Dark',
        id: 'warm-dark',
        scheme: 'dark',
        bodyBg: 'rgb(31, 27, 24)',
        bodyFg: 'rgb(237, 228, 216)',
        shot: '16-pr-warm-dark',
      },
    ];

    for (const preset of presetChecks) {
      await popupAfterRestart.bringToFront();
      await popupAfterRestart.locator('button.theme-option', { hasText: preset.label }).click();
      await popupAfterRestart.waitForFunction(
        (expected) => document.getElementById('status-text')?.textContent === expected,
        `${preset.label} active`,
      );
      await ghAfterRestartOff.waitForFunction(
        (id) => document.documentElement.getAttribute('data-gh-warm-theme') === id,
        preset.id,
        { timeout: 5000 },
      );
      const metrics = await readThemeMetrics(ghAfterRestartOff);
      assert.equal(metrics.themeAttr, preset.id);
      assert.equal(metrics.schemeAttr, preset.scheme);
      assert.equal(metrics.bodyBg, preset.bodyBg);
      assert.equal(metrics.bodyFg, preset.bodyFg);
      await saveShot(ghAfterRestartOff, preset.shot);
      log(`Preset ${preset.label} verified`, JSON.stringify(metrics));
    }

    // Also verify Warm Dark code viewer rendering & contrast
    await ghAfterRestartOff.goto('https://github.com/octocat/Spoon-Knife/blob/main/index.html', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await ghAfterRestartOff.waitForSelector('html[data-gh-warm-theme="warm-dark"]', {
      timeout: 10000,
    });
    await ghAfterRestartOff.waitForTimeout(500);
    const warmDarkCode = await readThemeMetrics(ghAfterRestartOff);
    assert.equal(warmDarkCode.codeBg, 'rgb(36, 31, 27)');
    await saveShot(ghAfterRestartOff, '17-code-warm-dark');

    // Restart once more to verify Warm Dark preset & ON state persist across restarts
    await context.close();
    context = null;
    session = await launchExtensionContext(userDataDir);
    context = session.context;
    const ghAfterRestartOn = await context.newPage();
    await ghAfterRestartOn.goto('https://github.com/octocat/Hello-World', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await ghAfterRestartOn.waitForSelector('html[data-gh-warm-theme="warm-dark"]', {
      timeout: 10000,
    });
    const persistedOn = await readThemeMetrics(ghAfterRestartOn);
    assert.equal(persistedOn.bodyBg, 'rgb(31, 27, 24)');

    // Reset back to Warm Paper default check
    const finalPopup = await context.newPage();
    await finalPopup.goto(`chrome-extension://${session.extensionId}/popup/popup.html`, {
      waitUntil: 'domcontentloaded',
    });
    await finalPopup.locator('button.theme-option', { hasText: 'Warm Paper' }).click();
    await ghAfterRestartOn.waitForSelector('html[data-gh-warm-theme="warm-paper"]', {
      timeout: 5000,
    });

    assert.equal(extErrors.length, 0, `Unexpected SW errors: ${extErrors.join('; ')}`);
    log('ALL PLAYWRIGHT E2E CHECKS PASSED');
  } finally {
    if (context) {
      await context.close();
    }
    rmSync(userDataDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('[E2E] FAILED:', err);
  process.exit(1);
});
