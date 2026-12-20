const fs = require('node:fs');
const config = require('../config');
const catalog = require('../data/catalog.json');
const assert = require('node:assert/strict');
assert.equal(catalog.version,config.version);
const urls=['/','/systems.html','/features.html','/player-credits.html'];
for (const s of config.systems) {
  const info=catalog.systems[s.id];
  const runtime=s.tier==='native';
  assert.ok(require('../data/hardware')[s.id],s.id);
  if (!runtime) {
    assert.equal(info.games.length, info.games.some(g=>g.genre==='3d') ? 6 : 5);
    for(const g of info.games) assert.ok(fs.existsSync('static/img/'+g.example+'.png'),g.example);
  }
  const route='/systems/'+s.id+'/';
  const meta={nav:'systems',system:s.id,canonical:route,title:s.name+' homebrew game development',
    description:runtime ? s.note : 'Make '+s.name+' homebrew games with your coding agent and romdev. Playable starters, screenshots, '+s.kit+', debugging tools and hardware guides.'};
  fs.mkdirSync('pages'+route,{recursive:true});
  fs.writeFileSync('pages'+route+'index.ejs','<%# '+JSON.stringify(meta)+' %>\n<%- include(partials + "system.ejs") %>\n');
  urls.push(route);
}
fs.writeFileSync('static/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>https://romdev.org'+u+'</loc></url>').join('\n')+'\n</urlset>\n');
