const CODE=/^(?:[0-9]{2}|2[AB])[0-9]{3}$/;
const POSTAL=/^\d{5}$/;
export const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const validCoordinates=(lat,lon)=>Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
export function formatCommunes(raw){
 if(!Array.isArray(raw))throw Error('Le fichier des communes doit contenir un tableau.');
 const byCode=new Map();
 for(const c of raw){
  const coords=c?.centre?.coordinates;
  if(!CODE.test(c?.code||'')||typeof c.nom!=='string'||!c.nom.trim()||!Array.isArray(coords)||coords.length!==2||!validCoordinates(coords[1],coords[0]))continue;
  const postals=Array.isArray(c.codesPostaux)?[...new Set(c.codesPostaux.filter(p=>typeof p==='string'&&POSTAL.test(p)))].sort():[];
  byCode.set(c.code,{code:c.code,name:c.nom.trim(),lat:coords[1],lon:coords[0],postals,department:typeof c.codeDepartement==='string'&&/^[0-9A-Z]{2,3}$/.test(c.codeDepartement)?c.codeDepartement:''});
 }
 return [...byCode.values()].sort((a,b)=>a.code.localeCompare(b.code));
}
export function createCommuneIndex(records){
 if(!Array.isArray(records))throw Error('Index des communes invalide.');
 const byCode=new Map(),items=[];
 for(const c of records){
  if(!CODE.test(c?.code||'')||typeof c.name!=='string'||!c.name.trim()||!validCoordinates(c.lat,c.lon)||!Array.isArray(c.postals))continue;
  const city={code:c.code,name:c.name,lat:c.lat,lon:c.lon,postals:c.postals.filter(p=>typeof p==='string'&&POSTAL.test(p)),department:c.department||''};
  if(byCode.has(city.code))continue;
  byCode.set(city.code,city);items.push({...city,key:normalize(city.name)});
 }
 const search=query=>{
  const q=normalize(query);
  if(q.length<2||q.length>100)return [];
  const postal=/^\d+$/.test(q);
  const score=c=>postal?(c.postals.includes(q)?0:1):c.key===q?0:c.key.startsWith(q)?1:2;
  return items.filter(c=>postal?c.postals.some(p=>p.startsWith(q)):c.key.includes(q))
   .sort((a,b)=>score(a)-score(b)||a.name.localeCompare(b.name,'fr')||a.code.localeCompare(b.code))
   .slice(0,8).map(({key,postals,...c})=>({...c,postal:postals.join(', ')}));
 };
 return {size:items.length,find:code=>byCode.get(code)||null,search};
}
