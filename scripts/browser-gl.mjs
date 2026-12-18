// Use the core's Emscripten WebGL 2 context in a dedicated worker.
let canvas, gl;
export async function loadWebGl2Context() {
  return (width, height) => {
    canvas = new OffscreenCanvas(width, height);
    gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: true,
      stencil: true,
      preserveDrawingBuffer: true,
    });
    if (!gl) throw Error('WebGL 2 unavailable');
    return { canvas, ctxId: 1 };
  };
}
export async function loadNativeGles() {
  return new Proxy(
    {
      makeCurrent() {},
      resizeContext(w, h) {
        canvas.width = w;
        canvas.height = h;
      },
      destroyContext() {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      },
      glBindFramebuffer(target, id) {
        gl.bindFramebuffer(target, id || null);
      },
    },
    {
      get(t, k) {
        if (k in t) return t[k];
        if (typeof k !== 'string' || !k.startsWith('gl')) return;
        const fn = gl[k[2].toLowerCase() + k.slice(3)];
        if (typeof fn === 'function') return fn.bind(gl);
      },
    },
  );
}
