import {mkdir,readdir,readFile,appendFile,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {dataDir} from './data-directory.js';
import {findCommune} from './communes.js';
import {PRODUCTS} from '../src/data/products.js';
import {log,errorDetails} from './logger.js';
const directory=resolve(dataDir,'scenarios'),DAYS=90,LIMIT=50000;
const kinds=new Map([['custom','Configuration libre'],...PRODUCTS.map(p=>[p.id,p.kind==='panels'?p.label:p.label+' · '+(p.location?.panelCount||0)+' panneaux · '+(p.batteryCount||1)+' batterie(s)'])]);
const inverterLabels={panels:'Micro-onduleurs intégrés',battery:'Intégré à la batterie',standalone:'Onduleur autonome'};
const bounded=(value,max,min=0)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max;
export function sanitizeScenario(input,lookup=findCommune){
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const {panelCount,panelWatts,batteryEnabled,batteryCapacity,inverterType,catalogId,cityCode,productionMode,tilt,azimuth}=input;
 if(!Number.isInteger(panelCount)||!bounded(panelCount,1000)||!bounded(panelWatts,1000)||panelCount>0&&panelWatts===0||typeof batteryEnabled!=='boolean'||batteryEnabled&&!bounded(batteryCapacity,100000))return null;
 const c=typeof cityCode==='string'?lookup(cityCode):null;
 return {cityCode:c?.code||null,city:c?.name||null,panelCount,panelWatts:panelCount?Math.round(panelWatts):0,
  batteryEnabled,batteryCapacity:batteryEnabled?Math.round(batteryCapacity*10)/10:0,
  inverterType:Object.hasOwn(inverterLabels,inverterType)?inverterType:null,
  catalogId:kinds.has(catalogId)?catalogId:'custom',productionMode:['pvgis','manual'].includes(productionMode)?productionMode:null,
  tilt:bounded(tilt,90)?Math.round(tilt):null,azimuth:bounded(azimuth,360)?Math.round(azimuth):null};
}
const cutoff=()=>new Date(Date.now()-(DAYS-1)*86400000).toISOString().slice(0,10);
const today=()=>new Date().toISOString().slice(0,10);
const rows=[];let chain=Promise.resolve(),lastError=null,prunedDay=null;
const fileFor=day=>resolve(directory,day+'.jsonl');
const filePattern=/^\d{4}-\d{2}-\d{2}\.jsonl$/;
function trim(){while(rows.length&&(rows[0].day<cutoff()||rows.length>LIMIT))rows.shift();}
async function prune(){
 if(prunedDay===today())return;
 await mkdir(directory,{recursive:true});
 for(const name of await readdir(directory))if(filePattern.test(name)&&name.slice(0,10)<cutoff())await unlink(resolve(directory,name)).catch(error=>log('warn','scenarios.prune_error',errorDetails(error)));
 prunedDay=today();
}
try{
 await prune();
 for(const name of (await readdir(directory)).filter(n=>filePattern.test(n)&&n.slice(0,10)>=cutoff()).sort().reverse()){
  if(rows.length>=LIMIT)break;
  const lines=(await readFile(resolve(directory,name),'utf8')).trim().split('\n'),day=name.slice(0,10),batch=[];
  for(const line of lines.slice(-LIMIT))try{const row=JSON.parse(line);if(row&&Number.isInteger(row.panelCount)&&bounded(row.panelCount,1000)&&typeof row.batteryEnabled==='boolean')batch.push({...row,day});}catch{}
  rows.unshift(...batch.slice(-(LIMIT-rows.length)));
 }
}catch(error){lastError=error.message;log('warn','scenarios.load_error',errorDetails(error));}
export function recordScenario(input){
 const scenario=sanitizeScenario(input);if(!scenario)return false;
 const day=today(),row={day,...scenario};
 rows.push(row);trim();
 chain=chain.then(async()=>{try{await prune();await appendFile(fileFor(day),JSON.stringify(row)+'\n',{mode:0o600});lastError=null;}
 catch(error){lastError=error.message;log('error','scenarios.write_error',errorDetails(error));}});
 return true;
}
// Retention also applies when the application is running but receives no simulations.
setInterval(()=>{trim();chain=chain.then(()=>prune()).catch(error=>{lastError=error.message;log('error','scenarios.prune_error',errorDetails(error));});},3600000).unref();
export function flushScenarios(){return chain;}
function top(key,label=x=>x){
 const map=new Map();
 for(const row of rows){const value=key(row);if(value===null||value===undefined)continue;const name=String(label(value));map.set(name,(map.get(name)||0)+1);}
 return [...map.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fr')).slice(0,12).map(([label,count])=>({label,count}));
}
export function scenarioSnapshot(){
 trim();const count=rows.length;
 return {count,days:DAYS,limit:LIMIT,persistenceError:lastError,
  withBattery:rows.filter(r=>r.batteryEnabled).length,
  rankings:{cities:top(r=>r.city? r.city+' ('+r.cityCode+')':'Non renseignée'),
   panelCounts:top(r=>r.panelCount,n=>n+' panneau'+(n>1?'x':'')),
   panelWatts:top(r=>r.panelCount?r.panelWatts:null,n=>n+' Wc'),
   powers:top(r=>Math.round(r.panelCount*r.panelWatts/500)*.5,n=>n+' kWc (≈)'),
   battery:top(r=>r.batteryEnabled?r.batteryCapacity:0,n=>n+' kWh'),
   kits:top(r=>r.catalogId,id=>kinds.get(id)||'Kit ancien'),
   inverters:top(r=>r.inverterType,id=>inverterLabels[id]||'Autre')},
  recent:rows.slice(-40).reverse().map(r=>({...r,kitLabel:kinds.get(r.catalogId)||'Kit ancien',inverterLabel:inverterLabels[r.inverterType]||'—'}))};
}
