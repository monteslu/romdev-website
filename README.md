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
  systems.ejs   # system grid (25 platforms grouped by hardware, plus wasmcart and jsgame)
  features.ejs  # The full tool surface
partials/       # Shared header (nav + fonts) and footer
static/         # copied to dist/: css/style.css, llms.txt (setup steps for agents),
                # fonts/ (Jost, Pixelify Sans, JetBrains Mono: latin woff2, SIL OFL, self-hosted),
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
