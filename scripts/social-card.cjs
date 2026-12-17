// Optional manual render with Playwright and Chromium. No server required.
const {chromium} = require('playwright');
const fs = require('node:fs');
const config = require('../config');

(async () => {
  const browser = await chromium.launch({args: ['--disable-gpu']});
  try {
    const page = await browser.newPage({viewport: {width: 1200, height: 630}});
    const shots = ['psp','snes','genesis','saturn','dos','gbc'];
    await page.route('https://romdev.org/**', request =>
      request.fulfill({path: 'static' + new URL(request.request().url()).pathname}));
    await page.setContent(`
      <base href="https://romdev.org/">
      <link rel="stylesheet" href="/css/style.css">
      <style>
        body { display:grid;grid-template-columns: 610px 1fr;align-items:center;height:630px;
          background:var(--plum);color:white }
        main { padding:0 20px 0 56px }
        .brand { font-size:50px;gap:20px }
        .pads { scale:1.5 }
        h1 { font-size:58px;line-height:1.09;margin:44px 0 24px }
        p { font:500 30px/1.3 Jost;color:#e2dff6 }
        .cmd { background:#141126;font-size:27px;width:fit-content;padding:13px 22px;margin-top:34px }
        aside { display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-right:26px }
        img { width:277px;height:186px;object-fit:fill;border-radius:12px;image-rendering:pixelated }
      </style>
      <main>
        <div class="brand"><span class="pads"><i></i><i></i><i></i><i></i></span>romdev</div>
        <h1>${config.tagline}</h1>
        <p>Build, play and debug games<br>on ${config.platformCount} retro platforms.</p>
        <div class="cmd"><span class="dollar">$</span>${config.install}</div>
      </main>
      <aside>${shots.map(id=>`<img src="${config.shot(id)}">`).join('')}</aside>
    `);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(i=>i.decode()));
    });
    const png = await page.screenshot();
    fs.writeFileSync('static/img/og.png', png);
  } finally {
    await browser.close();
  }
})();
