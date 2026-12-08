import {sum} from './simulation.js';
import {CATALOG} from '../data/catalog.js';
export function reportSummary(c,r){
  return {annualConsumption:sum(c.consumption),peakWatts:c.location.panelCount*c.location.panelWatts,
    batteryCount:c.batteryEnabled?(c.batteryCount||1):0,capacity:c.batteryEnabled?r.firstYear.effectiveCapacity:0,
    requestedRate:c.directRate+(c.batteryEnabled?c.batteryRate:0),actualRate:r.firstYear.directRate+r.firstYear.batteryRate,
    kit:CATALOG.find(p=>p.id===c.catalogId)?.label||'Configuration libre'};
}
