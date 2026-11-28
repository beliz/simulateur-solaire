/** Verified manufacturer characteristics; prices and efficiency are user assumptions. */
const source='https://fr.ecoflow.com/collections/all-products/products/stream-ultra-pro';
const common={brand:'EcoFlow',verifiedAt:'2026-11-28',source,chemistry:'LFP',nominalUnitKWh:1.92,usableFraction:0.9,cycles:6000,capacityRetention:0.7,gridOutputW:800};
export const CATALOG=[
  {id:'custom',label:'Configuration libre'},
  {...common,id:'ecoflow-pro-900',label:'EcoFlow STREAM Pro · 2 × 450 Wc',model:'STREAM Pro',location:{panelCount:2,panelWatts:450},batteryCount:1,capacity:1.728,pvInputW:1500},
  {...common,id:'ecoflow-ultra-1800',label:'EcoFlow STREAM Ultra · 4 × 450 Wc',model:'STREAM Ultra',location:{panelCount:4,panelWatts:450},batteryCount:1,capacity:1.728,pvInputW:2000},
  {...common,id:'ecoflow-ultra-ac-1800',label:'EcoFlow STREAM Ultra + AC Pro · 4 × 450 Wc',model:'STREAM Ultra + STREAM AC Pro',location:{panelCount:4,panelWatts:450},batteryCount:2,capacity:3.456,pvInputW:2000},
];
export function applyPreset(state,id){
  const p=CATALOG.find(p=>p.id===id);
  if(!p || !p.location) return {...state,catalogId:'custom'};
  return {...state,catalogId:p.id,location:{...state.location,...p.location},batteryEnabled:true,batteryCount:p.batteryCount,capacity:p.capacity,productionMode:'pvgis',productionSource:null};
}
