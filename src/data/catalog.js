import {PRODUCTS} from './products.js';
export const CATALOG=[{id:'custom',label:'Configuration libre'},...PRODUCTS];
export function productLink(product){
  for(const key of ['affiliateUrl','productUrl','source']){
    const raw=product?.[key];if(!raw)continue;
    let url;
    try{url=new URL(raw);}catch{continue;}
    if(url.protocol!=='https:')continue;
    const ecoflow=url.hostname==='ecoflow.com'||url.hostname.endsWith('.ecoflow.com');
    if(ecoflow)url.searchParams.set('aff','4');
    return {url:url.href,affiliated:ecoflow||key==='affiliateUrl'};
  }
  return null;
}
export function applyPreset(state,id){
  const p=CATALOG.find(p=>p.id===id);
  if(!p || p.id==='custom')return {...state,catalogId:'custom',pricingMode:'detailed',kitIncludes:undefined,batteryCount:1};
  if(p.kind==='panels')return {
    ...state,catalogId:p.id,location:{...state.location,...p.location},
    pricingMode:'detailed',kitIncludes:undefined,solarCost:p.price,
    batteryEnabled:false,batteryCount:1,
    inverterType:state.inverterType==='battery'?'standalone':state.inverterType,
    productionMode:'pvgis',productionSource:null
  };
  return {...state,catalogId:p.id,capacityCatalogVersion:1,pricingMode:'kit',kitIncludes:{panels:true,inverter:p.inverterIncluded??(p.inverterType!=='standalone'),battery:true,accessories:false},kitCost:Number.isFinite(p.price)?p.price:null,inverterType:p.inverterType||'battery',location:{...state.location,...(p.location?.panelCount?p.location:{panelCount:0,panelWatts:0})},batteryEnabled:true,
    batteryCount:p.batteryCount,capacity:p.capacity,batteryLifetimeCycles:p.cycles,
    productionMode:'pvgis',productionSource:null};
}
