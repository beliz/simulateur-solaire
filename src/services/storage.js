import {freshState,SCHEMA_VERSION} from '../data/defaults.js';
import {validateConfig} from '../domain/simulation.js';
const KEY='solaire:scenario:v1';
export function loadState() {
  try {
    const saved=JSON.parse(localStorage.getItem(KEY));
    if(!saved || saved.version!==SCHEMA_VERSION) return freshState();
    const state={...freshState(),...saved,location:{...freshState().location,...saved.location}};
    state.degradation=0;delete state.maintenance;delete state.batteryMaintenance;delete state.replacementYear;
    state.baseConsumption=saved.baseConsumption??saved.consumption;
    state.consumption=[...state.baseConsumption];
    for(const key of ['evMode','evKm','evEfficiency','evHomeShare'])delete state[key];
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
