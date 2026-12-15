import test from 'node:test';
import assert from 'node:assert/strict';
import {directGuide} from '../src/ui/evidence.js';
import {serviceLife} from '../src/domain/battery-health.js';
import {financeChart} from '../src/ui/charts.js';
import {simulate} from '../src/domain/simulation.js';
import {freshState} from '../src/data/defaults.js';

test('Conseil direct aux trois repères, entre eux et en surproduction',()=>{
 assert.deepEqual([2000,3000,4500,6000,30000].map(p=>directGuide(6000,p).rate),[75,50,40,30,20]);
 assert.equal(directGuide(0,2000),null);
 assert.equal(directGuide(1000,0),null);
});
test('Le premier seuil de capacité ou de cycles fixe le repère sans modifier les remplacements',()=>{
 const c={batteryFade:0.02};
 assert.equal(serviceLife(c,770*12).months,212);
 assert.equal(serviceLife(c,60).months,60);
 assert.equal(serviceLife(c,null).months,212);
 assert.equal(serviceLife({batteryFade:0},120).months,120);
 assert.equal(serviceLife({batteryFade:0},null).months,null);
 const result=simulate({...freshState(),batteryLifetimeCycles:100000,replacementMode:'cycles',studyYears:30});
 assert.equal(result.rows.at(-1).replacement,0);
 assert.equal(result.retirements.length,0);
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
 const c={...freshState(),productionMode:'manual',studyYears:20,batteryFade:.025,batteryLifetimeCycles:10000,replacementMode:'cycles'};
 const r=simulate(c);
 const {months}=serviceLife(c,r.batteryLifetimeMonths);
 assert.equal(months,170);
 assert.ok(r.years[15].effectiveCapacity<c.capacity*.7);
 assert.ok(r.years[15].totals.battery>0);
 assert.equal(r.rows[16].replacement,0);
});
