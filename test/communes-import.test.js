import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('Un import incomplet préserve la base, un import complet la remplace',async(t)=>{
 const dir=await mkdtemp(join(tmpdir(),'solaire-communes-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const file=join(dir,'raw.json'),target=join(dir,'communes.json');
 const script=fileURLToPath(new URL('../scripts/update-communes.js',import.meta.url));
 const run=()=>spawnSync(process.execPath,[script,file],{env:{...process.env,DATA_DIR:dir},encoding:'utf8'});
 await writeFile(target,'previous');await writeFile(file,'[]');
 assert.equal(run().status,1);assert.equal(await readFile(target,'utf8'),'previous');
 const records=Array.from({length:30000},(_,i)=>({code:String(i+10000),nom:'Commune test '+i,codesPostaux:['12345'],centre:{coordinates:[2,48]}}));
 await writeFile(file,JSON.stringify(records));const result=run();assert.equal(result.status,0,result.stderr);
 const imported=JSON.parse(await readFile(target,'utf8'));assert.equal(imported.communes.length,30000);assert.equal(imported.communes[0].code,'10000');
});
