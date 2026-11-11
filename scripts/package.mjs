import './check.mjs';
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, utimes, chmod } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFile } from 'node:fs/promises';
import { extensionFiles } from './extension-files.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(await readFile(join(root, 'extension/manifest.json'), 'utf8'));
const name = `copy-url-shortcut-${manifest.version}.zip`;
const dist = join(root, 'dist');
const archive = join(dist, name);
const temporaryArchive = join(dist, `.copy-url-shortcut-${manifest.version}-${process.pid}.zip`);
const staging = await mkdtemp(join(tmpdir(), 'copy-url-release-'));
const files = ['LICENSE', ...extensionFiles].sort();

try {
  await mkdir(dist, { recursive: true });
  for (const file of files) {
    const source = file === 'LICENSE' ? join(root, file) : join(root, 'extension', file);
    const destination = join(staging, file);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(source, destination);
    await chmod(destination, 0o644);
    // Normalize input timestamps and permissions so separate clones package alike.
    await utimes(destination, new Date('2000-01-01T00:00:00Z'), new Date('2000-01-01T00:00:00Z'));
  }
  try {
    execFileSync('zip', ['-X', '-q', '-9', temporaryArchive, ...files], {
      cwd: staging,
      env: { ...process.env, TZ: 'UTC' },
      stdio: 'pipe',
    });
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('Packaging requires the zip command. Install Info-ZIP, then run npm run package again.');
    throw error;
  }
  await rename(temporaryArchive, archive);
  const digest = createHash('sha256').update(await readFile(archive)).digest('hex');
  await writeFile(`${archive}.sha256`, `${digest}  ${name}\n`);
  console.log(`Created dist/${name} (${files.length} files, manifest.json at the ZIP root).`);
  console.log(`SHA-256: ${digest}`);
} finally {
  await rm(staging, { recursive: true, force: true });
  await rm(temporaryArchive, { force: true });
}
