import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {dataDir} from './data-directory.js';
import {createCommuneIndex} from './commune-data.js';
import {log,errorDetails} from './logger.js';
let index=createCommuneIndex([]),updatedAt=null,loadError=null;
try{
 const file=JSON.parse(await readFile(resolve(dataDir,'communes.json'),'utf8'));
 if(file.version!==1)throw Error('Version de la base de communes inconnue.');
 index=createCommuneIndex(file.communes);
 if(!index.size)throw Error('Base vide.');
 updatedAt=file.updatedAt||null;
 log('info','communes.ready',{count:index.size,updatedAt});
}catch(error){
 loadError='Base des communes indisponible. Installez-la avec npm run communes:update puis redémarrez.';
 log('warn','communes.unavailable',errorDetails(error));
}
export function communeSnapshot(){return {count:index.size,updatedAt,error:loadError};}
export function findCommune(code){return index.find(code);}
export function searchLocalCommunes(query){
 if(loadError)throw Error('La recherche de communes est momentanément indisponible.');
 return index.search(query);
}
export async function resolveCommune(code){
 if(loadError)throw Error('La base des communes est momentanément indisponible.');
 const c=index.find(code);
 if(!c)throw Error('Commune introuvable. Choisissez à nouveau une commune.');
 return {code:c.code,name:c.name,lat:c.lat,lon:c.lon};
}
