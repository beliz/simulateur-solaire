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
test('La batterie fournit la dernière année entière et les cycles ne déclenchent aucun achat',()=>{
 const c={...freshState(),productionMode:'manual',production:Array(12).fill(100),consumption:Array(12).fill(1000),
   batteryLifetimeYears:10,batteryLifetimeCycles:5,capacity:1,batteryFade:.025,batteryRate:.2,studyYears:30,replacementCost:123};
 const stopped=simulate(c);
 assert.ok(stopped.years[9].months.every(m=>m.battery>0));
 assert.ok(stopped.firstBattery.cycles>5);
 assert.equal(stopped.years[10].totals.battery,0);
 assert.ok(stopped.years[10].totals.direct>0);
 const r=simulate({...c,replacementMode:'duration'});
 assert.deepEqual(r.rows,stopped.rows);
 for(const year of r.years.slice(10)){
   assert.equal(year.effectiveCapacity,0);
   near(year.cumulativeCycles,r.years[9].cumulativeCycles);
   near(year.totals.grid,year.totals.consumption-year.totals.direct);
   near(year.totals.unused,year.totals.production-year.totals.direct);
 }
 assert.deepEqual(calculateYear(c,11),r.years[10]);
 assert.ok(r.rows.slice(11).every(row=>row.batterySaving===0&&row.netCombined===row.solarSaving));
});
test('Conservation de tous les flux sur 30 ans après arrêt de la batterie',()=>{
  const r=simulate({...freshState(),studyYears:30,panelLifetimeYears:25,batteryLifetimeCycles:400,replacementMode:'duration'});
  for(const y of r.years)for(const m of y.months){
    near(m.production,m.direct+m.battery+m.losses+m.unused);
    near(m.consumption,m.direct+m.battery+m.grid);
    for(const v of Object.values(m))assert.ok(v>=-1e-8);
  }
});
test('Seuil non atteint : aucun achat et refus des durées invalides',()=>{
  const r=simulate({...freshState(),studyYears:10,replacementMode:'duration',batteryLifetimeCycles:100000});
  assert.ok(r.rows.every(v=>!('replacement' in v)));
  for(const patch of [{studyYears:15.5},{batteryLifetimeYears:0},{batteryLifetimeYears:15.5},{batteryLifetimeYears:61},{panelLifetimeYears:0},{panelLifetimeYears:2.5},{batteryLifetimeCycles:0}])
    assert.throws(()=>simulate({...freshState(),...patch}));
});
test('Catalogue indépendant : cycles et liens affiliés sécurisés',()=>{
  for(const p of CATALOG.filter(p=>p.source)){
    if(p.kind!=='panels')assert.equal(applyPreset(freshState(),p.id).batteryLifetimeCycles,p.cycles);
    if(p.archived)assert.equal(productLink(p),null);
    else if(p.brand==='EcoFlow'){
      const link=productLink(p);
      assert.equal(link.affiliated,true);
      assert.equal(link.url,p.productUrl+'&aff=4');
    }
  }
  assert.equal(productLink({affiliateUrl:'https://example.org/partner',productUrl:'https://example.org/product'}).affiliated,true);
  assert.equal(productLink({affiliateUrl:'javascript:alert(1)',productUrl:'https://example.org/product'}).affiliated,false);
});

test('Durée automatique en années complètes et durée manuelle indépendante',()=>{
 const c=freshState();
 assert.equal(simulate(c).studyYears,15);
 assert.equal(simulate({...c,batteryEnabled:false}).studyYears,30);
 for(const n of [1,10,13,15,20,30,40]){
  const r=simulate({...c,batteryLifetimeYears:n});
  assert.equal(r.rows.at(-1).year,n);
  assert.equal(r.years.length,n);
  assert.equal(r.firstBattery.elapsedYears,n);
  const chart=financeChart(r.rows);
  assert.ok(!chart.includes('NaN'));
  assert.ok(chart.includes('>'+n+'</text>'));
 }
 assert.equal(simulate({...c,batteryLifetimeYears:12,studyYears:20}).studyYears,20);
});

test('Affiliation EcoFlow unique, limitée au domaine et compatible avec les variantes',()=>{
  const link=productUrl=>productLink({productUrl}).url;
  assert.equal(link('https://ecoflow.com/p'),'https://ecoflow.com/p?aff=4');
  const expected='https://fr.ecoflow.com/p?variant=123&aff=4#prix';
  assert.equal(link('https://fr.ecoflow.com/p?variant=123&aff=1&aff=2#prix'),expected);
  assert.equal(link(expected),expected);
  for(const url of ['https://autreecoflow.com/p','https://ecoflow.com.example.org/p']){
    assert.deepEqual(productLink({source:url}),{url,affiliated:false});
  }
});
