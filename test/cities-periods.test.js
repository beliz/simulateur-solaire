import test from 'node:test';
import assert from 'node:assert/strict';
import {searchCities} from '../src/services/cities.js';
import {historyPeriods} from '../src/ui/input-charts.js';
import {ELECTRICITY_HISTORY} from '../src/data/electricity-history.js';
test('Périodes de cinq ans : cumul, diminution et intervalle final explicite',()=>{
 const p=historyPeriods(ELECTRICITY_HISTORY.points.map(p=>({year:p.year,value:p.index})));
 assert.equal(p.length,6);assert.deepEqual(p.map(x=>x.years),[5,5,5,5,5,4]);
 assert.equal(p[0].change,(69.19/77.71-1)*100);assert.ok(p[0].change<0);
 assert.equal(p.at(-1).change,(146.94/118.89-1)*100);
});
test('Recherche commune : encodage, coordonnées lon/lat et exclusion des réponses invalides',async()=>{
 let requested;
 const result=await searchCities('Saint-Étienne',{fetcher:async url=>{requested=new URL(url);return {ok:true,json:async()=>[{nom:'Saint-Étienne',code:'42218',codesPostaux:['42000'],centre:{coordinates:[4.39,45.44]},departement:{nom:'Loire'}},{nom:'Sans centre'}]}}});
 assert.equal(requested.searchParams.get('nom'),'Saint-Étienne');assert.equal(requested.searchParams.get('limit'),'8');
 assert.equal(result.length,1);assert.equal(result[0].lat,45.44);assert.equal(result[0].lon,4.39);
 await searchCities('71300',{fetcher:async url=>{assert.equal(new URL(url).searchParams.get('codePostal'),'71300');return {ok:true,json:async()=>[]}}});
 await assert.rejects(searchCities('A'));
 await assert.rejects(searchCities('Paris',{fetcher:async()=>({ok:false,status:503})}),/503/);
});
