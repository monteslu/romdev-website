const assert = require('node:assert/strict');
const fs = require('node:fs');
const config = require('../config');
const origin = 'https://romdev.org';
const html = url => fs.readFileSync('dist'+url+(url.endsWith('/')?'index.html':''),'utf8');
const setup = config.agentSetup;
assert.ok(setup.includes(origin+'/llms.txt'));
assert.ok(html('/').includes(setup));
const featurePrompts = [...html('/features.html').matchAll(/class="btn" data-copy="([^"]+)"/g)];
assert.equal(featurePrompts.length, 3);
const features = html('/features.html');
assert.ok(features.indexOf('id="performance"') > features.indexOf('id="playthrough"'));
assert.ok(features.includes('Copy performance test prompt'));
for (const [,prompt] of featurePrompts) assert.ok(prompt.startsWith(setup));
const directory = html('/systems.html');
assert.ok(fs.existsSync('dist/src/prism.c'));
for(const example of ['ps1/shmup','n64/platformer','ps2/prism','snes/racing']){
  const page=html('/systems/'+example.split('/')[0]+'/');
  assert.ok(directory.includes('src="/img/'+example+'.png"'),example);
  assert.ok(page.includes('id="game-id">'+example+'</code>'),example);
  assert.ok(page.includes('poster="/img/'+example+'.png" src="/video/'+example+'.mp4"'),example);
  assert.ok(page.includes('id="download" href="'+config.rom(example)+'"'),example);
}
for(const key of ["platformer","shmup","racing","sports","puzzle","3d","catch_game"]){
  assert.ok(html("/systems/snes/").includes('data-clip="/video/snes/'+key+'.mp4"'),key);
}
const routes = ['/', '/systems.html', '/features.html','/player-credits.html'];
assert.ok(html("/features.html").includes(config.gameCount+" games"));
assert.ok(fs.readFileSync("dist/llms.txt","utf8").includes(config.version+" gives coding agents "+config.platformCount+" game platforms"));
assert.doesNotMatch(html("/systems/mac/"), /mac\/color|Color demo/);
for(const key of ["default","platformer","shmup","racing","sports","puzzle"]){
  assert.ok(html("/systems/mac/").includes('data-clip="/video/mac/'+key+'.mp4"'),key);
}
for(const key of ["platformer","shmup","racing","sports","puzzle"]){
  assert.ok(html("/systems/atari800/").includes('data-clip="/video/atari800/'+key+'.mp4"'),key);
  assert.ok(html("/systems/atari5200/").includes('data-clip="/video/atari5200/'+key+'.mp4"'),key);
}
for (const {id,tier} of config.systems) {
  const route = '/systems/'+id+'/';
  routes.push(route);
  assert.ok(directory.includes('href="'+route+'"'),route);
  const page = html(route);
  assert.ok(page.includes('rel="canonical" href="'+origin+route+'"'),route);
  const prompt = page.match(/<p id="prompt">([^<]+)<\/p>/)?.[1];
  assert.ok(prompt?.startsWith(setup), route);
  assert.ok(page.includes('data-copy="'+prompt+'"'), route);
  if(tier==='native')continue;
  for(const game of config.catalog[id].games){
    assert.ok(page.includes('data-id="'+game.example+'"'),game.example);
    assert.ok(page.includes('data-prompt="'+setup+' Use romdev to fork '+game.example+' into'),game.example);
  }
}
const fox = Object.values(config.catalog).flatMap(c=>c.games.filter(g=>g.genre==="3d"));
assert.equal(fox.length,18);
for(const {example} of fox){
  const page = html("/systems/"+example.split("/")[0]+"/");
  assert.ok(page.includes('data-clip="/video/'+example+'.mp4"'),example);
  assert.ok(page.includes('https://www.bxfoundry.com/bx3d/'),example);
}
const exposed=new Set();
for(const [platform,system] of Object.entries(config.catalog)){
  const page=html('/systems/'+platform+'/');
  const games=system.games.map(g=>g.example).concat(Object.keys(config.bonus).filter(id=>id.startsWith(platform+'/')));
  assert.equal(!!config.player[system.core],page.includes('id="launch"'),platform);
  for(const id of games) {
    const path=config.rom(id);
    assert.ok(page.includes('data-rom="'+path+'"'),id);
    assert.ok(fs.statSync('dist'+path).size>0,id);
    if (id === 'atari2600/3d') {
      const rom = fs.readFileSync('dist'+path);
      assert.equal(rom.length, 128 * 1024, 'Fox Hollow 3F size');
      const reset = rom.readUInt16LE(rom.length - 4);
      assert.ok(reset !== 0xffff && (reset & 0x1fff) >= 0x1800, '3F fixed bank must be last');
      assert.ok(rom.subarray(-2048).includes(Buffer.from([0x85, 0x3f])), '3F bank switch');
      assert.ok(rom.toString('latin1').split('CDF').length <= 3, 'conflicting CDF signature');
    }
    exposed.add(path.slice(6));
  }
}
const files=fs.readdirSync('dist/roms',{recursive:true}).filter(f=>f.includes('/'));
assert.deepEqual(new Set(files),exposed,'Only playable games belong in the download folder');
assert.equal(exposed.size,config.gameCount);
for(const core of Object.keys(config.player)) {
  for(const file of core==='host'?['LibretroHost.js']:['core.js','core.wasm'])
    assert.ok(fs.statSync('dist/play/'+core+'/'+file).size>0,core);
}
const sitemap=fs.readFileSync('dist/sitemap.xml','utf8');
let count=0;
for (const route of routes) {
  assert.ok(sitemap.includes('<loc>'+origin+route+'</loc>'),route);
  for(const [,ref] of html(route).matchAll(/\s(?:href|src|poster|data-clip)="([^"]+)"/g)){
    const url=new URL(ref,origin+route);
    if(url.origin!==origin) continue;
    const file='dist'+url.pathname+(url.pathname.endsWith('/')?'index.html':'');
    assert.ok(fs.existsSync(file),route+' missing '+file);
    if(url.hash)assert.ok(html(url.pathname).includes('id="'+url.hash.slice(1)+'"'),ref);
    count++;
  }
}
console.log(routes.length+' pages, '+count+' internal references checked');
