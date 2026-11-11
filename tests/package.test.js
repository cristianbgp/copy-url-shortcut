import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { readFile, utimes } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
function command(file, args, encoding = 'utf8') {
  const result = spawnSync(file, args, { cwd: root, encoding });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
}

test('store ZIP contains the exact runtime files at its root, with original contents and a matching checksum', async () => {
  // Catches accidentally shipping the repository, omitting imports, or wrapping
  // manifest.json in an extension/ directory that the store cannot load.
  command(process.execPath, ['scripts/package.mjs']);
  const sourceManifest = await readFile(new URL('../extension/manifest.json', import.meta.url), 'utf8');
  const filename = `copy-url-shortcut-${JSON.parse(sourceManifest).version}.zip`;
  const zip = `dist/${filename}`;
  const entries = command('unzip', ['-Z1', zip]).trim().split('\n').sort();
  assert.deepEqual(entries, [
    'LICENSE', 'background.js', 'clipboard.js', 'feedback.js',
    'icons/icon-128.png', 'icons/icon-16.png', 'icons/icon-32.png', 'icons/icon-48.png',
    'manifest.json', 'offscreen.html', 'offscreen.js',
  ].sort());
  command('unzip', ['-t', zip]);
  for (const entry of entries) {
    const source = new URL(entry === 'LICENSE' ? '../LICENSE' : `../extension/${entry}`, import.meta.url);
    assert.deepEqual(command('unzip', ['-p', zip, entry], null), await readFile(source), `${entry} must match its source.`);
  }
  const bytes = await readFile(new URL(`../${zip}`, import.meta.url));
  const digest = createHash('sha256').update(bytes).digest('hex');
  assert.equal(await readFile(new URL(`../${zip}.sha256`, import.meta.url), 'utf8'), `${digest}  ${filename}\n`);

  // Source modification times differ between clones and must not change a release.
  const file = new URL('../extension/background.js', import.meta.url);
  const { stat } = await import('node:fs/promises');
  const before = await stat(file);
  try {
    await utimes(file, new Date('2025-02-03T12:34:56Z'), new Date('2025-02-03T12:34:56Z'));
    command(process.execPath, ['scripts/package.mjs']);
    assert.deepEqual(await readFile(new URL(`../${zip}`, import.meta.url)), bytes);
  } finally {
    await utimes(file, before.atime, before.mtime);
  }
});
