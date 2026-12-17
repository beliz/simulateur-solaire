import test from 'node:test';
import assert from 'node:assert/strict';
import {clientAddress} from '../server/client-address.js';
test('Un proxy ne peut fournir une IP que derrière un pair local et avec option explicite',()=>{
 const req={socket:{remoteAddress:'127.0.0.1'},headers:{'x-real-ip':'203.0.113.1'}};
 assert.equal(clientAddress(req,false),'127.0.0.1');assert.equal(clientAddress(req,true),'203.0.113.1');
 assert.equal(clientAddress({...req,socket:{remoteAddress:'198.51.100.2'}},true),'198.51.100.2');
 assert.equal(clientAddress({...req,headers:{'x-real-ip':'fake'}},true),'127.0.0.1');
});
