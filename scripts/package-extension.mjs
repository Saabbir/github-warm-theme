import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = process.cwd();
const distDir = resolve(rootDir, 'dist');
const releaseDir = resolve(rootDir, 'release');

if (!existsSync(distDir)) {
  throw new Error('dist/ directory not found. Run `npm run build` first.');
}

const manifest = JSON.parse(
  readFileSync(resolve(distDir, 'manifest.json'), 'utf8'),
);

mkdirSync(releaseDir, { recursive: true });

const zipPath = resolve(releaseDir, `github-warm-theme-v${manifest.version}.zip`);
if (existsSync(zipPath)) {
  rmSync(zipPath);
}

execFileSync('zip', ['-r', zipPath, '.', '-x', '*.map', '*.DS_Store', '__MACOSX/*'], {
  cwd: distDir,
  stdio: 'inherit',
});

console.log(`Packaged extension archive at ${zipPath}`);
