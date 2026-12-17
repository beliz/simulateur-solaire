import test from 'node:test';
import assert from 'node:assert/strict';
import {trackUsage} from '../src/services/usage.js';
test('Une simulation réussie transmet les réglages techniques sans identifiant visiteur ni coordonnées exactes',()=>{
 const old=globalThis.fetch;
 let payload;
 globalThis.fetch=async (url,options)=>{assert.equal(url,'/api/usage');payload=JSON.parse(options.body);return {ok:true};};
 try{
  trackUsage('simulation',{city:{code:'75056',lat:48.86,lon:2.35},location:{panelCount:4,panelWatts:400,lat:48.12345,lon:2.98765,tilt:30,azimuth:180},batteryEnabled:true,capacity:5,inverterType:'battery',catalogId:'custom',productionMode:'pvgis'});
  assert.equal(payload.event,'simulation');assert.equal(payload.scenario.cityCode,'75056');assert.equal(payload.scenario.panelCount,4);assert.equal(payload.scenario.batteryCapacity,5);
  assert.ok(!('visitor' in payload));assert.ok(!('lat' in payload.scenario));assert.ok(!('lon' in payload.scenario));
 }finally{globalThis.fetch=old;}
});
