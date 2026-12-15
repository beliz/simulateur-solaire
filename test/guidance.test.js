import test from 'node:test';
import assert from 'node:assert/strict';
import {directGuide} from '../src/ui/evidence.js';
import {monthsToCapacity} from '../src/domain/battery-health.js';
import {financeChart} from '../src/ui/charts.js';
import {simulate} from '../src/domain/simulation.js';
import {freshState} from '../src/data/defaults.js';

test('Conseil direct aux trois repères, entre eux et en surproduction',()=>{
 assert.deepEqual([2000,3000,4500,6000,30000].map(p=>directGuide(6000,p).rate),[75,50,40,30,20]);
 assert.equal(directGuide(0,2000),null);
 assert.equal(directGuide(1000,0),null);
});
test('Les anciens scénarios conservent les montants et migrent vers la durée automatique',async()=>{
 const {loadState}=await import('../src/services/storage.js');
 const old=globalThis.localStorage;
 const saved={...freshState(),studyYears:30,replacementMode:'cycles',replacementCost:675};
 delete saved.batteryLifetimeYears;
 globalThis.localStorage={getItem:()=>JSON.stringify(saved)};
 try{
  const c=loadState();
  assert.equal(c.replacementMode,undefined);assert.equal(c.replacementCost,undefined);
  assert.equal(simulate(c).studyYears,15);
  saved.studyYears=10;assert.equal(simulate(loadState()).studyYears,10);
 }finally{globalThis.localStorage=old;}
});
test('La courbe inclut tout le budget, y compris avec un prix global et sans stockage',()=>{
 for(const pricingMode of ['detailed','kit'])for(const batteryEnabled of [true,false]){
  const r=simulate({...freshState(),pricingMode,batteryEnabled,accessoriesCost:123});
  const svg=financeChart(r.rows);
  assert.equal(svg.match(/<polyline/g).length,1);
  assert.ok(!/Kit|Panneaux|NaN/.test(svg));
  assert.ok(svg.replace(/\s/g,'').includes('Bilannet-'+r.costs.total+'€'));
 }
});

test('Le franchissement de 70 % ne met pas hors service le stockage et ne facture rien',()=>{
 const c={...freshState(),productionMode:'manual',studyYears:20,batteryFade:.025,batteryLifetimeCycles:10000,replacementMode:'duration',batteryLifetimeYears:20};
 const r=simulate(c);
 const months=monthsToCapacity(c);
 assert.equal(months,170);
 assert.ok(r.years[15].effectiveCapacity<c.capacity*.7);
 assert.ok(r.years[15].totals.battery>0);
 assert.equal(r.rows[16].netCombined,r.rows[16].solarSaving+r.rows[16].batterySaving);
});
