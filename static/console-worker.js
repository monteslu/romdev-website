// One game per worker. Terminating it frees the core, filesystem and framebuffers together.
import { LibretroHost } from '/play/host/LibretroHost.js';
const host = new LibretroHost();
let platform;
async function get(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error('Could not load ' + path);
  return new Uint8Array(await response.arrayBuffer());
}
async function boot(config) {
  platform = config.platform;
  const dir = '/play/' + config.core + '/';
  const proxied = platform === 'psp';
  const hwRender = ['psp', 'dreamcast', 'ps1', 'n64'].includes(platform);
  const [{ default: factory }, wasmBinary, bytes] = await Promise.all([
    import(dir + 'core.js'),
    hwRender && !proxied ? null : get(dir + 'core.wasm'),
    get(config.rom),
  ]);
  await host.loadCore({
    factory,
    wasmBinary,
    io: false,
    platform,
    hwRender,
    proxied,
    wasmPath: hwRender && !proxied ? new URL(dir + 'core.wasm', location.href).href : undefined,
  });
  const systemFiles = {};
  if (platform === 'msx' || platform === 'c64') {
    const files = await (await fetch(dir + 'files.json')).json();
    await Promise.all(
      files.map(async (file) => {
        const data = await get(dir + 'files/' + file);
        if (platform === 'c64') host.mod.FS.writeFile('/' + file, data);
        else systemFiles[file] = data;
      }),
    );
  }
  if (proxied) {
    const mod = host.mod,
      ini = await get(dir + 'compat.ini');
    const path = new TextEncoder().encode('/system/PPSSPP/compat.ini\0');
    const ptr = mod._malloc(path.length + ini.length);
    try {
      mod.HEAPU8.set(path, ptr);
      mod.HEAPU8.set(ini, ptr + path.length);
      mod._romdev_app_fs_write(ptr, ptr + path.length, ini.length);
      host.state.systemDir = '/system';
    } finally {
      mod._free(ptr);
    }
  }
  const coreOptions = proxied
    ? { ppsspp_cpu_core: 'IR Interpreter', ppsspp_cropto16x9: 'disabled' }
    : undefined;
  await host.loadMedia({ platform, bytes, virtualName: config.rom, systemFiles, coreOptions });
  self.postMessage({ type: 'ready', fps: host.status.coreFps, rate: host.status.audioSampleRate });
}
function advance({ ports, frames, keys, pointer }) {
  host.setInput({ ports, keys, ...(pointer ? { pointer } : {}) });
  host.stepFrames(frames);
  const { width, height, rgba } = host.screenshotRgba();
  const chunks = host.state.audioRing.splice(0);
  const audio = new Int16Array(chunks.reduce((n, c) => n + c.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    audio.set(chunk, offset);
    offset += chunk.length;
  }
  self.postMessage({ type: 'frame', width, height, rgba, audio }, [rgba.buffer, audio.buffer]);
}
self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'boot') await boot(data);
    else advance(data);
  } catch (e) {
    self.postMessage({ type: 'error', message: String(e), stack: e.stack });
  }
};
