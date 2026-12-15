import test from 'node:test';
import assert from 'node:assert/strict';
import {generateReport,validateReport} from '../server/report.js';
import {freshState} from '../src/data/defaults.js';
import {applyPreset,CATALOG} from '../src/data/catalog.js';
import {simulate} from '../src/domain/simulation.js';
import {reportSummary} from '../src/domain/report.js';

test('Chaque kit est sourcé, préremplit sa capacité et préserve le budget utilisateur',()=>{
  for(const p of CATALOG.filter(p=>p.source)){
    const c=applyPreset({...freshState(),solarCost:876,batteryCost:543},p.id);
    assert.equal(c.solarCost,876);assert.equal(c.batteryCost,543);
    assert.equal(c.productionSource,null);assert.equal(c.productionMode,'pvgis');
    assert.equal(c.location.panelCount,p.location?.panelCount??0);
    assert.ok(Math.abs(c.capacity-p.nominalUnitKWh*p.batteryCount*p.usableFraction)<1e-10);
  }
});
test('Le récapitulatif utilise le taux réellement retenu et les unités énergétiques',()=>{
  const c={...freshState(),consumption:Array(12).fill(1)};
  const s=reportSummary(c,simulate(c));
  assert.equal(s.annualConsumption,12);assert.equal(s.peakWatts,3200);
  assert.ok(s.actualRate<s.requestedRate);
});
test('Le PDF est un vrai document paginé avec police embarquée',async()=>{
  for(const batteryEnabled of [true,false])for(const studyYears of [10,15,20,30]){
    const pdf=await generateReport({...freshState(),productionMode:'manual',batteryEnabled,studyYears});
    assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
    assert.match(pdf.toString('latin1'),/\/Count [2-9]\b/);
    assert.match(pdf.toString('latin1'),/Skia\/PDF/);
    assert.match(pdf.toString('latin1'),/FontFile2/);
    assert.match(pdf.toString('latin1'),/Subtype \/Image/);
    assert.ok(pdf.length>15000);
  }
});
test('Un rapport refuse les données invalides ou un PVGIS périmé',()=>{
  assert.throws(()=>validateReport({...freshState(),batteryCount:0}));
  assert.throws(()=>validateReport({...freshState(),productionMode:'pvgis'}));
  assert.throws(()=>validateReport({...freshState(),location:{...freshState().location,lat:200}}));
});

test('Le PDF accepte le kit global sans répartition artificielle du prix',async()=>{
 for(const batteryEnabled of [true,false]){
  const c={...freshState(),productionMode:'manual',pricingMode:'kit',kitCost:3000,accessoriesCost:150,batteryEnabled};
  const pdf=await generateReport(c);
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
  assert.equal(simulate(c).costs.total,3150);
 }
});

test('Le budget de la carte et du bilan reste identique pour tout type d’onduleur',async()=>{
 const {installation}=await import('../src/domain/report.js');
 const c={...freshState(),solarCost:3000,accessoriesCost:300,inverterCost:800,batteryCost:400};
 const price=c=>installation(c).rows.at(-1)[1].replace(/\s/g,'');
 assert.equal(price(c),'3000€(panneaux)+300€(supports)+800€(onduleur)+400€(stockage)=4500€');
 const kit=applyPreset({...c,accessoriesCost:600},'ecoflow-5000-8');
 assert.equal(price(kit),'2899€(kit)+600€(supports)=3499€');
 for(const inverterType of ['battery','panels','standalone']){
   const mixed={...kit,inverterType,kitIncludes:{...kit.kitIncludes,inverter:false}};
   assert.ok(price(mixed).endsWith('=4299€'));
   assert.equal(simulate(mixed).rows[0].combined,-4299);
 }
 const scenario={...c,productionMode:'manual',production:Array(12).fill(100),consumption:Array(12).fill(150)};
 const year=simulate(scenario).firstYear;
 assert.equal(year.totals.charge,480);assert.equal(year.totals.battery,408);
});

test('Le bilan distingue une couverture mensuelle de 100 % et la part de production utilisée',async()=>{
 const production=Array(12).fill(0);
 production[6]=663;
 const r=simulate({...freshState(),productionMode:'manual',gridReserve:0,production,consumption:Array(12).fill(250)});
 const months=r.firstYear.months,july=months[6];
 assert.equal(july.direct,198.9);
 assert.equal(july.battery.toFixed(1),'51.1');
 assert.equal(july.grid,0);
 assert.equal(((july.direct+july.battery)/july.production*100).toFixed(1),'37.7');
});

test('Le curseur réseau reprend les anciennes valeurs au cran disponible le plus proche',async()=>{
 const {loadState}=await import('../src/services/storage.js');
 const previous=globalThis.localStorage;
 try{
   for(const [gridReserve,expected] of [[0,0],[.04,0],[.08,.1],[.2,.2],[.6,.2]]){
     globalThis.localStorage={getItem:()=>JSON.stringify({...freshState(),gridReserve})};
     assert.equal(loadState().gridReserve,expected);
   }
 }finally{globalThis.localStorage=previous;}
});
