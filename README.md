# romdev website

Marketing site for [romdev](https://github.com/monteslu/romdev): `npx romdevtools`.
8-bit styled, built with [sitemill](https://github.com/monteslu/sitemill).

## Development

```bash
npm install
npm start
```

Site runs at http://localhost:8080 (build + dev server). Use `npm run dev` to
also rebuild on file changes.

## Structure

```
config.js       # Site config: install command, links, the published version and the system list
pages/          # EJS templates → HTML pages
  index.ejs     # Hero + how-it-works + feature cards
  systems.ejs   # system grid (29 platforms grouped by hardware, plus wasmcart and jsgame)
  features.ejs  # The full tool surface
partials/       # Shared header (nav + fonts) and footer
static/         # copied to dist/: css/style.css, llms.txt (setup steps for agents),
                # fonts/ (Jost, Chakra Petch, Pixelify Sans, JetBrains Mono: latin woff2, SIL OFL, self-hosted),
                # img/games/ (frames of romdev's example games, captured through romdev),
                # video/ (gameplay with sound recorded through romdev),
                # img/loop/ (the home page session: gb/platformer forked, edited and played
                # through romdev), img/features/ and img/og.png (the social card, rendered
                # from the same frames)
dist/           # Generated output (gitignored)
```

## Build

```bash
npm run build
```

Output goes to `dist/`, deployable to GitHub Pages, Cloudflare Pages, Netlify,
Vercel, or any static host.

## Editing

- **Site-wide values** (install command, version, links) live in `config.js`.
- **Content** is plain EJS in `pages/`. Each page carries its own frontmatter in
  the leading `<%# { ... } %>` comment (title + description for SEO).
- **The system list** in `config.js` is a data array: add a row to
  update the grid.
- **Styling** is one hand-written stylesheet at `static/css/style.css`.

## System pages

Run `npm run build` to generate the system routes, sitemap and static site. Deployment only needs this repository. Each route uses `partials/system.ejs`, the matching entry in `config.js`, hardware notes in `data/hardware.js` and the checked-in catalog.

For a release, set the version in config.js, then run `npm run catalog -- ../romdev` with a matching romdev checkout and its workspace dependencies installed. This reads the official examples and capabilities through the tool registry, without starting a server. Review changes to starter IDs, target support and documentation paths.

Use romdev gameplay captures in `static/img/<system>/<genre>.png`. Matching MP4s in `static/video/<system>/<genre>.mp4` enable playback. The build checks every genre for a screenshot and the 18 Fox Hollow starters for gameplay clips. Neon Pass also uses the homepage recording. Test a gallery selection and its copyable prompt after changing media.

## Social preview

Run `node scripts/social-card.cjs` with Playwright and Chromium available to render `static/img/og.png` from the site fonts, current platform count and six game captures. This optional step is separate from the site build. Refresh the preview URL in `partials/header.ejs` when the artwork changes.

## Browser games

Select a starter on a system page and choose **Play now**. The browser loads one romdev core in a dedicated worker. Closing the player releases it and discards game state. Arrow keys move, Z and X map to B and A, Enter starts and P pauses. Touch controls and gamepads work too. Use **Copy link** to share the selected game, for example [Fox Hollow on Atari 5200](https://romdev.org/systems/atari5200/#fox-hollow).

The build needs Node 22+, tar and npm registry access. It checks the SHA-512 pins in `data/player.json` before extracting cores into the generated `static/play/` directory. Deploy `dist/` with the rules in `static/_headers`. PSP needs cross-origin isolation for its worker threads. PSP, PS1, Nintendo 64 and Dreamcast need WebGL 2.

- Run `npm test` for the build, asset inventory and links. With Playwright Chromium installed, run `npm run test:play` for a desktop and mobile-width smoke test. Run `npm run test:frames` to check for moving frames across the software-rendered games. Check the four WebGL platforms separately on a GPU host.
- Run `node scripts/cores.mjs --update` against the adjacent romdev checkout to refresh published core pins.
- Run `npm run games` to rebuild the ROMs through romdev or `npm run games -- atari5200/3d` for one game. Commit the ROMs and matching captures. Only game entries and reviewed playable extras in `data/bonus.json` belong in the gallery. Keep hardware tests, music players and visual demos out.
