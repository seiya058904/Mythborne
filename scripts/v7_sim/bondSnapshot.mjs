// Each run builds one self-contained snapshot from the workspace.
// Record all input hashes so a later tuning pass cannot be mistaken for this one.
import {build,version} from 'esbuild';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {REPO_ROOT as root} from '../v61_sim/helpers.mjs';

export async function snapshot(kind,tag,plugins=[]) {
  if(!/^[a-z0-9_-]+$/.test(tag??''))throw Error('Expected an unused run tag');
  const dir=resolve(root,'output/v7/bonds-'+kind+'-'+tag);
  mkdirSync(resolve(dir,'..'),{recursive:true});
  mkdirSync(dir);
  const hash=data=>createHash('sha256').update(data).digest('hex');
  const files={};
  const saveResult=(name,data)=>writeFileSync(resolve(dir,name+'.json'),JSON.stringify(data,null,2),{flag:'wx'});
  const {outputFiles}=await build({
    stdin:{resolveDir:root,loader:'ts',contents:`
      export * from './scripts/v61_sim/engine_exports';
      export {createFreshSave} from './src/engine/saveManager';
      export {recommendLineups} from './src/data/recommendedLineups';
      export {applyLineup,hasCard} from './src/engine/loadout';
      ${plugins.length?"export {selectVariant} from 'bond-study';":''}`},
    bundle:true,format:'esm',platform:'node',target:'node24',write:false,
    plugins:[...plugins,{name:'record-inputs',setup(ctx){
      ctx.onLoad({filter:/\.ts$/},({path})=>{
        const contents=readFileSync(path);
        files[relative(root,path).replaceAll('\\','/')]=hash(contents);
        return {contents,loader:'ts'};
      });
    }}],
  });
  const path=resolve(dir,'engine.mjs');
  const bytes=outputFiles[0].contents;
  writeFileSync(path,bytes,{flag:'wx'});
  saveResult('snapshot',{node:process.version,esbuild:version,date:new Date().toISOString(),files,bundle:hash(bytes)});
  return {engine:await import(pathToFileURL(path)),saveResult};
}
