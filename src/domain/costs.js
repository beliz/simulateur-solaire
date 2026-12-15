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
  if(c.kitIncludes!==undefined){
    if(!c.kitIncludes||typeof c.kitIncludes!=='object'||Array.isArray(c.kitIncludes))throw new RangeError('Contenu du kit invalide');
    for(const key of ['panels','inverter','battery','accessories'])if(typeof c.kitIncludes[key]!=='boolean')throw new RangeError('Contenu du kit invalide');
  }
  const included=mode==='kit'?(c.kitIncludes??{panels:true,inverter:true,battery:true,accessories:false}):{};
  const accessories=included.accessories?0:amount('accessoriesCost');
  const items=[];
  function add(label,key){
    const value=amount(key);
    items.push({label,value});
    return value;
  }
  if(mode==='kit')add('Kit','kitCost');
  if(!included.panels)add('Panneaux','solarCost');
  if(accessories)add('Supports','accessoriesCost');
  if(!included.inverter)add('Onduleur','inverterCost');
  const storage=c.batteryEnabled&&!included.battery?add('Stockage','batteryCost'):0;
  const total=items.reduce((sum,item)=>sum+item.value,0);
  const battery=mode==='kit'?0:storage;
  return {mode,total,solar:total-battery,battery,accessories,canCompare:mode!=='kit',items};
}
