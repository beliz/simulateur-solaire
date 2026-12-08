/** Shared investment model for the browser, simulation and PDF. */
export function investment(c) {
  const mode=c.pricingMode??'detailed',inverterType=c.inverterType??'panels';
  if(!['detailed','kit'].includes(mode))throw new RangeError('Mode de prix invalide');
  if(!['panels','battery','standalone'].includes(inverterType))throw new RangeError('Type d’onduleur invalide');
  if(inverterType==='battery'&&!c.batteryEnabled)throw new RangeError('Un onduleur intégré à la batterie nécessite une batterie.');
  const amount=(key,fallback=0)=>{
    const value=c[key]??fallback;
    if(!Number.isFinite(value)||value<0)throw new RangeError(key+' invalide');
    return value;
  };
  const accessories=amount('accessoriesCost');
  if(mode==='kit'){
    const total=amount('kitCost')+accessories;
    return {mode,total,solar:total,battery:0,accessories,canCompare:false};
  }
  const solar=amount('solarCost')+(inverterType==='standalone'?amount('inverterCost'):0)+accessories;
  const battery=c.batteryEnabled?amount('batteryCost'):0;
  return {mode,total:solar+battery,solar,battery,accessories,canCompare:true};
}
