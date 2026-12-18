const keys = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Enter: 'start',
  ShiftLeft: 'select',
  ShiftRight: 'select',
  KeyZ: 'b',
  Space: 'b',
  KeyX: 'a',
  KeyA: 'y',
  KeyS: 'x',
  KeyQ: 'l',
  KeyW: 'r',
};
const second = {
  KeyI: 'up',
  KeyJ: 'left',
  KeyL: 'right',
  KeyK: 'down',
  KeyN: 'b',
  KeyM: 'a',
  Digit2: 'start',
};
const hid = { left: 80, right: 79, up: 82, down: 81, start: 40, b: 44, a: 29, select: 41, x: 27, y: 6 };
function gamepads(ports) {
  for (const [i, pad] of Array.from(navigator.getGamepads?.() || [])
    .filter(Boolean)
    .slice(0, 2)
    .entries()) {
    const p = ports[i];
    [
      'b',
      'a',
      'y',
      'x',
      'l',
      'r',
      'l2',
      'r2',
      'select',
      'start',
      null,
      null,
      'up',
      'down',
      'left',
      'right',
    ].forEach((name, n) => {
      if (name && pad.buttons[n]?.pressed) p[name] = true;
    });
    if (pad.axes[0] < -0.45) p.left = true;
    if (pad.axes[0] > 0.45) p.right = true;
    if (pad.axes[1] < -0.45) p.up = true;
    if (pad.axes[1] > 0.45) p.down = true;
  }
}
export function installPlayer(selected) {
  const box = document.querySelector('#player');
  const { platform, core } = box.dataset;
  const get = (selector) => box.querySelector(selector);
  const canvas = get('canvas'),
    ctx = canvas.getContext('2d', { alpha: false });
  const notice = get('#message'),
    pause = get('#pause-game'),
    volume = get('#volume');
  let worker,
    audio,
    gain,
    next = 0,
    animation,
    timeout,
    busy = false,
    paused = false,
    ready = false;
  let rate,
    fps,
    previous,
    accum,
    pointer = null;
  const held = new Set(),
    touches = new Map(),
    taps = new Set();
  function clear() {
    held.clear();
    touches.clear();
    taps.clear();
    pointer = null;
    box.querySelectorAll('[data-button]').forEach((el) => el.classList.remove('pressed'));
  }
  function stop() {
    clearTimeout(timeout);
    cancelAnimationFrame(animation);
    worker?.terminate();
    worker = null;
    audio?.close().catch(() => {});
    audio = null;
    busy = paused = ready = false;
    next = 0;
    clear();
  }
  function status(text) {
    notice.textContent = text;
    notice.hidden = !text;
  }
  function fail(error) {
    console.error(error);
    stop();
    status(
      String(error?.message).includes('WebGL')
        ? 'This game needs WebGL 2. Enable hardware acceleration or download the ROM.'
        : 'Could not start this game. Retry with Restart or download the ROM.',
    );
  }
  function setPaused(value) {
    if (!ready) return;
    paused = value;
    clear();
    if (value) audio?.suspend();
    else audio?.resume();
    pause.textContent = paused ? 'Resume' : 'Pause';
    status(paused ? 'Paused' : '');
    previous = performance.now();
    accum = 0;
  }
  function sound(data) {
    if (!audio || !data.length || !rate || paused || audio.state !== 'running') return;
    const buffer = audio.createBuffer(2, data.length / 2, rate);
    for (let ch = 0; ch < 2; ch++) {
      const samples = buffer.getChannelData(ch);
      for (let i = 0; i < samples.length; i++) samples[i] = data[2 * i + ch] / 32768;
    }
    const node = audio.createBufferSource();
    node.buffer = buffer;
    node.connect(gain);
    if (next < audio.currentTime) next = audio.currentTime + 0.045;
    if (next - audio.currentTime > 0.2) return;
    node.start(next);
    next += buffer.duration;
  }
  function tick(now) {
    animation = requestAnimationFrame(tick);
    if (paused || !ready) return;
    accum = Math.min(4, accum + (Math.max(0, now - previous) * fps) / 1000);
    previous = now;
    if (busy || accum < 1) return;
    const frames = Math.floor(accum);
    accum -= frames;
    const ports = [{}, {}];
    for (const k of held) ports[second[k] ? 1 : 0][keys[k] || second[k]] = true;
    for (const key of [...touches.values(), ...taps]) ports[0][key] = true;
    taps.clear();
    gamepads(ports);
    const codes =
      platform === 'dos'
        ? Object.keys(ports[0])
            .map((k) => hid[k])
            .filter(Boolean)
        : undefined;
    worker.postMessage({ frames, ports, keys: codes, pointer });
    busy = true;
  }
  function start() {
    stop();
    const { title, rom, id } = selected().dataset;
    get('#playing').textContent = title;
    pause.textContent = 'Pause';
    status('Loading ' + title + '…');
    const action =
      platform === 'dos' ? 'Space to act · Enter to start' : 'Z = B · X = A · Enter = Start · Shift = Select';
    const two = id.endsWith('shmup_2p') ? ' · P2 uses I J K L and N M' : '';
    get('#controls').textContent = 'Arrows to move · ' + action + two + ' · P pauses';
    canvas.width = 320;
    canvas.height = 224;
    canvas.focus();
    try {
      if (platform === 'psp' && !window.crossOriginIsolated) {
        status('PSP needs an isolated browser tab. Open romdev.org directly or download the ROM.');
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        audio = new AC();
        gain = audio.createGain();
        gain.gain.value = Number(volume.value);
        gain.connect(audio.destination);
        audio.resume().catch(() => {});
      }
      const w = (worker = new Worker('/console-worker.js', { type: 'module' }));
      timeout = setTimeout(() => fail('Loading timed out'), 45000);
      w.onerror = (err) => {
        if (worker === w) fail(err);
      };
      w.onmessage = ({ data: d }) => {
        if (worker !== w) return;
        if (d.type === 'error') return fail(d);
        if (d.type === 'ready') {
          fps = d.fps || 60;
          rate = d.rate;
          ready = true;
          previous = performance.now();
          accum = 1;
          animation = requestAnimationFrame(tick);
          return;
        }
        clearTimeout(timeout);
        busy = false;
        if (!paused) status('');
        if (canvas.width !== d.width || canvas.height !== d.height) {
          canvas.width = d.width;
          canvas.height = d.height;
        }
        ctx.putImageData(new ImageData(new Uint8ClampedArray(d.rgba.buffer), d.width, d.height), 0, 0);
        sound(d.audio);
      };
      w.postMessage({ type: 'boot', core, rom, platform });
    } catch (error) {
      fail(error);
    }
  }
  document.querySelector('#launch').onclick = () => {
    document.querySelector('#display video')?.pause();
    box.showModal();
    start();
  };
  box.onclose = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    stop();
  };
  get('#leave').onclick = () => box.close();
  get('#restart').onclick = start;
  pause.onclick = () => setPaused(!paused);
  volume.oninput = () => {
    if (audio) gain.gain.value = Number(volume.value);
  };
  const full = get('#enlarge');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : get('.player-body')
          .requestFullscreen()
          .catch(() => {
            full.hidden = true;
          });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && box.open) setPaused(true);
  });
  window.addEventListener('blur', clear);
  box.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.code === 'KeyP') {
      if (!e.repeat) setPaused(!paused);
      return;
    }
    if (!(keys[e.code] || second[e.code])) return;
    if (e.target === volume && e.code.startsWith('Arrow')) return;
    if (
      e.target.tagName === 'BUTTON' &&
      ['Enter', 'Space'].includes(e.code) &&
      e.target.matches(':focus-visible')
    )
      return;
    e.preventDefault();
    held.add(e.code);
    if (!e.repeat && keys[e.code]) taps.add(keys[e.code]);
  });
  box.addEventListener('keyup', (e) => held.delete(e.code));
  for (const button of box.querySelectorAll('[data-button]')) {
    button.onpointerdown = (e) => {
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      const key = button.dataset.button;
      touches.set(e.pointerId, key);
      taps.add(key);
      button.classList.add('pressed');
    };
    button.onlostpointercapture = (e) => {
      touches.delete(e.pointerId);
      button.classList.remove('pressed');
    };
  }
  if (platform === 'nds') {
    function stylus(e) {
      const r = canvas.getBoundingClientRect(),
        scale = Math.min(r.width / 256, r.height / 384);
      const x = Math.floor((e.clientX - r.left - r.width / 2) / scale + 128),
        y = Math.floor((e.clientY - r.top - r.height / 2) / scale);
      pointer = x >= 0 && x < 256 && y >= 0 && y < 192 ? { x, y } : { x: 0, y: 0, active: false };
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      stylus(e);
    };
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) stylus(e);
    };
    canvas.onlostpointercapture = () => {
      pointer = { x: 0, y: 0, active: false };
    };
  }
}
