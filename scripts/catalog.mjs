// Regenerate from a matching romdev checkout. Listing never loads cores.
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import config from '../config.js';
const root=resolve(process.argv[2] || '../romdev');
const tools=join(root,'packages/romdevtools');
const version=JSON.parse(readFileSync(join(tools,'package.json'))).version;
assert.equal(version,config.version);
assert.ok(!process.env.ROMDEV_PLUGIN_CATALOG,'Use the official catalog');
const {buildToolRegistry,runTool}=await import(pathToFileURL(join(tools,'src/http/tool-registry.js')));
const key='website-catalog';
const registry=buildToolRegistry(key);
assert.equal(registry.size,config.tools);
async function call(name,args){
  const res=await runTool(registry.get(name),args,key);
  assert.ok(res.ok,res.error);
  return res.result;
}
const {examples}=await call('examples',{op:'list'});
const catalog={version,exampleCount:examples.length,systems:{}};
for(const {id:platform,tier} of config.systems){
  if(tier==='native')continue;
  const info=await call('platform',{op:'list',platform,slim:true});
  const {cpuFamily,ops,memoryRegions,audioChips,renderingKind}=await call('platform',{op:'capabilities',platform});
  const games=examples.filter(e=>e.kind==='game'&&e.example.startsWith(platform+'/')).map(({example,genre,description})=>({example,genre,description}));
  const genres=new Set(games.map(g=>g.genre));
  for(const id of ["shmup","sports","racing","platformer","puzzle"]) assert.ok(genres.has(id),platform+"/"+id);
  const guides={};
  for(const name of ['MENTAL_MODEL','TROUBLESHOOTING']){
    const file=['packages/romdevtools/src/platforms/'+platform,'plugins/'+platform,'plugins/dos/src/platforms/'+platform,'packages/romdevtools/scripts/psp'].map(dir=>dir+'/'+name+'.md').find(path=>existsSync(join(root,path)));
    assert.ok(file,platform+' '+name);
    guides[name]=file;
  }
  catalog.systems[platform]={core:info.coreName,languages:info.languages?.languages.map(l=>l.language) ?? ["lua"],toolchains:info.toolchains?.map(t=>t.id),cpuFamily,renderingKind,audioChips,ops:Object.keys(ops).filter(k=>ops[k]),regions:memoryRegions.slice(4,10),guides,games};
}
writeFileSync('data/catalog.json',JSON.stringify(catalog,null,2)+'\n');
