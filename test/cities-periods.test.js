import test from 'node:test';
import assert from 'node:assert/strict';
import {searchCities} from '../src/services/cities.js';
import {formatCommunes,createCommuneIndex} from '../server/commune-data.js';
import {historyPeriods} from '../src/ui/input-charts.js';
import {ELECTRICITY_HISTORY} from '../src/data/electricity-history.js';
test('Périodes de cinq ans : cumul, diminution et intervalle final explicite',()=>{
 const p=historyPeriods(ELECTRICITY_HISTORY.points.map(p=>({year:p.year,value:p.index})));
 assert.equal(p.length,6);assert.deepEqual(p.map(x=>x.years),[5,5,5,5,5,4]);
 assert.equal(p[0].change,(69.19/77.71-1)*100);assert.ok(p[0].change<0);
 assert.equal(p.at(-1).change,(146.94/118.89-1)*100);
});
test('Index local : accents, code postal partiel et coordonnées invalides',async()=>{
 const records=formatCommunes([{nom:'Saint-Étienne',code:'42218',codesPostaux:['42000'],centre:{coordinates:[4.39,45.44]}},{nom:'Sans centre'}]);
 const index=createCommuneIndex(records);
 assert.equal(index.size,1);assert.equal(index.find('42218').lat,45.44);
 assert.equal(index.search('saint etienne')[0].name,'Saint-Étienne');
 assert.equal(index.search('420')[0].lon,4.39);assert.deepEqual(index.search('71300'),[]);
 const fetcher=async url=>{assert.ok(url.startsWith('/api/communes?'));return {ok:true,json:async()=>index.search(new URL(url,'http://localhost').searchParams.get('q'))};};
 assert.equal((await searchCities('420',{fetcher}))[0].name,'Saint-Étienne');
 await assert.rejects(searchCities('A'));const controller=new AbortController();controller.abort();await assert.rejects(searchCities('saint',{signal:controller.signal,fetcher}),{name:'AbortError'});
});
