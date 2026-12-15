import {PRODUCTS} from '../data/products.js';
import {freshState,SCHEMA_VERSION} from '../data/defaults.js';
import {validateConfig} from '../domain/simulation.js';
const KEY='solaire:scenario:v1';
export function loadState() {
  try {
    const saved=JSON.parse(localStorage.getItem(KEY));
    if(!saved || saved.version!==SCHEMA_VERSION) return freshState();
    const state={...freshState(),...saved,location:{...freshState().location,...saved.location}};
    if(!PRODUCTS.some(p=>p.id===state.catalogId))state.catalogId='custom';
    if(Number.isFinite(saved.gridReserve))state.gridReserve=Math.max(0,Math.min(4,Math.round(saved.gridReserve*20)))/20;
    if(saved.batteryLifetimeYears===undefined && saved.studyYears===30)state.studyYears='auto';
    delete state.replacementMode;delete state.replacementCost;
    if(saved.lossModelVersion!==2){state.productionSource=null;state.productionHistory=[];}
    if(saved.selfUseRateVersion!==2)state.batteryRate=Math.min(1-state.directRate,state.batteryRate/state.efficiency);
    state.selfUseRateVersion=2;
    state.lossModelVersion=2;state.location.loss=0;
    state.degradation=0;delete state.maintenance;delete state.batteryMaintenance;delete state.replacementYear;
    state.baseConsumption=saved.baseConsumption??saved.consumption;
    state.consumption=[...state.baseConsumption];
    for(const key of ['evMode','evKm','evEfficiency','evHomeShare'])delete state[key];
    if(!saved.capacityCatalogVersion){
      const product=PRODUCTS.find(p=>p.id===saved.catalogId);
      if(product&&Math.abs(saved.capacity-product.capacity*.9)<1e-8)state.capacity=product.capacity;
    }
    state.capacityCatalogVersion=1;
    state.productionHistory=saved.lossModelVersion===2&&Array.isArray(saved.productionHistory)?saved.productionHistory.slice(0,12):[];
    if(!state.city||typeof state.city.code!=='string'||typeof state.city.name!=='string')state.city=null;
    validateConfig(state);
    if(!['annual','monthly'].includes(state.consumptionMode) || !['balanced','electric'].includes(state.profile)) return freshState();
    if(!['manual','pvgis'].includes(state.productionMode)) return freshState();
    for(const value of Object.values(state.location)) if(!Number.isFinite(value)) return freshState();
    return state;
  } catch {return freshState();}
}
export function saveState(state) {
  try { localStorage.setItem(KEY,JSON.stringify(state)); return true; } catch {return false;}
}
