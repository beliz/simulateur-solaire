import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState} from '../src/data/defaults.js';
import {calculateYear,simulate} from '../src/domain/simulation.js';
import {batteryHealth,monthsToCapacity} from '../src/domain/battery-health.js';
import {batteryHealthCard} from '../src/ui/battery-health.js';
import {groupKits,kitLabel} from '../src/ui/kits.js';
import {loadState} from '../src/services/storage.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
test('Répartition avant stockage : les pertes sont déduites une fois dans le bilan',()=>{
 const c={...freshState(),productionMode:'manual',production:Array(12).fill(1000),consumption:Array(12).fill(2000),directRate:.3,batteryRate:.4,efficiency:.85,capacity:10,batteryLifetimeCycles:100000};
 const m=calculateYear(c).months[0];
 near(m.direct,300);near(m.charge,400);near(m.battery,340);near(m.losses,60);near(m.unused,300);
 const full=calculateYear({...c,batteryRate:.7}).months[0];
 near(full.charge,700);near(full.battery,595);near(full.losses,105);near(full.unused,0);
});
test('Capacité après années révolues, préservation et seuil de 70 %',()=>{
 const c={...freshState(),capacity:10,batteryFade:.02,preservation:true,socMin:20,socMax:80};
 near(batteryHealth(c,0).capacity,10);near(batteryHealth(c,10).capacity,10*.98**10);
 near(batteryHealth(c,10).usable,6*.98**10);
 assert.equal(monthsToCapacity({...c,batteryFade:0}),null);
 const months=monthsToCapacity(c);assert.ok(.98**(months/12)<=.7);assert.ok(.98**((months-1)/12)>.7);
 assert.equal(batteryHealthCard({...c,batteryEnabled:false},{}),'');
 const card=batteryHealthCard(c,simulate(c));assert.match(card,/Cycles équivalents/);assert.match(card,/Accessible avec préservation/);
});
test('Groupes de kits indépendants de la marque, configuration libre exclue',()=>{
 const entries=[{id:'custom',label:'Libre'},{id:'a',brand:'EcoFlow',model:'A',capacity:5},{id:'b',brand:'Autre',model:'B',capacity:3},{id:'c',brand:'EcoFlow',model:'C',capacity:2}];
 const groups=groupKits(entries);
 assert.deepEqual(groups.map(g=>[g.brand,g.products.map(p=>p.id)]),[['EcoFlow',['a','c']],['Autre',['b']]]);
 assert.match(kitLabel(entries[2]),/^Autre B/);assert.ok(!kitLabel(entries[2]).includes('EcoFlow'));
});
test('Migration du taux utile vers la charge : ancien bilan préservé et migration unique',()=>{
 const previous=globalThis.localStorage;
 const saved={...freshState(),selfUseRateVersion:undefined,batteryRate:.34,efficiency:.85,directRate:.3};
 let content=JSON.stringify(saved);
 globalThis.localStorage={getItem:()=>content};
 try{
  const migrated=loadState();near(migrated.batteryRate,.4);assert.equal(migrated.selfUseRateVersion,2);
  content=JSON.stringify(migrated);near(loadState().batteryRate,.4);
  content=JSON.stringify({...saved,batteryRate:1});near(loadState().batteryRate,.7);
 }finally{if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;}
});
