export function locationKey(location) {
  return JSON.stringify(['lat','lon','tilt','azimuth','panelCount','panelWatts','loss'].map(k=>location[k]));
}
export async function fetchProduction(location,signal) {
  const params=new URLSearchParams(Object.entries(location).map(([k,v])=>[k,String(v)]));
  const response=await fetch('/api/pvgis?'+params,{signal});
  let data;
  try {data=await response.json();} catch {throw new Error('Le serveur PVGIS de l’application est indisponible. Lancez le projet avec npm start.');}
  if(!response.ok) throw new Error(data.error || 'Production indisponible.');
  if(!Array.isArray(data.monthly) || data.monthly.length!==12 || data.monthly.some(v=>!Number.isFinite(v)||v<0))
    throw new Error('Réponse PVGIS invalide.');
  return {...data,key:locationKey(location)};
}
