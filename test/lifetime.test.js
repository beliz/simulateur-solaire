import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate,calculateYear} from '../src/domain/simulation.js';
import {freshState} from '../src/data/defaults.js';
import {productLink,applyPreset,CATALOG} from '../src/data/catalog.js';
import {financeChart} from '../src/ui/charts.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
test('10/20/30 ans : longueur, cohérence des préfixes et graphique borné',()=>{
  const runs=[10,20,30].map(studyYears=>simulate({...freshState(),studyYears}));
  runs.forEach((r,i)=>{
    assert.equal(r.rows.length,[11,21,31][i]);assert.equal(r.years.length,r.studyYears);
    assert.deepEqual(r.rows.slice(0,11),runs[0].rows);
    const svg=financeChart(r.rows,true);assert.ok(!svg.includes('NaN'));assert.ok(svg.includes('>'+r.studyYears+'</text>'));
    for(const match of svg.matchAll(/cx="([^"]+)"/g))assert.ok(Number(match[1])<=744);
  });
});
test('Les panneaux cessent de produire après la durée choisie',()=>{
  const r=simulate({...freshState(),studyYears:30,panelLifetimeYears:12});
  assert.ok(r.years[11].totals.production>0);near(r.years[12].totals.production,0);
  near(r.years[12].totals.grid,r.years[12].totals.consumption);
});
test('Seuil atteint : arrêt sans renouvellement, renouvellements répétés sinon',()=>{
  const c={...freshState(),productionMode:'manual',production:Array(12).fill(100),consumption:Array(12).fill(1000),
    batteryLifetimeCycles:5,capacity:1,batteryFade:0,degradation:0,batteryRate:0.2,studyYears:30,replacementCost:123};
  const stopped=simulate(c);
  near(stopped.years[0].totals.battery,5);near(stopped.years[1].totals.battery,0);
  const r=simulate({...c,replacementMode:'cycles'});
  near(r.years[0].totals.battery,60);near(r.years[1].totals.battery,60);
  near(r.years[0].cycles,60);near(r.rows[1].replacement,11*123);near(r.rows[2].replacement,12*123);
  assert.deepEqual(calculateYear({...c,replacementMode:'cycles'},3),r.years[2]);
});
test('Aucun achat après la fin des panneaux, sans batterie ou sans besoin de recharge',()=>{
  const c={...freshState(),productionMode:'manual',production:Array(12).fill(100),consumption:Array(12).fill(1000),batteryLifetimeCycles:1,capacity:1,replacementMode:'cycles',panelLifetimeYears:1};
  const r=simulate(c);assert.ok(r.rows[1].replacement>0);assert.ok(r.rows.slice(2).every(y=>y.replacement===0));
  for(const patch of [{batteryEnabled:false},{batteryRate:0},{consumption:Array(12).fill(0)}])assert.ok(simulate({...c,...patch}).rows.every(y=>y.replacement===0));
});
test('Conservation de tous les flux sur 30 ans avec fin de vie et remplacement',()=>{
  const r=simulate({...freshState(),studyYears:30,panelLifetimeYears:25,batteryLifetimeCycles:400,replacementMode:'cycles'});
  for(const y of r.years)for(const m of y.months){
    near(m.production,m.direct+m.battery+m.losses+m.unused);
    near(m.consumption,m.direct+m.battery+m.grid);
    for(const v of Object.values(m))assert.ok(v>=-1e-8);
  }
});
test('Seuil non atteint : aucun achat et refus des durées invalides',()=>{
  const r=simulate({...freshState(),studyYears:10,replacementMode:'cycles',batteryLifetimeCycles:100000});
  assert.ok(r.rows.every(v=>v.replacement===0));
  for(const patch of [{studyYears:15},{panelLifetimeYears:0},{panelLifetimeYears:2.5},{batteryLifetimeCycles:0},{replacementMode:'year'}])
    assert.throws(()=>simulate({...freshState(),...patch}));
});
test('Catalogue indépendant : cycles et liens affiliés sécurisés',()=>{
  for(const p of CATALOG.filter(p=>p.source)){
    assert.equal(applyPreset(freshState(),p.id).batteryLifetimeCycles,p.cycles);
    assert.equal(productLink(p).affiliated,false);
  }
  assert.equal(productLink({affiliateUrl:'https://example.org/partner',productUrl:'https://example.org/product'}).affiliated,true);
  assert.equal(productLink({affiliateUrl:'javascript:alert(1)',productUrl:'https://example.org/product'}).affiliated,false);
});

test('Durée théorique au-delà de 30 ans, indépendante de la fin des panneaux',()=>{
 const c={...freshState(),productionMode:'manual',production:Array(12).fill(100),consumption:Array(12).fill(1000),capacity:10,batteryRate:0.2,efficiency:1,panelFade:0,batteryFade:0,batteryLifetimeCycles:1080,panelLifetimeYears:10};
 const r=simulate(c);
 assert.equal(r.batteryLifetimeMonths,540); // 24 cycles/an, soit 45 ans.
 assert.equal(simulate({...c,panelLifetimeYears:60,studyYears:30}).batteryLifetimeMonths,540);
 assert.equal(simulate({...c,batteryLifetimeCycles:1081}).batteryLifetimeMonths,541);
 assert.equal(simulate({...c,production:Array(12).fill(0)}).batteryLifetimeMonths,null);
 assert.equal(simulate({...c,batteryLifetimeCycles:1}).batteryLifetimeMonths,1);
});
