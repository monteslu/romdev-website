// Fetch exact release archives at site build time. Updating pins requires a romdev checkout.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile, cp, readdir, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const json = async (path) => JSON.parse(await readFile(path, 'utf8'));
const pin = 'data/player.json',
  update = process.argv.includes('--update');
const manifest = update ? {} : await json(pin);
if (update) {
  const base = resolve('../romdev/packages');
  const { CORES } = await import(join(base, 'romdevtools/src/cores/registry.js'));
  const plugins = await json(join(base, 'romdevtools/src/plugins/official.json'));
  for (const { platform, pkg, coreName } of [
    { pkg: 'romdev-core-host', coreName: 'host' },
    ...Object.values(CORES),
  ]) {
    if (!manifest[coreName]) {
      const version = (
        await json(join(base, pkg, 'package.json')).catch(() => plugins.find((p) => p.pkg === pkg))
      ).version;
      const r = await fetch('https://registry.npmjs.org/' + pkg + '/' + version);
      if (!r.ok) throw Error(pkg + '@' + version + ' ' + r.status);
      const meta = await r.json();
      manifest[coreName] = {
        pkg,
        version,
        integrity: meta.dist.integrity,
        license: meta.license,
        platforms: [],
      };
    }
    if (platform) manifest[coreName].platforms.push(platform);
  }
  await writeFile(pin, JSON.stringify(manifest, null, 2) + '\n');
}
async function stage([core, { pkg, version, integrity, releaseTag }]) {
  const archive = pkg + '-' + version + '.tgz',
    cache = join('node_modules/.cache/romdev', archive);
  await mkdir('node_modules/.cache/romdev', { recursive: true });
  const bytes = await readFile(cache).catch(async () => {
    // A new plugin can be staged from the release archive while npm propagates.
    const url = releaseTag
      ? 'https://github.com/monteslu/romdev/releases/download/' + releaseTag + '/' + archive
      : 'https://registry.npmjs.org/' + pkg + '/-/' + archive;
    const res = await fetch(url);
    if (!res.ok) throw Error(archive + ' ' + res.status);
    return Buffer.from(await res.arrayBuffer());
  });
  if ('sha512-' + createHash('sha512').update(bytes).digest('base64') !== integrity)
    throw Error('Archive mismatch ' + archive);
  await writeFile(cache, bytes);
  const t = await mkdtemp(join(tmpdir(), 'web-core-'));
  try {
    const dest = 'static/play/' + core;
    await mkdir(dest, { recursive: true });
    const paths =
      core === 'host'
        ? ['package']
        : ['package/wasm/' + core + '_libretro.js', 'package/wasm/' + core + '_libretro.wasm'];
    if (core === 'ppsspp') paths.push('package/assets');
    if (core === 'bluemsx') paths.push('package/bios');
    if (core === 'vice_x64') paths.push('package/roms');
    const notices = execFileSync('tar', ['-tzf', cache], { encoding: 'utf8' })
      .split('\n')
      .filter((p) => /^package\/(?:licen[cs]e|notice|copying|ATARI800-COPYING|EMSCRIPTEN-LICENSE)[^/]*\/?$/i.test(p));
    execFileSync('tar', [
      '-xzf',
      cache,
      '-C',
      t,
      ...paths,
      ...(core === 'host' ? [] : ['package/README.md', ...notices]),
    ]);
    const src = join(t, 'package');
    for (const p of notices) await cp(join(t, p), join(dest, p.slice(8)), { recursive: true });
    await cp(join(src, 'README.md'), join(dest, 'README.md'));
    if (core === 'host') {
      for (const name of await readdir(src))
        if (name.endsWith('.js')) await cp(join(src, name), join(dest, name));
      return;
    }
    const file = join(src, 'wasm', core + '_libretro');
    let glue = await readFile(file + '.js', 'utf8');
    // The MEMFS plugin builds take a supplied binary. Skip the Node file loader in the browser.
    glue = glue.replace(/var ENVIRONMENT_IS_NODE\s*=\s*true;/, 'var ENVIRONMENT_IS_NODE=false;');
    if (core === 'ppsspp') {
      // PPSSPP creates the canvas inside its application pthread.
      glue = glue.replaceAll('ppsspp_libretro.js', 'core.js').replace(
        /var threads = await import\("node:worker_threads"\);[\s\S]*?Module\["romdev_nativeGles"\] = nativeGles;/g,
        `var adapter=await import("../host/glOptionalDep.js");
         var canvas=(await adapter.loadWebGl2Context())(w,h).canvas;
         Module["romdev_nativeGles"]=await adapter.loadNativeGles();`,
      );
      if (glue.includes('native-gles')) throw Error('Unexpected PPSSPP thread glue');
      await cp(src + '/assets/PPSSPP/compat.ini', dest + '/compat.ini');
    }
    await writeFile(dest + '/core.js', glue.replaceAll(core + '_libretro.wasm', 'core.wasm'));
    await cp(file + '.wasm', dest + '/core.wasm');
    const extras = core === 'bluemsx' ? 'bios' : core === 'vice_x64' ? 'roms' : null;
    if (extras) {
      await cp(join(src, extras), dest + '/files', { recursive: true });
      const files = await readdir(dest + '/files', { recursive: true, withFileTypes: true });
      await writeFile(
        dest + '/files.json',
        JSON.stringify(
          files
            .filter((f) => f.isFile())
            .map((f) => join(f.parentPath, f.name).slice((dest + '/files/').length)),
        ),
      );
    }
  } finally {
    await rm(t, { recursive: true, force: true });
  }
}
const pending = Object.entries(manifest);
await Promise.all(
  [1, 2, 3].map(async () => {
    while (pending.length) await stage(pending.shift());
  }),
);
// sync32 only consumes in-memory cartridges. Reuse Emscripten's matching
// MEMFS path routines from a5200 instead of installing NODERAWFS over FS.
await cp('scripts/browser-gl.mjs', 'static/play/host/glOptionalDep.js');
for (const core of ['s32core', 'flycast'])
  if (manifest[core]) {
    const name = 'static/play/' + core + '/core.js';
    const fs = await readFile('static/play/a5200/core.js', 'utf8');
    let code = await readFile(name, 'utf8');
    function section(text, start, end) {
      const a = text.indexOf(start),
        b = text.indexOf(end, a);
      if (a < 0 || b < 0) throw Error('Emscripten filesystem glue changed');
      return text.slice(a, b);
    }
    code = code
      .replace(section(code, 'var nodePath=require("path")', 'var UTF8Decoder='), () =>
        section(fs, 'var PATH=', 'var UTF8Decoder='),
      )
      .replace(
        /if\(!ENVIRONMENT_IS_NODE\)\{throw new Error\("NODERAWFS.*?FS\[_key\]=_wrapNodeError\(NODERAWFS\[_key\]\)\}/,
        '',
      );
    await writeFile(name, code.replace('FS.staticInit();', 'FS.staticInit();Module.FS=FS;'));
  }
