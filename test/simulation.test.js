import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate,calculateYear,distributeAnnual,sum} from '../src/domain/simulation.js';
import {freshState} from '../src/data/defaults.js';
import {parsePvgisParams} from '../server/pvgis.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
test('Les profils préservent le total annuel',()=>{
  for(const profile of ['electric','balanced']) near(sum(distributeAnnual(6789,profile)),6789);
});
test('Conservation de l’énergie avec pertes et plafonds',()=>{
  for(let i=0;i<120;i++){
    const c={...freshState(),production:Array.from({length:12},(_,m)=>(m*71+i*37)%1250),
      consumption:Array.from({length:12},(_,m)=>(m*113+i*19)%1500),
      directRate:(i%11)/10,batteryRate:(i%9)/8,efficiency:0.6+(i%5)/10};
    const r=simulate(c);
    for(const m of r.firstYear.months){
      near(m.production,m.direct+m.battery+m.losses+m.unused);
      near(m.consumption,m.direct+m.battery+m.grid);
      near(m.charge*c.efficiency,m.battery);
      for(const value of Object.values(m)) assert.ok(value>=-1e-9);
    }
  }
});
test('1000 produits : 300 directs, 200 chargés, 180 restitués',()=>{
  const c={...freshState(),productionMode:'manual',production:Array(12).fill(1000),consumption:Array(12).fill(2000),batteryRate:0.2,efficiency:0.9};
  const m=calculateYear(c).months[0];
  near(m.direct,300);near(m.charge,200);near(m.battery,180);near(m.losses,20);near(m.unused,500);near(m.grid,1520);
});
test('Pas de besoin : ni économie ni stockage artificiel',()=>{
  const r=simulate({...freshState(),consumption:Array(12).fill(0)});
  near(r.firstYear.useful,0);near(r.firstYear.totals.charge,0);assert.equal(r.payback.combined,null);
});
test('Sans batterie : deux scénarios identiques et zéro perte batterie',()=>{
  const r=simulate({...freshState(),batteryEnabled:false});
  near(r.firstYear.totals.battery,0);near(r.firstYear.totals.losses,0);
  for(const row of r.rows) near(row.solar,row.combined);
});
test('Surplus insuffisant : pertes prises une seule fois',()=>{
  const r=calculateYear({...freshState(),productionMode:'manual',production:Array(12).fill(100),consumption:Array(12).fill(1000),directRate:0.8,batteryRate:1,efficiency:0.9});
  near(r.months[0].battery,18);near(r.months[0].losses,2);near(r.months[0].unused,0);
});
test('Amortissement et gain incrémental sans anciens frais d’entretien',()=>{
  const c={...freshState(),productionMode:'manual',production:Array(12).fill(100),consumption:Array(12).fill(1000),
    directRate:0.5,batteryRate:0.3,solarCost:300,batteryCost:200,price:1,degradation:0,batteryFade:0,panelFade:0,
    maintenance:100,batteryMaintenance:10,replacementYear:2,replacementCost:150};
  const r=simulate(c);
  near(r.rows[1].solar,300);near(r.payback.solar,0.5);
  assert.equal(r.rows[2].replacement,undefined);
  for(const row of r.rows) near(row.incremental,row.combined-row.solar);
  near(r.rows[1].batterySaving,360*c.efficiency);
});
test('Sans remplacement le vieillissement continue malgré une ancienne année enregistrée',()=>{
  const c={...freshState(),batteryFade:0.1,replacementYear:3};
  near(calculateYear(c,2).effectiveCapacity,4.5);
  near(calculateYear(c,3).effectiveCapacity,4.05);
});
test('Les données invalides sont refusées',()=>{
  for(const patch of [{price:NaN},{capacity:0},{efficiency:0},{production:[1]},{directRate:1.1}])
    assert.throws(()=>simulate({...freshState(),...patch}));
});
test('Paramètres PVGIS bornés et explicites',()=>{
  const values={lat:46,lon:4,tilt:30,azimuth:180,panelCount:8,panelWatts:400,loss:14};
  assert.deepEqual(parsePvgisParams(new URLSearchParams(values)),{...values,loss:0});
  assert.throws(()=>parsePvgisParams(new URLSearchParams({...values,lat:100})));
  assert.throws(()=>parsePvgisParams(new URLSearchParams({...values,panelCount:1.5})));
  assert.throws(()=>parsePvgisParams(new URLSearchParams({...values,lat:''})));
});

test('La marge réseau réduit le stockage avant le direct et conserve les kWh',()=>{
 const c={...freshState(),productionMode:'manual',production:Array(12).fill(663),consumption:Array(12).fill(250),price:.2};
 const r=simulate(c),m=r.firstYear.months[6];
 near(m.direct,198.9);near(m.battery,26.1);near(m.grid,25);near(m.gridAdjustment,25);
 near(m.charge,26.1/.85);near(m.production,m.direct+m.charge+m.unused);
 near(r.firstYear.cycles,12*26.1/c.capacity);near(r.rows[1].netCombined,225*12*.2);
 const original=simulate({...c,gridReserve:0});
 near(original.firstYear.months[6].grid,0);
 near(original.rows[1].combined-r.rows[1].combined,60);
 const high=calculateYear({...c,gridReserve:.3}).months[6];
 near(high.direct,175);near(high.battery,0);near(high.grid,75);
});
test('Le plancher ne se cumule pas avec les achats nécessaires et reste actif après arrêt du stockage',()=>{
 const c={...freshState(),productionMode:'manual',production:Array(12).fill(663),consumption:Array(12).fill(250),panelFade:0,batteryLifetimeYears:1};
 const low=calculateYear({...c,production:Array(12).fill(50)});
 near(low.totals.gridAdjustment,0);
 near(low.totals.grid,calculateYear({...c,production:Array(12).fill(50),gridReserve:0}).totals.grid);
 for(const a of [calculateYear(c,2),calculateYear({...c,batteryEnabled:false})]){
   near(a.totals.gridAdjustment,0);near(a.totals.battery,0);near(a.months[0].grid,51.1);
 }
 near(calculateYear({...c,directRate:.8},2).months[0].grid,25);
 near(calculateYear({...c,gridReserve:1}).useful,0);
 for(const gridReserve of [-.01,1.01,NaN])assert.throws(()=>simulate({...c,gridReserve}));
});
