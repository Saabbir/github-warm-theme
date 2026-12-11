import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const ICONS_DIR = resolve(ROOT, 'public/icons');
const CHROME_PATH =
  process.env.CHROME_EXECUTABLE_PATH ??
  `${process.env.HOME}/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;

function buildIconSvg(size) {
  const strokeWidth = size === 16 ? 1.25 : size === 48 ? 3 : 6;
  const inset = strokeWidth / 2;
  const rectSize = size - strokeWidth;
  const radius = Math.round(size * 0.24);

  // Center the 24x24 GitHub mark inside a warm paper tile with terracotta framing.
  const markScale = (size * 0.62) / 24;
  const markOffset = (size - 24 * markScale) / 2;

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <defs>
        <linearGradient id="warmBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FBF7EE" />
          <stop offset="55%" stop-color="#F2E7D5" />
          <stop offset="100%" stop-color="#E7D4BA" />
        </linearGradient>
        <radialGradient id="warmGlow" cx="50%" cy="42%" r="52%">
          <stop offset="0%" stop-color="#B66B45" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#B66B45" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect
        x="${inset}"
        y="${inset}"
        width="${rectSize}"
        height="${rectSize}"
        rx="${radius}"
        fill="url(#warmBg)"
        stroke="#B66B45"
        stroke-width="${strokeWidth}"
      />
      <rect
        x="${inset}"
        y="${inset}"
        width="${rectSize}"
        height="${rectSize}"
        rx="${radius}"
        fill="url(#warmGlow)"
      />
      <g transform="translate(${markOffset}, ${markOffset}) scale(${markScale})">
        <path
          fill="#38332D"
          d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"
        />
      </g>
    </svg>
  `;
}

async function main() {
  mkdirSync(ICONS_DIR, { recursive: true });
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--headless=new'],
  });

  try {
    for (const size of [16, 48, 128]) {
      const page = await browser.newPage({
        viewport: { width: size, height: size },
        deviceScaleFactor: 1,
      });
      await page.setContent(
        `<!DOCTYPE html><html><body style="margin:0;background:transparent;overflow:hidden;">${buildIconSvg(size)}</body></html>`,
      );
      const outPath = resolve(ICONS_DIR, `icon-${size}.png`);
      await page.screenshot({ path: outPath, omitBackground: true });
      await page.close();
      console.log(`Generated ${outPath} (${size}x${size})`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
