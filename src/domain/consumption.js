/** Additional electricity measured at the wall; excludes public charging. */
export function evAnnual(c){
  if(!['none','included','additional'].includes(c.evMode??'none'))throw new RangeError('Option véhicule invalide');
  if(c.evMode!=='additional')return 0;
  for(const [key,max] of [['evKm',200000],['evEfficiency',100],['evHomeShare',100]]){
    if(!Number.isFinite(c[key])||c[key]<0||c[key]>max)throw new RangeError('Paramètre véhicule invalide');
  }
  return c.evKm*c.evEfficiency/100*c.evHomeShare/100;
}
export function withVehicle(base,c){
  const extra=evAnnual(c);
  return base.map(v=>v+extra/12);
}
