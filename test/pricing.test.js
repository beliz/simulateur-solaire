import test from 'node:test';
import assert from 'node:assert/strict';
import {investment} from '../src/domain/costs.js';
import {simulate} from '../src/domain/simulation.js';
import {freshState} from '../src/data/defaults.js';
import {setupPricing} from '../src/ui/pricing.js';

test('Detailed prices count standalone inverter and accessories once',()=>{
 const c={...freshState(),solarCost:1200,inverterType:'standalone',inverterCost:400,batteryCost:1800,accessoriesCost:150};
 assert.equal(investment(c).total,3550);
 assert.equal(simulate(c).rows[0].combined,-3550);
 assert.equal(investment({...c,inverterType:'panels'}).total,3550);
 assert.equal(investment({...c,batteryEnabled:false}).total,1750);
});
test('Global kit replaces every detailed component price, including zero-cost kits',()=>{
 const c={...freshState(),pricingMode:'kit',kitCost:3000,solarCost:9999,batteryCost:8888,inverterCost:7777,inverterType:'standalone',accessoriesCost:120};
 const r=simulate(c);
 assert.equal(r.rows[0].combined,-3120);
 assert.equal(r.costs.canCompare,false);
 assert.equal(r.payback.solar,null);
 assert.equal(r.payback.incremental,null);
 assert.equal(investment({...c,kitCost:0}).total,120);
 assert.equal(investment({...c,batteryEnabled:false}).total,3120);
 assert.equal(simulate({...c,solarCost:1,batteryCost:2,inverterCost:3}).rows.at(-1).combined,r.rows.at(-1).combined);
});
test('Invalid budgets and inverter configurations are rejected',()=>{
 for(const patch of [{pricingMode:'wrong'},{pricingMode:'kit',kitCost:NaN},{accessoriesCost:-1},{inverterType:'standalone',inverterCost:-1},{inverterType:'battery',batteryEnabled:false}]){
   assert.throws(()=>simulate({...freshState(),...patch}));
 }
});
test('Kit price stays shared while equipment inclusion remains independent',()=>{
 const inputs=['panels','inverter','battery'].map(component=>({dataset:{component},value:'',disabled:false,get valueAsNumber(){return this.value===''?NaN:Number(this.value);}}));
 const checks=['panels','inverter','battery','accessories'].map(kitIncluded=>({dataset:{kitIncluded},checked:false}));
 const groups=['panels','inverter','battery','accessories'].flatMap(component=>['kit','detailed'].map(budgetFields=>({dataset:{component,budgetFields},hidden:false})));
 const handlers={},root={querySelectorAll:s=>s==='[data-kit-cost]'?inputs:s==='[data-kit-included]'?checks:groups,addEventListener:(name,fn)=>handlers[name]=fn};
 let saved;const pricing=setupPricing(root,values=>saved=values);
 pricing.sync(3000,'kit');
 for(let i=0;i<3;i++){inputs[i].value=String(3100+i);handlers.input({target:inputs[i]});assert.ok(inputs.every(x=>x.value===String(3100+i)));assert.equal(saved.kitCost,3100+i);}
 checks[2].checked=false;handlers.change({target:checks[2]});
 assert.equal(saved.kitIncludes.battery,false);assert.equal(saved.kitIncludes.panels,true);
 assert.equal(inputs[2].disabled,true);assert.equal(inputs[0].disabled,false);
 assert.equal(groups.find(g=>g.dataset.component==='battery'&&g.dataset.budgetFields==='detailed').hidden,false);
 checks[0].checked=false;checks[1].checked=false;handlers.change({target:checks[0]});
 assert.equal(saved.pricingMode,'detailed');assert.ok(inputs.every(x=>x.disabled));
 checks[3].checked=true;handlers.change({target:checks[3]});
 assert.equal(saved.kitIncludes.panels,true);assert.equal(saved.kitIncludes.accessories,true);
});
test('Mixed kit budgets add only equipment bought separately',()=>{
 const c={...freshState(),pricingMode:'kit',kitCost:3000,solarCost:1200,inverterType:'standalone',inverterCost:400,batteryCost:1800,accessoriesCost:150,kitIncludes:{panels:true,inverter:true,battery:false,accessories:false}};
 assert.equal(investment(c).total,4950);
 assert.equal(investment({...c,kitIncludes:{...c.kitIncludes,accessories:true}}).total,4800);
 assert.equal(investment({...c,batteryEnabled:false}).total,3150);
 assert.equal(investment({...c,kitIncludes:{...c.kitIncludes,inverter:false}}).total,5350);
});

test('Le prix partagé et les coûts détaillés survivent à la sauvegarde',async()=>{
 const {saveState,loadState}=await import('../src/services/storage.js');
 const previous=globalThis.localStorage;
 let saved;
 globalThis.localStorage={setItem:(key,value)=>saved=value,getItem:()=>saved};
 try{
  const c={...freshState(),pricingMode:'kit',kitCost:3100,inverterType:'standalone',inverterCost:450,accessoriesCost:100};
  assert.ok(saveState(c));
  const restored=loadState();
  assert.equal(restored.kitCost,3100);
  assert.equal(restored.inverterCost,450);
  assert.equal(investment(restored).total,3200);
  assert.equal(investment({...restored,pricingMode:'detailed'}).total,5550);
 }finally{globalThis.localStorage=previous;}
});
test('Le bilan de la batterie initiale couvre la durée retenue même en étude courte',()=>{
 const c={...freshState(),batteryLifetimeYears:15,batteryLifetimeCycles:300};
 const a=simulate({...c,studyYears:10}),b=simulate({...c,studyYears:30});
 assert.deepEqual(a.firstBattery,b.firstBattery);
 assert.equal(a.firstBattery.cycles,b.rows[15].cumulativeCycles);
 assert.equal(simulate({...c,batteryEnabled:false}).firstBattery,null);
 assert.equal(simulate({...c,batteryRate:0}).firstBattery.cycles,0);
});

test('Les inclusions du kit persistent avec le scénario',async()=>{
 const {saveState,loadState}=await import('../src/services/storage.js');
 const previous=globalThis.localStorage;let saved;
 globalThis.localStorage={setItem:(key,value)=>saved=value,getItem:()=>saved};
 try{const c={...freshState(),pricingMode:'kit',kitCost:3000,kitIncludes:{panels:true,inverter:true,battery:false,accessories:true},batteryCost:1800};saveState(c);const restored=loadState();assert.deepEqual(restored.kitIncludes,c.kitIncludes);assert.equal(investment(restored).total,4800);}
 finally{globalThis.localStorage=previous;}
});
