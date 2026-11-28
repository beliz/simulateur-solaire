/**
 * Pure monthly energy and ten-year cash-flow model, independent of UI and providers.
 * Rates are fractions of PV production. Battery output is AFTER round-trip losses.
 * All energy in kWh, prices in EUR, rates in [0,1]. No chronological dispatch.
 */
export const MONTHS = ['Jan.', 'Fév.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
export const PROFILES = {
  balanced: [9,8,8,8,8,8,8,8,8,9,9,9],
  electric: [16,14,12,8,6,4,4,4,5,7,9,11],
};
export const sum = values => values.reduce((a,b) => a+b,0);
function number(value, name, min=0, max=Infinity) {
  if (!Number.isFinite(value) || value < min || value > max) throw new RangeError(name + ' invalide');
  return value;
}
export function energySeries(values, name) {
  if (!Array.isArray(values) || values.length !== 12) throw new RangeError(name + ' : 12 mois nécessaires');
  return values.map(v => number(v, name));
}
export function distributeAnnual(annual, profile='balanced') {
  number(annual,'Consommation');
  const weights = PROFILES[profile];
  if (!weights) throw new RangeError('Profil inconnu');
  return weights.map(w => annual*w/sum(weights));
}
export function validateConfig(c) {
  energySeries(c.production,'Production');
  energySeries(c.consumption,'Consommation');
  number(c.directRate,'Autoconsommation directe',0,1);
  number(c.batteryRate,'Autoconsommation batterie',0,1);
  if(typeof c.batteryEnabled !== 'boolean') throw new TypeError('Batterie invalide');
  number(c.efficiency,'Rendement',0.01,1);
  number(c.capacity,'Capacité',c.batteryEnabled ? 0.01 : 0);
  for (const key of ['solarCost','batteryCost','price','maintenance','batteryMaintenance','replacementCost'])
    number(c[key],key);
  number(c.degradation,'Dégradation panneaux',0,0.2);
  number(c.batteryFade,'Dégradation batterie',0,0.2);
  number(c.priceGrowth,'Évolution du tarif',-0.2,0.2);
  number(c.replacementYear,'Année de remplacement',0,10);
  if(!Number.isInteger(c.replacementYear)) throw new RangeError('Année entière nécessaire');
  return c;
}
export function calculateYear(config, year=1) {
  const c=validateConfig(config);
  number(year,'Année',1,10);
  const pvFactor=(1-c.degradation)**(year-1);
  const batteryAge=c.replacementYear>0 && year>=c.replacementYear ? year-c.replacementYear : year-1;
  const batteryFactor=(1-c.batteryFade)**batteryAge;
  const months=c.production.map((base,i)=>{
    const production=base*pvFactor, consumption=c.consumption[i];
    const direct=Math.min(production*c.directRate,consumption);
    const remaining=consumption-direct, surplus=production-direct;
    // Conservative monthly-only assumption: useful battery target fades with capacity.
    // This is NOT hourly simulation, and capacity does not guarantee a requested rate.
    const battery=c.batteryEnabled ? Math.min(production*c.batteryRate*batteryFactor,remaining,surplus*c.efficiency) : 0;
    const charge=battery/c.efficiency;
    const losses=charge-battery;
    const unused=Math.max(0,surplus-charge);
    const grid=Math.max(0,remaining-battery);
    return {production,consumption,direct,battery,charge,losses,unused,grid};
  });
  const totals=Object.fromEntries(Object.keys(months[0]).map(key=>[key,sum(months.map(m=>m[key]))]));
  const useful=totals.direct+totals.battery;
  const capacity=c.capacity*batteryFactor;
  // Output-based equivalent cycles: useful energy delivered / usable delivered capacity.
  return {months,totals,useful,directRate:totals.production ? totals.direct/totals.production : 0,
    batteryRate:totals.production ? totals.battery/totals.production : 0,
    autonomy:totals.consumption ? useful/totals.consumption : 0,
    cycles:c.batteryEnabled && capacity>0 ? totals.battery/capacity : 0,
    effectiveCapacity:capacity};
}
function crossing(rows,key) {
  if(rows[0][key]>=0) return 0;
  for(let i=1;i<rows.length;i++) {
    if(rows[i-1][key]<0 && rows[i][key]>=0) return i-1+(-rows[i-1][key])/(rows[i][key]-rows[i-1][key]);
  }
  return null;
}
export function simulate(config) {
  const c=validateConfig(config);
  const firstYear=calculateYear(c);
  const rows=[{year:0,solar:-c.solarCost,combined:-c.solarCost-(c.batteryEnabled?c.batteryCost:0),
    incremental:c.batteryEnabled?-c.batteryCost:0,solarSaving:0,batterySaving:0,netSolar:0,netCombined:0,replacement:0,price:c.price}];
  for(let year=1;year<=10;year++) {
    const result=calculateYear(c,year);
    const price=c.price*(1+c.priceGrowth)**(year-1);
    const solarSaving=result.totals.direct*price;
    const batterySaving=result.totals.battery*price;
    const replacement=c.batteryEnabled && c.replacementYear===year ? c.replacementCost : 0;
    const netSolar=solarSaving-c.maintenance;
    const netCombined=netSolar+batterySaving-(c.batteryEnabled?c.batteryMaintenance:0)-replacement;
    const prev=rows.at(-1);
    rows.push({year,solarSaving,batterySaving,netSolar,netCombined,replacement,price,
      solar:prev.solar+netSolar,combined:prev.combined+netCombined,
      incremental:prev.incremental+netCombined-netSolar});
  }
  const notices=[];
  if(firstYear.directRate+0.0001<c.directRate) notices.push('Le taux direct est plafonné par la consommation de certains mois.');
  if(c.batteryEnabled && firstYear.batteryRate+0.0001<c.batteryRate)
    notices.push('Le taux via batterie est plafonné par les besoins restants et le surplus disponible après pertes.');
  if(c.batteryEnabled && firstYear.cycles>365)
    notices.push('Ce scénario exige plus d’un cycle complet équivalent par jour en moyenne. Vérifiez sa faisabilité : le calcul mensuel ne la garantit pas.');
  return {firstYear,rows,notices,payback:{solar:crossing(rows,'solar'),combined:crossing(rows,'combined'),
    incremental:c.batteryEnabled?crossing(rows,'incremental'):null}};
}
