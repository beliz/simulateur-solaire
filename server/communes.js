const cache=new Map(),pending=new Map();
export async function resolveCommune(code,fetcher=fetch){
 if(!/^(?:[0-9]{2}|2[AB])[0-9]{3}$/.test(code||''))throw Error('Choisissez une commune valide.');
 const known=cache.get(code);if(known&&Date.now()-known.time<30*86400000)return known.data;
 if(pending.has(code))return pending.get(code);
 const work=(async()=>{
  const response=await fetcher('https://geo.api.gouv.fr/communes/'+encodeURIComponent(code)+'?fields=nom,code,centre',{signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Commune indisponible. Réessayez.');
  const c=await response.json(),coords=c.centre?.coordinates;
  if(c.code!==code||typeof c.nom!=='string'||!Array.isArray(coords)||coords.length!==2||!coords.every(Number.isFinite))throw Error('Coordonnées de commune invalides.');
  const data={code,name:c.nom,lat:coords[1],lon:coords[0]};
  if(cache.size>=40000)cache.delete(cache.keys().next().value);cache.set(code,{time:Date.now(),data});return data;
 })();pending.set(code,work);try{return await work;}finally{pending.delete(code);}
}
