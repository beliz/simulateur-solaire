import test from 'node:test';
import assert from 'node:assert/strict';
import {consumptionPreview,energyLineChart,priceProjection} from '../src/ui/input-charts.js';
import {ELECTRICITY_HISTORY} from '../src/data/electricity-history.js';
import {freshState} from '../src/data/defaults.js';
import {simulate,distributeAnnual} from '../src/domain/simulation.js';

test('La projection tarifaire suit exactement les prix du calcul financier',()=>{
  for(const priceGrowth of [-.2,0,.03,.2])for(const price of [0,.25,1]){
    const projection=priceProjection(price,priceGrowth);
    const rows=simulate({...freshState(),price,priceGrowth,studyYears:30}).rows.slice(1);
    assert.deepEqual(projection.map(p=>p.value),rows.map(r=>r.price));
    const svg=energyLineChart(projection,{projection:true});
    assert.match(svg,/stroke-dasharray="7 5"/);assert.doesNotMatch(svg,/NaN|Infinity/);
  }
  assert.deepEqual(priceProjection(NaN,.03),[]);
});
test('Aperçu mensuel : données nulles, profils et valeurs saisies',()=>{
  const zero=consumptionPreview(Array(12).fill(0));assert.doesNotMatch(zero,/NaN|Infinity/);
  assert.equal((zero.match(/<rect /g)||[]).length,12);
  const electric=consumptionPreview(distributeAnnual(6000,'electric'));
  const balanced=consumptionPreview(distributeAnnual(6000,'balanced'));assert.notEqual(electric,balanced);
  assert.match(consumptionPreview([123,...Array(11).fill(0)]),/123 kWh/);
  assert.equal(consumptionPreview([1]),'');assert.equal(consumptionPreview(Array(12).fill(NaN)),'');
});
test('Historique documenté : 30 observations complètes, base 2015 cohérente',()=>{
  const h=ELECTRICITY_HISTORY;
  assert.equal(h.points.length,30);
  assert.deepEqual(h.points.map(p=>p.year),Array.from({length:30},(_,i)=>1996+i));
  assert.equal(h.points.find(p=>p.year===2015).index,100);
  assert.ok(h.points.every(p=>Number.isFinite(p.index)&&p.index>0));
  assert.match(h.api,/geo=FR/);assert.match(h.api,/coicop=CP0451/);
  assert.doesNotMatch(energyLineChart(h.points.map(p=>({year:p.year,value:p.index}))),/stroke-dasharray/);
});
