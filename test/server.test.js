import {mkdtemp,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('HTTP : interface, modules, routes privées et validation API',async(t)=>{
  const dataDir=await mkdtemp(join(tmpdir(),'solaire-test-'));
  await writeFile(join(dataDir,'communes.json'),JSON.stringify({version:1,updatedAt:'2026-12-17T00:00:00Z',communes:[{code:'75056',name:'Paris',lat:48.86,lon:2.35,postals:['75001'],department:'75'}]}));
  const child=spawn(process.execPath,[fileURLToPath(new URL('../server/index.js',import.meta.url))],{
    env:{...process.env,PORT:'0',HOST:'127.0.0.1',DATA_DIR:dataDir,ADMIN_PASSWORD:'test-only-admin-password'},stdio:['ignore','pipe','pipe']});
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
  assert.equal(home.status,200);assert.match(await home.text(),/Comme un pingouin au soleil/);
  assert.match(home.headers.get('content-security-policy'),/default-src 'self'/);
  assert.match(home.headers.get('content-security-policy'),/img-src[^;]*https:\/\/tile\.openstreetmap\.org/);
  assert.equal(home.headers.get('referrer-policy'),'strict-origin-when-cross-origin');
  for(const path of ['/src/pingouin.svg','/src/ui/location-map.js','/src/vendor/leaflet/leaflet.js','/src/vendor/leaflet/leaflet.css'])assert.equal((await fetch(base+path)).status,200);
  const module=await fetch(base+'/src/domain/simulation.js');
  assert.equal(module.status,200);assert.match(module.headers.get('content-type'),/javascript/);
  for(const path of ['/server/index.js','/server/admin.js','/.data/usage.json','/.git/config','/package.json','/src/%2e%2e%2fserver/index.js'])
    assert.ok([403,404].includes((await fetch(base+path)).status));
  const search=await fetch(base+'/api/communes?q=75001');
  assert.equal(search.status,200);assert.equal((await search.json())[0].code,'75056');
  const zero=await fetch(base+'/api/pvgis?cityCode=75056&tilt=30&azimuth=180&panelCount=0&panelWatts=0');
  assert.equal(zero.status,200);assert.deepEqual((await zero.json()).monthly,Array(12).fill(0));
  const invalid=await fetch(base+'/api/pvgis?lat=100');
  assert.equal(invalid.status,400);assert.match((await invalid.json()).error,/Paramètre invalide/);
  assert.equal((await fetch(base,{method:'POST'})).status,405);
  const stale=await fetch(base+'/api/report',{method:'POST'});
  assert.equal(stale.status,410);
  assert.match((await stale.json()).error,/Rechargez.*Imprimer ou enregistrer en PDF/);
  assert.equal((await fetch(base+'/gestion-solaire/stats')).status,401);
  assert.equal((await fetch(base+'/gestion-solaire/login',{method:'POST',headers:{Origin:'https://example.invalid'},body:'password=test-only-admin-password'})).status,403);
  assert.equal((await fetch(base+'/gestion-solaire/login',{method:'POST',body:'password=wrong'})).status,401);
  const login=await fetch(base+'/gestion-solaire/login',{method:'POST',body:'password=test-only-admin-password',redirect:'manual'});
  assert.equal(login.status,303);const cookie=login.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);
  const headers={Cookie:cookie.split(';')[0]};
  for(const event of ['visit','visit','simulation'])assert.equal((await fetch(base+'/api/usage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,visitor:'12345678-1234-1234-1234-123456789abc'})})).status,200);
  const scenario={cityCode:'75056',panelCount:8,panelWatts:400,batteryEnabled:true,batteryCapacity:5,inverterType:'battery',catalogId:'custom',productionMode:'pvgis',tilt:30,azimuth:180,lat:48.12345,visitor:'not stored'};
  assert.equal((await fetch(base+'/api/usage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:'simulation',scenario})})).status,200);
  assert.equal((await fetch(base+'/api/usage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event:'simulation',scenario:{...scenario,panelCount:-1}})})).status,400);
  const stats=await (await fetch(base+'/gestion-solaire/stats',{headers})).json();
  assert.equal(stats.usage.visits,2);assert.equal(stats.usage.simulations,2);assert.equal(stats.scenarios.count,1);assert.equal(stats.scenarios.recent[0].city,'Paris');assert.equal(stats.scenarios.recent[0].panelCount,8);assert.ok(!('lat' in stats.scenarios.recent[0]));assert.ok(!('visitor' in stats.scenarios.recent[0]));assert.equal(stats.communes.count,1);assert.ok(stats.logs.some(entry=>entry.event==='communes.ready'));assert.equal(stats.usage.days[0].visitors,1);
  // Check persistence as well as the admin response. Only approved fields are kept.
  let onDisk;
  for(let i=0;i<30;i++){
    try{onDisk=JSON.parse((await readFile(join(dataDir,'scenarios',stats.scenarios.recent[0].day+'.jsonl'),'utf8')).trim());break;}catch{await new Promise(r=>setTimeout(r,20));}
  }
  assert.equal(onDisk.cityCode,'75056');assert.ok(!('lat' in onDisk));assert.ok(!('visitor' in onDisk));
  assert.equal((await fetch(base+'/gestion-solaire/logout',{method:'POST',headers,redirect:'manual'})).status,303);
  assert.equal((await fetch(base+'/gestion-solaire/stats',{headers})).status,401);
});
