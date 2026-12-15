import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');

function readPngSize(filePath: string): { width: number; height: number } {
  const buf = readFileSync(filePath);
  // PNG IHDR chunk starts at byte 8 (4-byte length, 4-byte 'IHDR', 4-byte width, 4-byte height)
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('MV3 build integrity', () => {
  it('validates manifest.json, referenced files, icon dimensions, CSP, and CSS scoping', () => {
    const manifestPath = resolve(distDir, 'manifest.json');
    expect(existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      manifest_version: number;
      permissions: string[];
      host_permissions: string[];
      icons: Record<string, string>;
      action: { default_popup: string; default_icon: Record<string, string> };
      background: { service_worker: string };
      content_scripts: Array<{ css: string[]; js: string[]; matches: string[] }>;
    };

    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions).toEqual(['storage']);
    expect(manifest.host_permissions).toEqual([
      'https://github.com/*',
      'https://gist.github.com/*',
    ]);

    for (const [sizeStr, relPath] of Object.entries(manifest.icons)) {
      const fullPath = resolve(distDir, relPath);
      expect(existsSync(fullPath)).toBe(true);
      const expected = Number(sizeStr);
      expect(readPngSize(fullPath)).toEqual({ width: expected, height: expected });
    }

    for (const relPath of Object.values(manifest.action.default_icon)) {
      expect(existsSync(resolve(distDir, relPath))).toBe(true);
    }

    expect(existsSync(resolve(distDir, manifest.action.default_popup))).toBe(true);
    expect(existsSync(resolve(distDir, manifest.background.service_worker))).toBe(true);

    for (const cs of manifest.content_scripts) {
      for (const cssPath of cs.css) {
        expect(existsSync(resolve(distDir, cssPath))).toBe(true);
      }
      for (const jsPath of cs.js) {
        expect(existsSync(resolve(distDir, jsPath))).toBe(true);
      }
    }

    // Content script must be a self-contained classic bundle (no ES module import/export).
    const contentJs = readFileSync(resolve(distDir, 'content/content.js'), 'utf8');
    expect(contentJs).not.toMatch(/^\s*import\s/m);
    expect(contentJs).not.toMatch(/^\s*export\s/m);

    // Popup HTML must comply with MV3 CSP (no inline script bodies or inline event handlers).
    const popupHtml = readFileSync(resolve(distDir, 'popup/popup.html'), 'utf8');
    expect(popupHtml).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/i);
    expect(popupHtml).not.toMatch(/\son[a-z]+=/i);

    // Theme CSS should avoid !important and include all 4 theme presets.
    const themeCss = readFileSync(resolve(distDir, 'styles/theme.css'), 'utf8');
    expect(themeCss).not.toContain('!important');
    expect(themeCss).toContain('data-gh-warm-theme');
    expect(themeCss).toContain('data-gh-warm-theme="warm-paper"');
    expect(themeCss).toContain('data-gh-warm-theme="sepia"');
    expect(themeCss).toContain('data-gh-warm-theme="sandstone"');
    expect(themeCss).toContain('data-gh-warm-theme="warm-dark"');

    // CWS compliance: manifest description <= 132 chars, no dev/source-map files in dist.
    const fullManifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      description: string;
    };
    expect(fullManifest.description.length).toBeLessThanOrEqual(132);
    expect(existsSync(resolve(distDir, 'README.md'))).toBe(false);
    expect(existsSync(resolve(distDir, 'CHROMEWEBSTORE.md'))).toBe(false);
  });
});
