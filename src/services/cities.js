const URL_ALL='https://geo.api.gouv.fr/communes?fields=nom,code,codesPostaux,centre&format=json';
const KEY='index',TTL=30*24*3600*1000;
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
let pending=null;
async function cache(operation,value){
  if(typeof indexedDB==='undefined')return null;
  let db;try{
    db=await new Promise((resolve,reject)=>{const request=indexedDB.open('solaire-communes',1);request.onupgradeneeded=()=>request.result.createObjectStore('communes');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
    return await new Promise((resolve,reject)=>{const tx=db.transaction('communes',operation==='get'?'readonly':'readwrite'),store=tx.objectStore('communes'),request=operation==='get'?store.get(KEY):store.put(value,KEY);tx.oncomplete=()=>resolve(request.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
  }catch{return null;}finally{db?.close();}
}
function valid(c){return typeof c.nom==='string'&&c.centre?.coordinates?.length===2&&c.centre.coordinates.every(Number.isFinite)&&Math.abs(c.centre.coordinates[0])<=180&&Math.abs(c.centre.coordinates[1])<=90;}
export function preloadCities({fetcher=fetch}={}){
  if(pending)return pending;
  pending=(async()=>{
    let body;
    try{const cached=await cache('get');if(cached&&Date.now()-cached.time<TTL&&Array.isArray(cached.data))body=cached.data;}catch{}
    if(!body){const response=await fetcher(URL_ALL,{signal:AbortSignal.timeout(25000)});if(!response.ok)throw Error('Téléchargement des communes indisponible ('+response.status+'). Réessayez ou utilisez la carte.');
      body=await response.json();if(!Array.isArray(body)||!body.length)throw Error('Réponse de communes invalide.');
      await cache('put',{time:Date.now(),data:body});
    }
    return body.filter(valid).map(c=>({name:c.nom,code:c.code,postal:(c.codesPostaux||[]).join(', '),postals:c.codesPostaux||[],department:'',lat:c.centre.coordinates[1],lon:c.centre.coordinates[0],key:normalize(c.nom)}));
  })().catch(error=>{pending=null;throw error;});
  return pending;
}
export async function searchCities(query,{signal,fetcher=fetch}={}){
  const q=normalize(query);if(q.length<2||q.length>100)throw Error('Saisissez au moins deux caractères.');
  const cities=await preloadCities({fetcher});signal?.throwIfAborted();
  const postal=/^\d+$/.test(q);
  return cities.filter(c=>postal?c.postals.some(p=>p.startsWith(q)):c.key.includes(q)).sort((a,b)=>{
    const score=c=>postal?(c.postals.includes(q)?0:1):c.key===q?0:c.key.startsWith(q)?1:2;
    return score(a)-score(b)||a.name.localeCompare(b.name,'fr');
  }).slice(0,8).map(({key,postals,...c})=>c);
}
