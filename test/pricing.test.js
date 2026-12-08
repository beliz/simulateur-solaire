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
 assert.equal(investment({...c,inverterType:'panels'}).total,3150);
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
test('Kit and mode edits synchronize in all three directions without losing values',()=>{
 const inputs=Array.from({length:3},()=>({value:'',disabled:false,get valueAsNumber(){return this.value===''?NaN:Number(this.value);}}));
 const modes=Array.from({length:3},()=>({value:''}));
 const handlers={};
 const groups=Array.from({length:6},(_,i)=>({dataset:{budgetFields:i%2?'kit':'detailed'},hidden:false}));
 const root={querySelectorAll:s=>s==='[data-kit-cost]'?inputs:s==='[data-pricing-mode]'?modes:groups,addEventListener:(name,fn)=>handlers[name]=fn};
 let saved;
 const pricing=setupPricing(root,values=>saved=values);
 pricing.sync(3000,'kit');
 assert.ok(groups.every(g=>g.hidden===(g.dataset.budgetFields!=='kit')));
 for(let i=0;i<3;i++){
   inputs[i].value=String(3100+i);
   handlers.input({target:inputs[i]});
   assert.ok(inputs.every(input=>input.value===String(3100+i)));
   assert.equal(saved.kitCost,3100+i);
 }
 modes[2].value='detailed';handlers.change({target:modes[2]});
 assert.ok(inputs.every(input=>input.disabled));
 assert.ok(groups.every(g=>g.hidden===(g.dataset.budgetFields!=='detailed')));
 assert.ok(modes.every(input=>input.value==='detailed'));
 modes[0].value='kit';handlers.change({target:modes[0]});
 assert.ok(inputs.every(input=>!input.disabled&&input.value==='3102'));
 inputs[1].value='';handlers.input({target:inputs[1]});
 assert.ok(Number.isNaN(saved.kitCost));
 assert.ok(inputs.every(input=>input.value===''));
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
test('La durée estimée suit le premier seuil et reste indépendante de la durée d’étude',()=>{
 const c={...freshState(),batteryLifetimeCycles:300};
 const a=simulate({...c,studyYears:10}),b=simulate({...c,studyYears:30});
 assert.equal(a.batteryLifetimeMonths,b.batteryLifetimeMonths);
 assert.ok(a.batteryLifetimeMonths>0);
 assert.equal(simulate({...c,batteryEnabled:false}).batteryLifetimeMonths,null);
 assert.equal(simulate({...c,batteryRate:0}).batteryLifetimeMonths,null);
});
