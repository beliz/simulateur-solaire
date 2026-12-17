import {readFile,mkdir,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {dataDir} from './data-directory.js';
import {log,errorDetails} from './logger.js';
export {dataDir};
const file=resolve(dataDir,'usage.json');
let state={startedAt:new Date().toISOString(),visits:0,simulations:0,counters:{},days:{}};
try{const saved=JSON.parse(await readFile(file,'utf8'));if(saved&&typeof saved.visits==='number'&&saved.days&&saved.counters)state=saved;}catch{}
let timer=null,chain=Promise.resolve(),lastSaveError=null;
export function flushUsage(){clearTimeout(timer);timer=null;const body=JSON.stringify(state);chain=chain.then(async()=>{try{await mkdir(dataDir,{recursive:true});await writeFile(file+'.tmp',body);await rename(file+'.tmp',file);lastSaveError=null;}catch(e){lastSaveError=e.message;log('error','usage.write_error',errorDetails(e));}});return chain;}
function save(){clearTimeout(timer);timer=setTimeout(flushUsage,100);timer.unref();}
export function count(name){state.counters[name]=(state.counters[name]||0)+1;save();}
export function recordUsage(event,visitor){
 const day=new Date().toISOString().slice(0,10),entry=state.days[day]??={visits:0,simulations:0,visitors:[]};
 if(event==='visit'){state.visits++;entry.visits++;if(entry.visitors.length<100000&&!entry.visitors.includes(visitor))entry.visitors.push(visitor);}
 else {state.simulations++;entry.simulations++;}
 for(const key of Object.keys(state.days).sort().slice(0,-90))delete state.days[key];
 save();
}
export function usageSnapshot(){return {startedAt:state.startedAt,visits:state.visits,simulations:state.simulations,counters:state.counters,persistenceError:lastSaveError,days:Object.entries(state.days).sort(([a],[b])=>b.localeCompare(a)).map(([day,v])=>({day,visits:v.visits,simulations:v.simulations,visitors:v.visitors.length}))};}
