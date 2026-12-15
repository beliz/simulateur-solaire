import test from 'node:test';
import assert from 'node:assert/strict';
import {parseNumber,displayNumber} from '../src/ui/numeric-inputs.js';
import {locationKey,pvgisLocation} from '../src/services/pvgis.js';
import {recordProduction,productionBars} from '../src/ui/production-results.js';
import {calculateYear} from '../src/domain/simulation.js';
import {applyPreset,CATALOG} from '../src/data/catalog.js';
import {freshState} from '../src/data/defaults.js';
import {getPvgis,parsePvgisParams} from '../server/pvgis.js';
test('Les nombres français conservent leur précision et refusent les saisies ambiguës',()=>{
 for(const [text,n] of [['10 000',10000],['10\u202f000,25',10000.25],['0,5',.5],['-4.3',-4.3]])assert.equal(parseNumber(text),n);
 for(const text of ['', '12abc', '1,2,3','Infinity'])assert.ok(Number.isNaN(parseNumber(text)));
 assert.equal(displayNumber(10000),'10 000');assert.equal(parseNumber(displayNumber(12345.6789)),12345.6789);
});
test('La clé PVGIS ignore le repère précis pour une commune sélectionnée',()=>{
 const state={...freshState(),city:{code:'71294',name:'Marizy'}},a=pvgisLocation(state);
 assert.equal(locationKey(a),locationKey({...a,lat:a.lat+.01,lon:a.lon+.01}));
 assert.notEqual(locationKey(a),locationKey({...a,cityCode:'75056'}));
 assert.notEqual(locationKey(a),locationKey({...a,tilt:60}));
});
test('Un kit sans panneau remet la puissance à zéro',()=>{
 for(const p of CATALOG.filter(p=>p.id!=='custom'&&!p.location?.panelCount)){const c=applyPreset(freshState(),p.id);assert.equal(c.location.panelCount,0);assert.equal(c.location.panelWatts,0);}
});
test('Historique limité et conservation des réglages de chaque calcul',()=>{
 const location={...freshState().location},data={monthly:Array(12).fill(100),key:'k'},city={code:'75056',name:'Paris'};
 let history=[];for(let i=0;i<15;i++)history=recordProduction(history,data,city,{...location,tilt:i});
 assert.equal(history.length,12);assert.equal(history[0].tilt,14);assert.equal(history[11].tilt,3);
 data.monthly[0]=0;assert.equal(history[0].monthly[0],100);
 assert.match(productionBars(history[0].monthly),/Production mensuelle/);
});
test('Cache par commune : coordonnées canoniques, puissance mise à échelle, angles séparés',async()=>{
 let calls=0;const commune=async code=>({code,name:'Commune test',lat:48,lon:2});
 const request=async url=>{calls++;const u=new URL(url);assert.equal(u.searchParams.get('lat'),'48');assert.equal(u.searchParams.get('lon'),'2');assert.equal(u.searchParams.get('peakpower'),'1');assert.equal(u.searchParams.get('loss'),'0');return {json:async()=>({outputs:{monthly:{fixed:Array.from({length:12},(_,i)=>({month:i+1,E_m:100}))}}})};};
 const values={...freshState().location,cityCode:'TEST-'+Date.now(),panelCount:4,panelWatts:500};
 const a=await getPvgis(values,{request,commune}),b=await getPvgis({...values,lat:47,lon:3,panelCount:8},{request,commune});
 assert.equal(calls,1);assert.equal(a.monthly[0],200);assert.equal(b.monthly[0],400);
 await getPvgis({...values,tilt:60},{request,commune});assert.equal(calls,2);
 assert.throws(()=>parsePvgisParams(new URLSearchParams({...values,panelWatts:0})),/panelWatts/);
 assert.equal(parsePvgisParams(new URLSearchParams({...values,panelCount:0,panelWatts:0})).panelCount,0);
});

test('Pertes séparées : conversion une fois et vieillissement composé après la première année',()=>{
 const c={...freshState(),productionMode:'pvgis',production:Array(12).fill(1000),panelFade:.005,inverterLoss:.035,batteryEnabled:false};
 assert.equal(calculateYear(c,1).months[0].production,965);
 assert.ok(Math.abs(calculateYear(c,30).months[0].production-965*Math.pow(.995,29))<1e-8);
 assert.equal(calculateYear({...c,productionMode:'manual'},1).months[0].production,1000);
 assert.equal(locationKey({...pvgisLocation(c),loss:0}),locationKey({...pvgisLocation(c),loss:14}));
});

test('Les anciens résultats PVGIS sont invalidés lors du changement de modèle de pertes',async()=>{
 const {loadState}=await import('../src/services/storage.js');const previous=globalThis.localStorage,saved={...freshState(),productionSource:{key:'old',monthly:Array(12).fill(100)},productionHistory:[{key:'old'}]};
 delete saved.lossModelVersion;saved.location.loss=14;globalThis.localStorage={getItem:()=>JSON.stringify(saved)};
 try{const c=loadState();assert.equal(c.location.loss,0);assert.equal(c.productionSource,null);assert.deepEqual(c.productionHistory,[]);assert.equal(c.panelFade,.005);assert.equal(c.inverterLoss,.035);}finally{globalThis.localStorage=previous;}
});

test('PVGIS conserve les douze productions E_m distinctes, même reçues dans le désordre',async()=>{
 const fixed=Array.from({length:12},(_,i)=>({month:i+1,E_m:20+i*10})).reverse();
 const commune=async code=>({code,lat:47,lon:3});
 const request=async()=>({json:async()=>({outputs:{monthly:{fixed}}})});
 const values={...freshState().location,cityCode:'MONTH-'+Date.now(),panelCount:8,panelWatts:500};
 const {monthly}=await getPvgis(values,{request,commune});
 assert.deepEqual(monthly,Array.from({length:12},(_,i)=>80+40*i));
 const year=calculateYear({...freshState(),productionMode:'pvgis',production:monthly,inverterLoss:.035});
 assert.deepEqual(year.months.map(m=>m.production),monthly.map(n=>n*.965));
});
