const cache=new Map();
const pending=new Map();
const TTL=24*60*60*1000;
const LIMIT=250;
export function parsePvgisParams(params) {
  const ranges={lat:[-90,90],lon:[-180,180],tilt:[0,90],azimuth:[0,360],panelCount:[1,1000],panelWatts:[1,1000],loss:[0,99]};
  const values={};
  for(const [key,[min,max]] of Object.entries(ranges)) {
    const raw=params.get(key),n=Number(raw);
    if(raw===null || raw.trim()==='' || !Number.isFinite(n)||n<min||n>max) throw new Error('Paramètre invalide : '+key);
    values[key]=n;
  }
  if(!Number.isInteger(values.panelCount)) throw new Error('Le nombre de panneaux doit être entier.');
  return values;
}
export async function getPvgis(values) {
  const key=JSON.stringify(values);
  const existing=cache.get(key);
  if(existing && Date.now()-existing.time<TTL) return existing.data;
  if(pending.has(key)) return pending.get(key);
  if(pending.size>=8) throw new Error('Trop de calculs simultanés. Réessayez dans quelques instants.');
  const request=(async()=>{
    // UI bearing: north=0, east=90, south=180. PVGIS: south=0, east=-90.
    const params=new URLSearchParams({lat:String(values.lat),lon:String(values.lon),
      peakpower:String(values.panelCount*values.panelWatts/1000),loss:String(values.loss),
      angle:String(values.tilt),aspect:String(values.azimuth-180),
      outputformat:'json',pvtechchoice:'crystSi',mountingplace:'free',usehorizon:'1'});
    const response=await fetch('https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?'+params,{
      signal:AbortSignal.timeout(25000),headers:{Accept:'application/json'}});
    if(!response.ok) throw new Error('PVGIS ne répond pas ('+response.status+'). Réessayez plus tard ou utilisez une production mensuelle connue.');
    const body=await response.json();
    const monthly=body.outputs?.monthly?.fixed;
    if(!Array.isArray(monthly)||monthly.length!==12) throw new Error('Réponse mensuelle PVGIS incomplète.');
    const sorted=[...monthly].sort((a,b)=>a.month-b.month);
    if(sorted.some((m,i)=>m.month!==i+1||!Number.isFinite(m.E_m)||m.E_m<0)) throw new Error('Données PVGIS invalides.');
    const data={monthly:sorted.map(m=>m.E_m),provider:'PVGIS 5.3',retrievedAt:new Date().toISOString(),
      radiationDatabase:body.inputs?.meteo_data?.radiation_db||'PVGIS',parameters:values};
    if(cache.size>=LIMIT) cache.delete(cache.keys().next().value);
    cache.set(key,{time:Date.now(),data});
    return data;
  })();
  pending.set(key,request);
  try{return await request;}finally{pending.delete(key);}
}
