/** Capacity of the original battery after elapsed years; no replacement or failure prediction. */
export function batteryHealth(config,elapsedYears){
 const remaining=(1-config.batteryFade)**elapsedYears;
 const capacity=config.capacity*remaining;
 return {elapsedYears,remaining,capacity,usable:capacity*(config.preservation?(config.socMax-config.socMin)/100:1)};
}
export function monthsToCapacity(config,threshold=.7){
 return config.batteryFade>0?Math.ceil(Math.log(threshold)/Math.log(1-config.batteryFade)*12):null;
}
