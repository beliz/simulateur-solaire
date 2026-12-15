import {PRODUCTS} from './products.js';
export const CATALOG=[{id:'custom',label:'Configuration libre'},...PRODUCTS];
export function productLink(product){
  if(product?.archived)return null;
  for(const key of ['affiliateUrl','productUrl','source']){
    const raw=product?.[key];if(!raw)continue;
    try{const url=new URL(raw);if(url.protocol==='https:')return {url:url.href,affiliated:key==='affiliateUrl'};}catch{}
  }
  return null;
}
export function applyPreset(state,id){
  const p=CATALOG.find(p=>p.id===id);
  if(!p || p.id==='custom')return {...state,catalogId:'custom',pricingMode:'detailed',kitIncludes:undefined,batteryCount:1};
  return {...state,catalogId:p.id,capacityCatalogVersion:1,pricingMode:'kit',kitIncludes:{panels:true,inverter:p.inverterIncluded??(p.inverterType!=='standalone'),battery:true,accessories:false},kitCost:Number.isFinite(p.price)?p.price:null,inverterType:p.inverterType||'battery',location:{...state.location,...(p.location?.panelCount?p.location:{panelCount:0,panelWatts:0})},batteryEnabled:true,
    batteryCount:p.batteryCount,capacity:p.capacity,batteryLifetimeCycles:p.cycles,
    productionMode:'pvgis',productionSource:null};
}
