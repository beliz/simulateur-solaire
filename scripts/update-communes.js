// Explicit data provisioning/update only. Neither server nor browser calls API Géo at runtime.
import {readFile,mkdir,writeFile,rename,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {dataDir} from '../server/data-directory.js';
import {formatCommunes} from '../server/commune-data.js';
const URL='https://geo.api.gouv.fr/communes?fields=nom,code,codesPostaux,centre,codeDepartement&format=json';
async function download(){
 for(let n=1;n<=5;n++){
  try{
   console.log('Téléchargement de la base officielle — tentative '+n+'/5');
   const res=await fetch(URL,{signal:AbortSignal.timeout(90000),headers:{Accept:'application/json'}});
   if(!res.ok){await res.body?.cancel();throw Error('HTTP '+res.status);}
   return await res.json();
  }catch(error){console.warn(error.message);if(n===5)throw error;await delay(2000*n);}
 }
}
const input=process.argv[2];let temporary;
try{
 const raw=input?JSON.parse(await readFile(resolve(input),'utf8')):await download();
 const communes=formatCommunes(raw);
 // Do not destroy a working index with an incomplete response.
 if(communes.length<30000)throw Error('Base incomplète ('+communes.length+' communes valides) ; fichier actuel conservé.');
 await mkdir(dataDir,{recursive:true});
 temporary=resolve(dataDir,'communes.json.tmp-'+process.pid);
 await writeFile(temporary,JSON.stringify({version:1,source:URL,updatedAt:new Date().toISOString(),communes}),{mode:0o600});
 await rename(temporary,resolve(dataDir,'communes.json'));
 console.log(communes.length+' communes enregistrées dans '+resolve(dataDir,'communes.json')+'. Redémarrez le service.');
}catch(error){if(temporary)await unlink(temporary).catch(()=>{});console.error('Import impossible : '+error.message);process.exitCode=1;}
