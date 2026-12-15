import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG,applyPreset} from '../src/data/catalog.js';
import {freshState} from '../src/data/defaults.js';
import {kitLabel} from '../src/ui/kits.js';
import {investment} from '../src/domain/costs.js';
test('Un kit active sa batterie et son prix global sans additionner les anciens équipements',()=>{
 for(const p of CATALOG.filter(p=>p.kind!=='panels'&&Number.isFinite(p.price))){
   const state=applyPreset({...freshState(),batteryEnabled:false,pricingMode:'detailed',kitCost:99999,accessoriesCost:123},p.id);
   assert.equal(state.batteryEnabled,true);assert.equal(state.catalogId,p.id);assert.equal(state.pricingMode,'kit');assert.equal(state.kitCost,p.price);
   assert.equal(investment(state).total,p.price+123);assert.equal(state.capacity,p.capacity);
   assert.match(kitLabel(p),/\(.*€\)$/);
 }
});
test('Les panneaux seuls utilisent le tarif du lot et un budget détaillé sans batterie',()=>{
 const panels=CATALOG.filter(p=>p.kind==='panels');
 assert.equal(panels.length,4);
 assert.ok(!CATALOG.some(p=>/STREAM (Ultra|Pro)/.test(p.label)));
 for(const p of panels){
   const previous=applyPreset({...freshState(),inverterCost:150,accessoriesCost:80},'ecoflow-5000-8');
   const c=applyPreset(previous,p.id);
   assert.equal(c.batteryEnabled,false);assert.equal(c.pricingMode,'detailed');
   assert.equal(c.solarCost,p.price);assert.equal(c.inverterType,'standalone');
   assert.equal(c.location.panelCount,p.location.panelCount);assert.equal(c.location.panelWatts,p.location.panelWatts);
   assert.equal(investment(c).total,p.price+230);
   assert.ok(!kitLabel(p).includes('kWh'));assert.match(kitLabel(p),/€/);
   assert.equal(applyPreset(c,'ecoflow-5000-8').batteryEnabled,true);
 }
});
test('La migration retire uniquement l’ajout véhicule et conserve les consommations du foyer',async()=>{
 const {loadState}=await import('../src/services/storage.js');
 const previous=globalThis.localStorage,c={...freshState(),evMode:'additional',evKm:12000,evEfficiency:20,evHomeShare:100};
 c.consumption=c.baseConsumption.map(v=>v+200);
 globalThis.localStorage={getItem:()=>JSON.stringify(c)};
 try{const restored=loadState();assert.deepEqual(restored.consumption,c.baseConsumption);assert.equal('evMode' in restored,false);assert.equal('evKm' in restored,false);}
 finally{globalThis.localStorage=previous;}
});

test('Les kits reprennent la capacité fabricant sans abattement caché',()=>{
 for(const p of CATALOG.filter(p=>p.id!=='custom'&&p.kind!=='panels')){
  assert.ok(Math.abs(p.capacity-p.nominalUnitKWh*p.batteryCount)<1e-8);
  assert.equal(applyPreset(freshState(),p.id).capacity,p.capacity);
 }
});
test('Les anciennes capacités de kit sont corrigées, les valeurs personnalisées conservées',async()=>{
 const {loadState}=await import('../src/services/storage.js');
 const previous=globalThis.localStorage,p=CATALOG.find(p=>p.id==='ecoflow-5000');
 try{
  for(const [capacity,expected] of [[4.5216,5.024],[4,4]]){
   const saved={...applyPreset(freshState(),p.id),capacity};delete saved.capacityCatalogVersion;
   globalThis.localStorage={getItem:()=>JSON.stringify(saved)};
   assert.equal(loadState().capacity,expected);
  }
  const saved={...applyPreset(freshState(),p.id),capacity:4.5216};
  globalThis.localStorage={getItem:()=>JSON.stringify(saved)};
  assert.equal(loadState().capacity,4.5216);
 }finally{globalThis.localStorage=previous;}
});

test('Une configuration retirée conserve les valeurs de la simulation en mode libre',async()=>{
 const {loadState}=await import('../src/services/storage.js');
 const previous=globalThis.localStorage;
 const saved={...freshState(),catalogId:'ecoflow-ultra-1800',pricingMode:'kit',kitCost:2300,capacity:1.92};
 globalThis.localStorage={getItem:()=>JSON.stringify(saved)};
 try{
  const c=loadState();
  assert.equal(c.catalogId,'custom');assert.equal(c.capacity,1.92);assert.equal(investment(c).total,2300);
 }finally{globalThis.localStorage=previous;}
});
