// The journal is the persistent log; the admin page exposes only a bounded in-memory view.
const recent=[],LIMIT=250;
export function log(level,event,details={}){
 const row={time:new Date().toISOString(),level,event,...details};
 recent.push(row);if(recent.length>LIMIT)recent.shift();
 const line=JSON.stringify(row);
 if(level==='error')console.error(line);else if(level==='warn')console.warn(line);else console.log(line);
}
export function logSnapshot(){return [...recent].reverse();}
export function errorDetails(error){
 return {errorName:String(error?.name||'Error').slice(0,80),errorCode:String(error?.code||error?.cause?.code||'').slice(0,80),
   message:String(error?.message||'Erreur inconnue').slice(0,240)};
}
