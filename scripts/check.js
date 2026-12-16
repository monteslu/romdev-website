const assert = require('node:assert/strict');
const fs = require('node:fs');
const config = require('../config');
const origin = 'https://romdev.org';
const html = url => fs.readFileSync('dist'+url+(url.endsWith('/')?'index.html':''),'utf8');
const directory = html('/systems.html');
const routes = ['/', '/systems.html', '/features.html'];
for (const {id,tier} of config.systems) {
  const route = '/systems/'+id+'/';
  routes.push(route);
  assert.ok(directory.includes('href="'+route+'"'),route);
  const page = html(route);
  assert.ok(page.includes('rel="canonical" href="'+origin+route+'"'),route);
  if(tier==='native')continue;
  for(const game of config.catalog[id].games){
    assert.ok(page.includes('data-id="'+game.example+'"'),game.example);
    assert.ok(page.includes('fork '+game.example+' into'),game.example);
  }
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
