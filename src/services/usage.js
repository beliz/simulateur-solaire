export function scenarioFromState(state){
 return {cityCode:state.city?.code||null,panelCount:state.location.panelCount,panelWatts:state.location.panelWatts,
  batteryEnabled:state.batteryEnabled,batteryCapacity:state.batteryEnabled?state.capacity:0,inverterType:state.inverterType,
  catalogId:state.catalogId,productionMode:state.productionMode,tilt:state.location.tilt,azimuth:state.location.azimuth};
}
export function trackUsage(event,state){
 try{
  const payload={event};
  if(event==='visit'){
   const day=new Date().toISOString().slice(0,10),key='solaire:visitor',saved=JSON.parse(localStorage.getItem(key)||'null');
   const visitor=saved?.day===day?saved.id:crypto.randomUUID();localStorage.setItem(key,JSON.stringify({day,id:visitor}));payload.visitor=visitor;
  }
  if(event==='simulation'&&state&&document.getElementById('share-simulation')?.checked)payload.scenario=scenarioFromState(state);
  fetch('/api/usage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(()=>{});
 }catch{}
}
