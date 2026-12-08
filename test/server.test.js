import {freshState} from '../src/data/defaults.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('HTTP : interface, modules, routes privées et validation API',async(t)=>{
  const child=spawn(process.execPath,[fileURLToPath(new URL('../server/index.js',import.meta.url))],{
    env:{...process.env,PORT:'0',HOST:'127.0.0.1'},stdio:['ignore','pipe','pipe']});
  t.after(()=>child.kill());
  const port=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Démarrage trop long')),5000);
    child.once('error',reject);
    child.once('exit',code=>{clearTimeout(timer);reject(new Error('Serveur arrêté : '+code));});
    child.stdout.on('data',chunk=>{
      const match=String(chunk).match(/127\.0\.0\.1:(\d+)/);
      if(match){clearTimeout(timer);resolve(Number(match[1]));}
    });
  });
  const base='http://127.0.0.1:'+port;
  const home=await fetch(base);
  assert.equal(home.status,200);assert.match(await home.text(),/Pingouin Solaire/);
  assert.match(home.headers.get('content-security-policy'),/default-src 'self'/);
  assert.match(home.headers.get('content-security-policy'),/img-src[^;]*https:\/\/tile\.openstreetmap\.org/);
  assert.equal(home.headers.get('referrer-policy'),'strict-origin-when-cross-origin');
  for(const path of ['/src/ui/location-map.js','/src/vendor/leaflet/leaflet.js','/src/vendor/leaflet/leaflet.css'])assert.equal((await fetch(base+path)).status,200);
  const module=await fetch(base+'/src/domain/simulation.js');
  assert.equal(module.status,200);assert.match(module.headers.get('content-type'),/javascript/);
  for(const path of ['/server/index.js','/.git/config','/package.json','/src/%2e%2e%2fserver/index.js'])
    assert.ok([403,404].includes((await fetch(base+path)).status));
  const invalid=await fetch(base+'/api/pvgis?lat=100');
  assert.equal(invalid.status,400);assert.match((await invalid.json()).error,/Paramètre invalide/);
  assert.equal((await fetch(base,{method:'POST'})).status,405);
  const report=await fetch(base+'/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(freshState())});
  assert.equal(report.status,200);assert.equal(report.headers.get('content-type'),'application/pdf');
  assert.equal(Buffer.from(await report.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
  const badReport=await fetch(base+'/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
  assert.equal(badReport.status,400);
});
