import test from 'node:test';
import assert from 'node:assert/strict';
import {renderProduction,recordProduction,productionBars} from '../src/ui/production-results.js';
test('Chaque calcul figure immédiatement dans l’historique, avec ses valeurs mensuelles',()=>{
 const hosts={'production-result':{},'production-history':{}};
 const root={getElementById:id=>hosts[id]};
 const location={lat:46,lon:4,tilt:30,azimuth:180,panelCount:4,panelWatts:500,loss:0};
 const data={monthly:Array(12).fill(123),parameters:location,key:'test'};
 const state={location,inverterLoss:0,productionSource:data,productionHistory:recordProduction([],data,{name:'Lyon'},location)};
 renderProduction(state,root);
 assert.equal(hosts['production-history'].hidden,false);
 assert.equal((hosts['production-history'].innerHTML.match(/<tr>/g)||[]).length,2);
 assert.equal((hosts['production-history'].innerHTML.match(/<td>/g)||[]).length,2);
 assert.match(hosts['production-history'].innerHTML,/history-annual/);
 const second=recordProduction(state.productionHistory,{...data,monthly:Array(12).fill(150)},null,{...location,tilt:45});
 renderProduction({...state,productionHistory:second},root);
 assert.equal((hosts['production-history'].innerHTML.match(/<tr>/g)||[]).length,3);
 assert.match(productionBars(Array(12).fill(123),123,true),/>123<\/text>/);
});
test('La production enregistrée reste visible une seule fois après migration',()=>{
 const target={};
 const root={getElementById(id){assert.equal(id,'production-history');return target;}};
 renderProduction({productionSource:{monthly:Array(12).fill(100)},inverterLoss:.05,
   location:{tilt:30,azimuth:180,panelCount:8,panelWatts:500}},root);
 assert.equal(target.innerHTML.match(/<svg/g).length,1);
 assert.match(target.innerHTML.replace(/\s/g,''),/1140kWh/);
 assert.doesNotMatch(target.innerHTML,/Historique des calculs|Tous les graphiques/);
});
