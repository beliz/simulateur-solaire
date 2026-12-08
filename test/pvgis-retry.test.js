import test from 'node:test';
import assert from 'node:assert/strict';
import {createPvgisRequester,retryDelay} from '../server/pvgis-request.js';
function setup(responses){let time=0;const calls=[];return {calls,request:createPvgisRequester({now:()=>time,random:()=>0,sleep:async ms=>{time+=ms},fetcher:async()=>{calls.push(time);const r=responses.shift();if(r instanceof Error)throw r;return new Response('{}',{status:r.status,headers:r.headers});}})};}
test('Surcharge 529 puis 429 : trois tentatives et Retry-After respecté',async()=>{
 const t=setup([{status:529},{status:429,headers:{'Retry-After':'2'}},{status:200}]);
 assert.ok((await t.request('https://example.test')).ok);assert.deepEqual(t.calls,[0,500,2500]);
});
test('Arrêt après 3 essais, erreur non transitoire et long Retry-After',async()=>{
 const t=setup([{status:503},{status:503},{status:503}]);await assert.rejects(t.request('x'),/503/);assert.equal(t.calls.length,3);
 const bad=setup([{status:400}]);await assert.rejects(bad.request('x'),/400/);assert.equal(bad.calls.length,1);
 const slow=setup([{status:429,headers:{'Retry-After':'60'}}]);await assert.rejects(slow.request('x'),/429/);assert.equal(slow.calls.length,1);
 await assert.rejects(slow.request('x'),/patienter/);assert.equal(slow.calls.length,1);
});
test('Erreurs réseau et espacement commun aux appels',async()=>{
 const t=setup([new Error('network'),{status:200},{status:200}]);await t.request('x');await t.request('y');assert.deepEqual(t.calls,[0,500,625]);
 assert.equal(retryDelay('Tue, 08 Dec 2026 12:00:02 GMT',Date.parse('Tue, 08 Dec 2026 12:00:00 GMT')),2000);
});
