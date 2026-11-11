import { readFile, readdir, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { extensionFiles } from './extension-files.mjs';

const extension = new URL('../extension/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('manifest.json', extension), 'utf8'));
assert.equal(manifest.manifest_version, 3);
const project = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
assert.equal(manifest.version, project.version, 'Keep package.json and manifest.json versions in sync.');
assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
assert.ok(manifest.description.length > 0 && manifest.description.length <= 132, 'The store description must be 1–132 characters.');
assert.equal(project.license, 'MIT');
assert.equal(manifest.background.type, 'module');
const references = [manifest.background.service_worker, ...Object.values(manifest.icons), ...Object.values(manifest.action.default_icon)];
for (const file of [...new Set([...references, ...extensionFiles])]) {
  assert.ok(extensionFiles.includes(file), `Missing release allowlist entry: ${file}`);
  await access(new URL(file, extension));
}
for (const file of await readdir(extension)) {
  if (!file.endsWith('.js')) continue;
  const result = spawnSync(process.execPath, ['--check', new URL(file, extension).pathname], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}
for (const [size, file] of Object.entries(manifest.icons)) {
  const png = await readFile(new URL(file, extension));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), Number(size));
  assert.equal(png.readUInt32BE(20), Number(size));
}
console.log('Manifest references, PNG dimensions, and JavaScript syntax are valid.');
