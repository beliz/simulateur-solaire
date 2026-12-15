/** Capacity of the original battery after elapsed years; no replacement or failure prediction. */
export function batteryHealth(config,elapsedYears){
 const remaining=(1-config.batteryFade)**elapsedYears;
 const capacity=config.capacity*remaining;
 return {elapsedYears,remaining,capacity,usable:capacity*(config.preservation?(config.socMax-config.socMin)/100:1)};
}
export function monthsToCapacity(config,threshold=.7){
 return config.batteryFade>0?Math.ceil(Math.log(threshold)/Math.log(1-config.batteryFade)*12):null;
}


export const DEFAULT_BATTERY_YEARS=15;
export function automaticYears(config){
 return config.batteryEnabled?(config.batteryLifetimeYears??DEFAULT_BATTERY_YEARS):30;
}
export function capacityMilestones(years){
 return [0,5,10,15,20,30].filter(year=>year<years).concat(years);
}
