import { chromium } from 'playwright';
import { readFileSync as read, existsSync as exists, readdirSync as ls } from 'node:fs';
const browser = await chromium.launch({
  headless: true,
  args: ['--disable-gpu', '--disable-webgl', '--disable-software-rasterizer'],
});
const page = await browser.newPage();
await page.route('**/*', (r) => {
  const url = new URL(r.request().url());
  const p = decodeURIComponent(url.pathname);
  if (p === '/') return r.fulfill({ contentType: 'text/html', body: '<html></html>' });
  const file = 'dist' + p;
  if (!exists(file)) {
    console.log('missing', file);
    return r.abort();
  }
  return r.fulfill({ path: file });
});
await page.goto('http://localhost/');
page.on('pageerror', (err) => console.log('PAGE', String(err).slice(0, 120)));
const games = Object.entries(JSON.parse(read('data/player.json'))).flatMap(([core, v]) =>
  v.platforms.flatMap((platform) => {
    if (['psp', 'dreamcast', 'ps1', 'n64'].includes(platform)) return [];
    return ls('dist/roms/' + platform).map((f) => ({ platform, core, rom: '/roms/' + platform + '/' + f }));
  }),
);
for (const g of games) {
  if (process.argv[2] && !process.argv.slice(2).includes(g.platform)) continue;
  const res = await page.evaluate(
    (g) =>
      new Promise((resolve) => {
        const w = new Worker('/console-worker.js', { type: 'module' });
        const timer = setTimeout(() => finish('TIMEOUT'), 20000);
        function finish(v) {
          w.terminate();
          clearTimeout(timer);
          resolve(v);
        }
        w.onerror = (e) => finish('error ' + e.message + ' ' + e.filename);
        let step = 0,
          last = 0,
          colors = 0,
          changed = 0,
          rate = 0,
          fps = 0,
          peak = 0;
        w.onmessage = ({ data: d }) => {
          if (d.type === 'error') return finish(d.message + ' ' + d.stack?.slice(0, 220));
          if (d.type === 'ready') {
            rate = d.rate;
            fps = d.fps;
          } else {
            const pixels = new Uint32Array(d.rgba.buffer);
            colors = Math.max(colors, new Set(pixels).size);
            let hash = 0;
            for (let i = 0; i < pixels.length; i += 7) hash = (Math.imul(hash, 31) + pixels[i]) | 0;
            if (hash !== last) changed++;
            last = hash;
            for (let v of d.audio) peak = Math.max(peak, Math.abs(v));
            if (step >= 6) return finish([d.width, d.height, colors, changed, peak, rate, fps].join(' '));
          }
          const frames = [
            { amiga: 1200, msx: 320, c64: 270, snes: 280 }[g.platform] || 140,
            8,
            45,
            40,
            35,
            40,
          ][step++];
          w.postMessage({
            frames,
            ports: [step === 2 ? { start: true } : step >= 4 ? { right: true, b: true } : {}],
            keys: step === 2 ? [40] : step >= 4 ? [79, 44] : [],
          });
        };
        w.postMessage({ type: 'boot', ...g });
      }),
    g,
  );
  const [width, height, colors, changes, peak] = res.split(' ').map(Number);
  // Reject silent or overloaded mixes in the bundled SNES games.
  if (g.platform === "snes" && !(peak > 500 && peak < 31000)) process.exitCode = 1;
  if (!(width > 0 && height > 0 && colors > 1 && changes > 1)) process.exitCode = 1;
  console.log(g.rom, res.replaceAll('\n', ' '));
}
await browser.close();
