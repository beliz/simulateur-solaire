import test from 'node:test';
import assert from 'node:assert/strict';
import {evAnnual,withVehicle} from '../src/domain/consumption.js';
import {simulate,sum} from '../src/domain/simulation.js';
import {freshState} from '../src/data/defaults.js';
import {loadState,saveState} from '../src/services/storage.js';
test('Véhicule : ajout à domicile et absence de double comptage après sauvegarde',()=>{
  let saved=null;globalThis.localStorage={getItem:()=>saved,setItem:(_,v)=>saved=v};
  const c={...freshState(),evMode:'additional',evHomeShare:50};
  assert.equal(evAnnual(c),1200);c.consumption=withVehicle(c.baseConsumption,c);
  assert.equal(sum(c.consumption),7200);assert.equal(simulate(c).firstYear.totals.consumption,7200);
  saveState(c);const loaded=loadState();assert.deepEqual(loaded.consumption,c.consumption);
  saveState(loaded);assert.deepEqual(loadState().consumption,c.consumption);
  for(const evMode of ['none','included'])assert.deepEqual(withVehicle(c.baseConsumption,{...c,evMode}),c.baseConsumption);
  const old={...freshState(),maintenance:100,batteryMaintenance:20,replacementYear:5};delete old.baseConsumption;
  saveState(old);const migrated=loadState();assert.equal(migrated.maintenance,undefined);assert.equal(migrated.replacementYear,undefined);assert.equal(migrated.replacementMode,'none');
  assert.deepEqual(migrated.baseConsumption,old.consumption);delete globalThis.localStorage;
});
test('Véhicule : données invalides et total incohérent refusés',()=>{
  for(const evHomeShare of [-1,101,NaN])assert.throws(()=>evAnnual({...freshState(),evMode:'additional',evHomeShare}));
  assert.throws(()=>simulate({...freshState(),evMode:'additional'}));
});
