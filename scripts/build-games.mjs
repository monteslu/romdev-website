// Build in small batches to release toolchain memory between groups.
import { mkdtemp, rm, writeFile, mkdir, readFile, copyFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const tools = resolve(process.env.ROMDEV_DIR || '../romdev', 'packages/romdevtools');
const { buildToolRegistry, runTool } = await import(pathToFileURL(join(tools, 'src/http/tool-registry.js')));
const key = 'site-starters',
  reg = buildToolRegistry(key);
async function call(tool, args) {
  const r = await runTool(reg.get(tool), args, key);
  if (!r.ok) throw new Error(r.error);
  return r.result;
}
const out = resolve('static/roms');
await mkdir(out, { recursive: true });
const bonus = JSON.parse(await readFile('data/bonus.json', 'utf8'));
const rows = (await call('examples', { op: 'list' })).examples.filter(
  (g) => g.kind === 'game' || Object.hasOwn(bonus, g.example),
);
let failed = false;
if (!process.argv[2]) {
  const ids = rows
    .map((g) => g.example)
    .filter((id) => !id.endsWith('/3d'))
    .concat(rows.map((g) => g.example).filter((id) => id.endsWith('/3d')));
  for (let i = 0; i < ids.length; i += 7)
    execFileSync(process.execPath, [process.argv[1], ...ids.slice(i, i + 7)], { stdio: 'inherit' });
} else
  for (const id of process.argv.slice(2)) {
    if (!rows.some((g) => g.example === id)) throw Error('Not a game: ' + id);
    const platform = id.split('/')[0];
    const dir = await mkdtemp(join(tmpdir(), 'site-romdev-'));
    try {
      const fork = await call('examples', {
        op: 'fork',
        example: id,
        name:
          rows
            .find((r) => r.example === id)
            .description.split(' - ')[0]
            .replace(/[^A-Za-z0-9 ]/g, '')
            .trim()
            .slice(0, 20) || 'Game',
        path: join(dir, 'game'),
      });
      // Match the gallery preview until the next PS2 plugin release.
      if (id === 'ps2/prism') await copyFile('static/src/prism.c', fork.sourceFile);
      const build = await call('build', { output: 'project', platform, path: fork.path });
      if (!build.ok) throw Error(build.logTail || JSON.stringify(build).slice(-750));
      const file = id + extname(build.outputPath);
      await mkdir(join(out, platform), { recursive: true });
      await copyFile(build.outputPath, join(out, file));
      console.log(id, file, build.binaryBytes);
    } catch (err) {
      failed = true;
      console.error('FAIL', id, err.message.slice(-520));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
process.exit(failed ? 1 : 0);
