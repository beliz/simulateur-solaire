/** Capacity of the original battery after elapsed years; no replacement or failure prediction. */
export function batteryHealth(config,elapsedYears){
 const remaining=(1-config.batteryFade)**elapsedYears;
 const capacity=config.capacity*remaining;
 return {elapsedYears,remaining,capacity,usable:capacity*(config.preservation?(config.socMax-config.socMin)/100:1)};
}
export function monthsToCapacity(config,threshold=.7){
 return config.batteryFade>0?Math.ceil(Math.log(threshold)/Math.log(1-config.batteryFade)*12):null;
}

// Planning indicator only. Capacity loss does not trigger a replacement invoice.
export function serviceLife(config,cycleMonths){
 const capacityMonths=monthsToCapacity(config);
 if(capacityMonths!==null && (cycleMonths===null||capacityMonths<=cycleMonths))
  return {months:capacityMonths,reason:'70 % de capacité restante'};
 return {months:cycleMonths,reason:cycleMonths===null?'Aucun seuil atteint':'Nombre de cycles atteint au rythme de la première année'};
}
