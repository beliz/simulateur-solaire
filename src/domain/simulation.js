import {automaticYears,DEFAULT_BATTERY_YEARS,batteryHealth} from './battery-health.js';
import {investment} from './costs.js';
/**
 * Pure monthly energy and annual cash-flow model, independent of UI and providers.
 * Rates are fractions of PV production. Battery input rate is BEFORE round-trip losses; useful output is AFTER losses.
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
  investment(c);
  energySeries(c.production,'Production');
  energySeries(c.consumption,'Consommation');
  number(c.directRate,'Autoconsommation directe',0,1);
  number(c.batteryRate,'Autoconsommation batterie',0,1);
  if(typeof c.batteryEnabled !== 'boolean') throw new TypeError('Batterie invalide');
  number(c.efficiency,'Rendement',0.01,1);
  number(c.capacity,'Capacité',c.batteryEnabled ? 0.01 : 0);
  for (const key of ['solarCost','batteryCost','price','replacementCost'])
    number(c[key],key);
  if(c.preservation!==undefined&&typeof c.preservation!=='boolean')throw new TypeError('Préservation invalide');
  if(c.preservation){number(c.socMin,'Charge minimale',0,99);number(c.socMax,'Charge maximale',1,100);if(c.socMin>=c.socMax)throw new RangeError('La charge minimale doit être inférieure à la charge maximale.');}
  number(c.panelFade??0,'Vieillissement panneaux',0,0.2);
  number(c.inverterLoss??0,'Pertes onduleur',0,0.5);
  number(c.batteryFade,'Dégradation batterie',0,0.2);
  number(c.priceGrowth,'Évolution du tarif',-0.2,0.2);
  if(!['none','duration'].includes(c.replacementMode??'none'))throw new RangeError('Remplacement invalide');
  if(!['auto',10,15,20,30].includes(c.studyYears??'auto')) throw new RangeError('Durée d’étude invalide');
  number(c.panelLifetimeYears??30,'Durée de vie des panneaux',1,60);
  if(!Number.isInteger(c.panelLifetimeYears??30)) throw new RangeError('Durée entière nécessaire');
  const duration=c.batteryLifetimeYears??DEFAULT_BATTERY_YEARS;
  number(duration,'Durée de fonctionnement de la batterie',1,60);
  if(!Number.isInteger(duration))throw new RangeError('Durée de batterie en années entières nécessaire');
  number(c.batteryLifetimeCycles??6000,'Cycles constructeur',1,100000);
  if(!Number.isInteger(c.batteryLifetimeCycles??6000))throw new RangeError('Nombre de cycles entier nécessaire');

  return c;
}
function newLedger(){return {used:0,startYear:1,retired:false,events:[]};}
function runYear(c,year,ledger) {
  const panelActive=year<=(c.panelLifetimeYears??30);
  const pvFactor=panelActive?(1-(c.panelFade??0))**(year-1)*(c.productionMode==='pvgis'?1-(c.inverterLoss??0):1):0;
  let cycles=0,replacements=0;
  // The initial battery provides N full years. Only buy a replacement if
  // there is a use for storage in the next year of the projection.
  if(c.batteryEnabled && year-ledger.startYear>=(c.batteryLifetimeYears??DEFAULT_BATTERY_YEARS)){
    if(!ledger.retired)ledger.events.push({year,month:1});
    ledger.retired=true;
    if(c.replacementMode==='duration' && c.batteryRate>0 && c.directRate<1 &&
       c.production.some((p,i)=>p*pvFactor>0 && c.consumption[i]>p*pvFactor*c.directRate)){
      ledger.used=0;ledger.startYear=year;ledger.retired=false;replacements=1;
    }
  }
  const active=c.batteryEnabled&&!ledger.retired;
  const batteryFactor=active?(1-c.batteryFade)**(year-ledger.startYear):0;
  const capacity=c.capacity*batteryFactor;
  const months=c.production.map((base,i)=>{
    const production=base*pvFactor,consumption=c.consumption[i];
    const direct=Math.min(production*c.directRate,consumption),remaining=consumption-direct,surplus=production-direct;
    const dailyLimit=c.preservation?[31,28,31,30,31,30,31,31,30,31,30,31][i]*capacity*(c.socMax-c.socMin)/100:Infinity;
    const battery=active?Math.min(production*c.batteryRate*batteryFactor*c.efficiency,remaining,surplus*c.efficiency,dailyLimit):0;
    if(active)cycles+=battery/capacity;
    const charge=battery/c.efficiency,losses=charge-battery,unused=Math.max(0,surplus-charge),grid=Math.max(0,remaining-battery);
    return {production,consumption,direct,battery,charge,losses,unused,grid};
  });
  ledger.used+=cycles;
  const totals=Object.fromEntries(Object.keys(months[0]).map(key=>[key,sum(months.map(m=>m[key]))]));
  const useful=totals.direct+totals.battery;
  return {months,totals,useful,directRate:totals.production?totals.direct/totals.production:0,
    batteryRate:totals.production?totals.battery/totals.production:0,autonomy:totals.consumption?useful/totals.consumption:0,
    cycles,replacements,cumulativeCycles:ledger.used,effectiveCapacity:capacity*(c.preservation?(c.socMax-c.socMin)/100:1),panelActive,batteryRetired:ledger.retired};
}
export function calculateYear(config,year=1){
  const c=validateConfig(config);number(year,'Année',1,60);
  if(!Number.isInteger(year))throw new RangeError('Année entière nécessaire');
  const ledger=newLedger();let result;
  for(let i=1;i<=year;i++)result=runYear(c,i,ledger);
  return result;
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
  const studyYears=(!c.studyYears||c.studyYears==='auto')?automaticYears(c):c.studyYears;
  const ledger=newLedger(),years=[];
  const costs=investment(c);
  const rows=[{year:0,solar:-costs.solar,combined:-costs.total,
    incremental:-costs.battery,solarSaving:0,batterySaving:0,netSolar:0,netCombined:0,replacement:0,price:c.price}];
  for(let year=1;year<=studyYears;year++) {
    const result=runYear(c,year,ledger);years.push(result);
    const price=c.price*(1+c.priceGrowth)**(year-1);
    const solarSaving=result.totals.direct*price;
    const batterySaving=result.totals.battery*price;
    const replacement=result.replacements*c.replacementCost;
    const netSolar=solarSaving;
    const netCombined=netSolar+batterySaving-replacement;
    const prev=rows.at(-1);
    rows.push({year,batteryCycles:result.cycles,cumulativeCycles:result.cumulativeCycles,panelActive:result.panelActive,batteryRetired:result.batteryRetired,solarSaving,batterySaving,netSolar,netCombined,replacement,price,
      solar:prev.solar+netSolar,combined:prev.combined+netCombined,
      incremental:prev.incremental+netCombined-netSolar});
  }
  const firstYear=years[0],notices=[];
  const purchases=years.flatMap((y,i)=>y.replacements?[i+1]:[]);
  if(purchases.length)notices.push('Batteries de remplacement achetées en année '+purchases.join(', ')+'.');
  else if(ledger.events.length)notices.push('La batterie cesse de contribuer à partir de l’année '+ledger.events[0].year+'.');
  if((c.panelLifetimeYears??30)<studyYears)notices.push('La production cesse après '+c.panelLifetimeYears+' ans, selon la durée de vie choisie. Aucun remplacement de panneaux n’est financé.');
  if(firstYear.directRate+0.0001<c.directRate) notices.push('Le taux direct est plafonné par la consommation de certains mois.');
  if(c.batteryEnabled && firstYear.totals.charge/(firstYear.totals.production||1)+0.0001<c.batteryRate)
    notices.push('La part envoyée à la batterie est plafonnée par le surplus, les besoins restants et, avec la préservation, la plage de capacité accessible (un parcours par jour au maximum).');
  if(c.batteryEnabled && firstYear.cycles>365)
    notices.push('Ce scénario exige plus d’un cycle complet équivalent par jour en moyenne. Vérifiez sa faisabilité : le calcul mensuel ne la garantit pas.');
  // Project the original battery independently of the selected financial horizon.
  let firstBattery=null;
  if(c.batteryEnabled){
    const duration=automaticYears(c);
    const cycles=duration<=studyYears?years[duration-1].cumulativeCycles:calculateYear(c,duration).cumulativeCycles;
    firstBattery={...batteryHealth(c,duration),cycles};
    if(cycles>c.batteryLifetimeCycles)notices.push('Sur la durée retenue, les cycles estimés dépassent le repère du fabricant. Comparez avec une durée plus courte.');
  }
  return {studyYears,years,costs,firstBattery,retirements:ledger.events,firstYear,rows,notices,payback:{solar:costs.canCompare?crossing(rows,'solar'):null,combined:crossing(rows,'combined'),
    incremental:costs.canCompare&&c.batteryEnabled?crossing(rows,'incremental'):null}};
}
