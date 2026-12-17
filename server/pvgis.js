import {requestPvgis} from './pvgis-request.js';
import {readFile,mkdir,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {dataDir,count} from './observability.js';
import {resolveCommune} from './communes.js';
import {log,errorDetails} from './logger.js';
const cache=new Map(),pending=new Map(),TTL=30*86400000,LIMIT=2500,file=resolve(dataDir,'pvgis-cache.json');
let saveTimer=null,saveChain=Promise.resolve(),saveError=null;
try{const entries=JSON.parse(await readFile(file,'utf8'));for(const [key,value] of entries.slice(-LIMIT))if(Date.now()-value.time<TTL&&value.data?.monthly?.length===12&&value.data.monthly.every(n=>Number.isFinite(n)&&n>=0))cache.set(key,value);log('info','pvgis.cache_loaded',{entries:cache.size});}catch(error){if(error.code!=='ENOENT')log('warn','pvgis.cache_read_error',errorDetails(error));}
export function flushPvgisCache(){clearTimeout(saveTimer);saveTimer=null;const body=JSON.stringify([...cache]);saveChain=saveChain.then(async()=>{try{await mkdir(dataDir,{recursive:true});await writeFile(file+'.tmp',body);await rename(file+'.tmp',file);saveError=null;}catch(e){saveError=e.message;log('error','pvgis.cache_write_error',errorDetails(e));}});return saveChain;}
function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(flushPvgisCache,100);saveTimer.unref();}
export function cacheSnapshot(){return {entries:cache.size,validEntries:[...cache.values()].filter(v=>Date.now()-v.time<TTL).length,pending:pending.size,limit:LIMIT,ttlDays:30,persistenceError:saveError};}
export function parsePvgisParams(params){
 const ranges={lat:[-90,90],lon:[-180,180],tilt:[0,90],azimuth:[0,360],panelCount:[0,1000],panelWatts:[0,1000]},values={};
 for(const [key,[min,max]] of Object.entries(ranges)){const raw=params.get(key),n=Number(raw);if(raw===null&&params.has('cityCode')&&(key==='lat'||key==='lon'))continue;if(raw===null||raw.trim()===''||!Number.isFinite(n)||n<min||n>max)throw Error('Paramètre invalide : '+key);values[key]=n;}
 if(!Number.isInteger(values.panelCount))throw Error('Le nombre de panneaux doit être entier.');
 if(values.panelCount>0&&values.panelWatts<=0)throw Error('Paramètre invalide : panelWatts');
 values.loss=0;
 if(params.has('cityCode'))values.cityCode=params.get('cityCode');
 return values;
}
export async function getPvgis(values,{request=requestPvgis,commune=resolveCommune}={}){
 count('pvgisRequests');
 let city;try{city=await commune(values.cityCode);}catch(error){count('communeErrors');log('warn','communes.lookup_error',errorDetails(error));throw error;}
 const canonical={cityCode:city.code,lat:city.lat,lon:city.lon,tilt:values.tilt,azimuth:values.azimuth,loss:0};
 const power=values.panelCount*values.panelWatts/1000;
 if(power===0)return {monthly:Array(12).fill(0),city,provider:'Sans panneaux',parameters:values,retrievedAt:new Date().toISOString()};
 // Store 1 kWc yield: all powers share one commune/orientation/inclination cache entry.
 const key=JSON.stringify(canonical),existing=cache.get(key);
 const scale=data=>({...data,monthly:data.monthly.map(n=>n*power),city,parameters:{...values,lat:city.lat,lon:city.lon}});
 if(existing&&Date.now()-existing.time<TTL){count('cacheHits');log('info','pvgis.cache_hit');return scale(existing.data);}
 if(pending.has(key)){count('cacheShared');log('info','pvgis.cache_shared');return scale(await pending.get(key));}
 if(pending.size>=8)throw Error('Trop de calculs simultanés. Réessayez dans quelques instants.');
 count('cacheMisses');log('info','pvgis.cache_miss');
 const work=(async()=>{
  const params=new URLSearchParams({lat:String(city.lat),lon:String(city.lon),peakpower:'1',loss:'0',angle:String(values.tilt),aspect:String(values.azimuth-180),outputformat:'json',pvtechchoice:'crystSi',mountingplace:'free',usehorizon:'1'});
  const response=await request('https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?'+params),body=await response.json(),monthly=body.outputs?.monthly?.fixed;
  if(!Array.isArray(monthly)||monthly.length!==12)throw Error('Réponse mensuelle PVGIS incomplète.');
  const sorted=[...monthly].sort((a,b)=>a.month-b.month);
  if(sorted.some((m,i)=>m.month!==i+1||!Number.isFinite(m.E_m)||m.E_m<0))throw Error('Données PVGIS invalides.');
  const data={monthly:sorted.map(m=>m.E_m),provider:'PVGIS 5.3',retrievedAt:new Date().toISOString(),radiationDatabase:body.inputs?.meteo_data?.radiation_db||'PVGIS'};
  if(cache.size>=LIMIT)cache.delete(cache.keys().next().value);cache.set(key,{time:Date.now(),data});persist();return data;
 })();pending.set(key,work);
 try{return scale(await work);}catch(e){count('pvgisErrors');log('error','pvgis.calculation_error',errorDetails(e));throw e;}finally{pending.delete(key);}
}
