// Site-wide values and the system list. Facts follow the romdev README and the published
// romdevtools on npm (the version below); update both together.
const systems = [
  // tier: classic | handheld | computer | 3d | new | native. build/hack: the README's ratings ('-' = no romhack tooling beyond analysis)
  { id: 'gb', name: 'Game Boy', year: 1989, kit: 'C / SM83 asm (SDCC, RGBDS)', build: 'Easy', hack: 'Easy', tier: 'handheld', note: 'The recommended starting point.' },
  { id: 'gbc', name: 'Game Boy Color', year: 1998, kit: 'C / SM83 asm (SDCC, RGBDS)', build: 'Easy', hack: 'Easy', tier: 'handheld', note: 'The Game Boy toolchain plus CGB colour.' },
  { id: 'mac', name: 'Macintosh II', year: 1987, kit: 'C / 68k assembly (GCC, GNU assembler)', tier: 'computer', example: 'mac/platformer', note: 'Jump across six islands in Cloud Courier or race through ten gates in Copper Pass. The five color games require romdevtools 0.171.1 or newer.' },
  { id: 'amiga', name: 'Amiga 500', year: 1987, kit: 'C / 68000 asm (GCC, GNU assembler)', tier: 'computer', example: 'amiga/default', note: 'Catch falling stars over the bay in Star Ferry. Build a bootable floppy disk and play it in PUAE with no separate firmware.' },
  { id: 'c64', name: 'Commodore 64', year: 1982, kit: 'C / 6502 asm (cc65)', build: 'Easy', hack: '-', tier: 'computer', note: 'Forgiving hardware and decades of documentation. Boots on the open MEGA65 ROMs.' },
  { id: 'sms', name: 'Master System', year: 1985, kit: 'C / Z80 asm (SDCC)', build: 'Easy', hack: 'Medium', tier: 'classic', note: 'Simple Z80 and VDP; a near twin of the Game Gear.' },
  { id: 'gg', name: 'Game Gear', year: 1990, kit: 'C / Z80 asm (SDCC)', build: 'Easy', hack: 'Medium', tier: 'handheld', note: 'The Master System VDP with a smaller window and 12-bit colour.' },
  { id: 'msx', name: 'MSX / MSX2', year: 1983, kit: 'C / Z80 asm (SDCC)', build: 'Easy', hack: '-', tier: 'computer', note: 'Z80 with the TMS9918/V9938 VDPs. Runs on the open C-BIOS.' },
  { id: 'genesis', name: 'Genesis / Mega Drive', year: 1988, kit: 'C (SGDK) / 68000 asm', build: 'Medium', hack: 'Easy', tier: 'classic', note: 'Flat 68000 addressing and no bank switching make it the easiest to hack.' },
  { id: 'snes', example: 'snes/racing', name: 'Super Nintendo', year: 1990, kit: 'C (PVSnesLib) / 65816 asm (asar)', build: 'Medium', hack: 'Medium', tier: 'classic', note: 'The mental model lists the PVSnesLib traps that render nothing.' },
  { id: 'pce', name: 'PC Engine', year: 1987, kit: 'C / HuC6280 asm (cc65)', build: 'Medium', hack: '-', tier: 'classic', note: 'romdev ships a direct-register helper library; HuCards need no BIOS.' },
  { id: 'gba', name: 'Game Boy Advance', year: 2001, kit: 'C (libtonc, libgba)', build: 'Medium', hack: '-', tier: 'handheld', note: '32-bit ARM with a large hardware surface, and the most readable decompiler output.' },
  { id: 'lynx', name: 'Atari Lynx', year: 1989, kit: 'C / 6502 asm (cc65)', build: 'Medium', hack: '-', tier: 'handheld', note: 'The Suzy/Mikey sprite engine, with few references.' },
  { id: 'gametank', name: 'GameTank', year: 2024, kit: 'C / 6502 asm (cc65)', build: 'Medium', hack: '-', tier: 'classic', note: 'Open-hardware W65C02S console: a blitter-drawn 128x128 framebuffer and a second 65C02 for audio.' },
  { id: 'nes', name: 'NES / Famicom', year: 1983, kit: 'C / 6502 asm (cc65)', build: 'Hard', hack: 'Medium', tier: 'classic', note: 'The PPU is unforgiving. Many games store data plainly, and the disassembler is mapper-aware.' },
  { id: 'atari800', name: 'Atari 8-bit', year: 1979, kit: '6502 assembly (ca65)', tier: 'computer', example: 'atari800/racing', note: 'Steer through the gates in Dusk Sprint. Edit the course, change the POKEY music and build a cartridge for the Atari 400/800 or XL/XE.' },
  { id: 'atari5200', name: 'Atari 5200', year: 1982, kit: '6502 assembly (ca65)', tier: 'classic', example: 'atari5200/platformer', note: 'Jump across the bluffs in Sunspire or weave through the gates in Dusk Sprint. The five games require romdevtools 0.172.0 or newer.' },
  { id: 'atari7800', name: 'Atari 7800', year: 1986, kit: 'C / 6502 asm (cc65)', build: 'Hard', hack: 'Hard', tier: 'classic', note: 'MARIA display-list graphics with sparse documentation.' },
  { id: 'atari2600', name: 'Atari 2600', year: 1977, kit: '6502 asm (dasm)', build: 'Hardest', hack: 'Hard', tier: 'classic', note: 'No framebuffer, 128 bytes of RAM, every scanline cycle-counted.' },
  { id: 'n64', example: 'n64/platformer', name: 'Nintendo 64', year: 1996, kit: 'C (mips gcc, romdev’s n64.c)', build: 'Hard', hack: '-', tier: '3d', note: 'Real F3DEX2 display lists with a Z-buffer, textures and fog, drawn on your GPU through parallel-n64’s glide64.' },
  { id: 'ps1', example: 'ps1/shmup', name: 'PlayStation', year: 1994, kit: 'C (mips gcc, romdev’s psx.c)', build: 'Hard', hack: '-', tier: '3d', note: 'GTE-transformed Gouraud and textured polygons with fog, drawn on your GPU through Beetle PSX HW. Boots OpenBIOS, no Sony firmware.' },
  { id: 'saturn', name: 'Sega Saturn', year: 1994, kit: 'SH-2 C (Yabause)', tier: '3d', example: 'saturn/default', note: 'Switch lanes to collect twelve gems in Neon Pass. Build a single-track ISO and play with software rendering and an emulated BIOS (HLE). Physical console boot is unverified.', watch: ['Neon Pass', '/#neon-pass'] },
  { id: 'dreamcast', name: 'Dreamcast', year: 1998, kit: 'C (sh gcc)', build: 'Hard', hack: '-', tier: '3d', note: 'Make a bare-metal C game with GPU graphics and AICA sound. romdev fetches the compiler and Flycast on demand.', credit: ['Gravity Wave', 'https://github.com/richstokes/dreamcast-homebrew', 'Rich Stokes, MIT'] },
  { id: 'dos', name: 'DOS', year: 1981, kit: 'C / x86 asm (Smaller C, NASM)', tier: 'computer', experimental: true, example: 'dos/platformer', note: 'Jump between docks in Star Ferry. Change the pickups and goal in game.h, then test the keyboard controls in DOSBox.' },
  { id: 'psp', name: 'PSP', year: 2004, kit: 'MIPS C (PPSSPP)', tier: '3d', experimental: true, example: 'psp/racing', note: 'Pass cleanly to refill your boost in Azure Ridge. This time trial uses textured 3D graphics and PCM audio. A GPU is required.' },
  { id: 'ps2', name: 'PlayStation 2', year: 2000, kit: 'MIPS C (Play!)', tier: '3d', experimental: true, example: 'ps2/prism', note: 'Fly through twelve rotating hoops in Prism Relay. Explore software 3D on the Emotion Engine, textured graphics and stereo SPU2 music.' },
  { id: 'nds', name: 'Nintendo DS', year: 2004, kit: 'ARM C (melonDS)', tier: 'handheld', experimental: true, example: 'nds/platformer', note: 'Collect five gems and reach the gate in Cloudbound. Press A or tap the touch screen to jump between islands.' },
  { id: 'sync32', name: 'sync32', year: 2026, kit: 'C (arm-none-eabi, Cortex-M33)', build: 'Easy', hack: '-', tier: 'new', note: 'An open RP2350-based console: a flat framebuffer and a function-pointer ABI. No PPU, tilemaps or banking.' },
  { id: 'pico8', name: 'PICO-8', year: 2015, kit: 'Lua (FAKE-08)', build: 'Easiest', hack: 'Easy', tier: 'new', note: 'Carts are Lua source, so building is packaging and hacking is editing.' },
  { id: 'wasmcart', name: 'wasmcart', year: 2026, kit: 'Any language that targets WebAssembly', build: 'Easy', hack: '-', tier: 'native', note: 'Bring your compiler; romdev runs, measures, inspects and packs the .wasc cart, with GL and WebGPU.', credit: ['Bike Mesa', 'https://github.com/monteslu/cartwheel-examples', 'a cartwheel example, MIT'] },
  { id: 'jsgame', name: 'jsgame', year: 2024, kit: 'JavaScript (canvas, WebGL2)', build: 'Easy', hack: '-', tier: 'native', note: 'JavaScript games run like carts, with V8 introspection.', credit: ['adventure-ai', 'https://github.com/monteslu/jsgames', 'from jsgames'] },
];

const featured = Object.fromEntries(systems
  .filter(s => ['ps1', 'n64', 'ps2', 'snes'].includes(s.id))
  .map(s => [s.id, s.example]));

module.exports = {
  featured,
  title: 'romdev',
  tagline: 'Your coding agent makes real retro games.',
  description: 'Build and play games on 29 platforms with your coding agent. Turn an idea into a playable Game Boy platformer, a DOS arcade game or a 3D racer for PlayStation 2.',
  install: 'npx romdevtools',
  agentSetup: 'If romdev is unavailable, follow the setup instructions at https://romdev.org/llms.txt first.',
  npm: 'https://www.npmjs.com/package/romdevtools',
  github: 'https://github.com/monteslu/romdev',
  discord: 'https://discord.gg/y7fBeNWBrX',
  mcp: 'http://127.0.0.1:7331/mcp',
  // the published npm version this site describes, and its tool count
  version: '0.176.0',
  tools: 38,
  systems,
  platformCount: systems.filter(s => s.tier !== 'native').length,
  // frames from romdev's own example games, captured through romdev (static/img/games)
  // the two 3D frames are WebP (a sixth of the PNG's size); the pixel-art frames stay lossless PNG
  shot: (id) => featured[id] ? `/img/${featured[id]}.png` : ['atari2600', 'nds', 'pico8'].includes(id) ? `/img/${id}/platformer.png` : `/img/games/${id}.${['dreamcast', 'wasmcart'].includes(id) ? 'webp' : 'png'}`,
  hasShot: (id) => ['mac', 'amiga', 'saturn', 'nds', 'dos', 'psp', 'ps2', 'gb', 'gbc', 'c64', 'sms', 'gg', 'msx', 'genesis', 'snes', 'pce', 'gba', 'lynx', 'nes', 'atari5200', 'atari800', 'atari7800', 'atari2600', 'ps1', 'sync32', 'pico8', 'dreamcast', 'wasmcart', 'jsgame', 'gametank', 'n64'].includes(id),
};

module.exports.exampleCount = require('./data/catalog.json').exampleCount;
module.exports.hardware = require('./data/hardware');
module.exports.catalog = require('./data/catalog.json').systems;
module.exports.video = id => require('node:fs').existsSync(__dirname+'/static/video/'+id+'.mp4') ? '/video/'+id+'.mp4' : '';

const fs = require('node:fs');
const bonus=require('./data/bonus.json');
module.exports.bonus=bonus;
const player=require('./data/player.json');
module.exports.player=player;
module.exports.gameCount=Object.values(module.exports.catalog).reduce((n,s)=>n+s.games.length,0)+Object.keys(bonus).length;
module.exports.rom=id=>{
  const [system,key]=id.split('/');
  const files=fs.readdirSync(__dirname+'/static/roms/'+system).filter(f=>f.startsWith(key+'.'));
  if(files.length!==1)throw Error('Expected one game file for '+id);
  return '/roms/'+system+'/'+files[0];
};
