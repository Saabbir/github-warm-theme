import { chromium } from 'playwright';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = resolve(ROOT, 'dist');
const STORE_ASSETS_DIR = resolve(ROOT, 'store-assets');
const CHROME_PATH =
  process.env.CHROME_EXECUTABLE_PATH ??
  `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;

async function main() {
  if (!existsSync(DIST_DIR)) {
    throw new Error('dist/ not found. Run `npm run build` first.');
  }

  mkdirSync(STORE_ASSETS_DIR, { recursive: true });
  const userDataDir = mkdtempSync(resolve(tmpdir(), 'ghwt-store-shots-'));

  const context = await chromium.launchPersistentContext(userDataDir, {
    executablePath: CHROME_PATH,
    headless: false,
    args: [
      `--disable-extensions-except=${DIST_DIR}`,
      `--load-extension=${DIST_DIR}`,
      '--headless=new',
      '--no-first-run',
      '--no-default-browser-check',
    ],
    viewport: { width: 1280, height: 800 },
  });

  try {
    const page = await context.newPage();

    const shots = [
      {
        file: 'screenshot-1-code-viewer.png',
        url: 'https://github.com/octocat/Spoon-Knife/blob/main/index.html',
      },
      {
        file: 'screenshot-2-pull-request.png',
        url: 'https://github.com/octocat/Hello-World/pull/6',
      },
      {
        file: 'screenshot-3-commit-diff.png',
        url: 'https://github.com/octocat/Hello-World/commit/7fd1a60b01f91b314f59955a4e4d4e80d8edf11d',
      },
      {
        file: 'screenshot-4-repository-home.png',
        url: 'https://github.com/octocat/Hello-World',
      },
      {
        file: 'screenshot-5-profile-contributions.png',
        url: 'https://github.com/octocat',
      },
    ];

    for (const shot of shots) {
      await page.goto(shot.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForSelector('html[data-gh-warm-theme="warm-paper"]', { timeout: 10000 });
      await page.waitForTimeout(800);
      const outPath = resolve(STORE_ASSETS_DIR, shot.file);
      await page.screenshot({ path: outPath, fullPage: false });
      console.log(`Captured ${outPath} (1280x800)`);
    }
  } finally {
    await context.close();
    rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
