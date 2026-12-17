export function pvgisLocation(state){return {...state.location,loss:0,...(state.city?.code?{cityCode:state.city.code}:{})};}
export function locationKey(location) {
 return JSON.stringify(['loss-model-2',location.cityCode||null,...(location.cityCode?[]:[location.lat,location.lon]),...['tilt','azimuth','panelCount','panelWatts'].map(k=>location[k])]);
}
export async function fetchProduction(location,signal) {
 if(location.panelCount===0)return {monthly:Array(12).fill(0),provider:'Sans panneaux',retrievedAt:new Date().toISOString(),parameters:location,key:locationKey(location)};
 if(!location.cityCode)throw Error('Choisissez une commune dans « Ma situation » pour le calcul PVGIS.');
 const params=new URLSearchParams(Object.entries(location).map(([k,v])=>[k,String(v)]));
 params.delete('lat');params.delete('lon'); // Le serveur utilise uniquement le centre de la commune.
 const response=await fetch('/api/pvgis?'+params,{signal});let data;
 try{data=await response.json();}catch{throw Error('Le serveur PVGIS de l’application est indisponible.');}
 if(!response.ok)throw Error(data.error||'Production indisponible.');
 if(!Array.isArray(data.monthly)||data.monthly.length!==12||data.monthly.some(v=>!Number.isFinite(v)||v<0))throw Error('Réponse PVGIS invalide.');
 return {...data,key:locationKey(location)};
}
