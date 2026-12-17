import {adminRoute} from './admin.js';
import {searchLocalCommunes} from './communes.js';
import {recordScenario,flushScenarios} from './scenarios.js';
import {log,errorDetails} from './logger.js';
import {clientAddress} from './client-address.js';
import {recordUsage,flushUsage} from './observability.js';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {getPvgis,parsePvgisParams,flushPvgisCache} from './pvgis.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
const windows=new Map();
function send(res,status,body,type='application/json; charset=utf-8') {
  res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
    'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data: https://fr.ecoflow.com https://tile.openstreetmap.org; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"});
  res.end(typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body));
}
export const server=createServer(async(req,res)=>{

  let url;
  try{url=new URL(req.url,'http://localhost');}catch{return send(res,400,{error:'URL invalide'});}
  try{if(await adminRoute(req,res,url,send))return;}catch(error){log('error','admin.error',errorDetails(error));return send(res,500,{error:'Administration indisponible'});}
  if(url.pathname==='/api/usage'&&req.method==='POST'){
    if(req.headers['sec-fetch-site']==='cross-site'||!req.headers['content-type']?.startsWith('application/json'))return send(res,403,{error:'Origine ou format invalide'});
    const now=Date.now();for(const [k,v] of windows)if(now-v.start>60000)windows.delete(k);
    const key='usage:'+clientAddress(req),limit=windows.get(key)||{start:now,count:0};
    if(now-limit.start>60000){limit.start=now;limit.count=0;}windows.set(key,limit);
    if(++limit.count>120)return send(res,429,{error:'Trop de demandes'});
    try{let body='';for await(const chunk of req){body+=chunk;if(body.length>2048)return send(res,413,{error:'Requête trop grande'});}
      const {event,visitor,scenario}=JSON.parse(body);
      if(!['visit','simulation'].includes(event)||event==='visit'&&(typeof visitor!=='string'||!/^[-a-f0-9]{36}$/.test(visitor)))return send(res,400,{error:'Événement invalide'});
      if(event==='simulation'&&scenario!==undefined&&!recordScenario(scenario))return send(res,400,{error:'Configuration statistique invalide'});
      recordUsage(event,visitor);return send(res,200,{ok:true});
    }catch{return send(res,400,{error:'Événement invalide'});}
  }
  // Tabs opened before the switch to native printing still POST their scenario.
  if(url.pathname==='/api/report'&&req.method==='POST'){
    req.resume();
    return send(res,410,{error:'Cette page utilise l’ancien export. Rechargez-la (Ctrl + F5 sous Windows), relancez la simulation puis cliquez sur « Imprimer ou enregistrer en PDF ».'});
  }
  if(req.method!=='GET') return send(res,405,{error:'Méthode non autorisée'});
  if(url.pathname==='/api/communes'){
    const q=url.searchParams.get('q')||'';
    if(q.trim().length<2||q.length>100)return send(res,400,{error:'Saisissez au moins deux caractères.'});
    const now=Date.now();for(const [key,value] of windows)if(now-value.start>60000)windows.delete(key);
    const key='communes:'+clientAddress(req),window=windows.get(key)||{start:now,count:0};windows.set(key,window);
    if(++window.count>180)return send(res,429,{error:'Trop de recherches. Réessayez dans une minute.'});
    // No query text or client address is written to application logs.
    try{return send(res,200,searchLocalCommunes(q));}catch(error){
      log('warn','communes.search_error',errorDetails(error));return send(res,503,{error:error.message});
    }
  }
  if(url.pathname==='/api/pvgis') {
    const now=Date.now();
    // Direct peer, or explicitly trusted local proxy only.
    for(const [key,value] of windows) if(now-value.start>60000) windows.delete(key);
    const ip='pvgis:'+clientAddress(req);
    const window=windows.get(ip)||{start:now,count:0};
    windows.set(ip,window);
    if(++window.count>20){log('warn','pvgis.rate_limited');return send(res,429,{error:'Trop de demandes. Réessayez dans une minute.'});}
    let params;
    try{params=parsePvgisParams(url.searchParams);if(!params.cityCode)throw Error('Choisissez une commune pour PVGIS.');}catch(error){return send(res,400,{error:error.message});}
    const start=Date.now();
    try{const data=await getPvgis(params);log('info','pvgis.api_response',{status:200,durationMs:Date.now()-start});return send(res,200,data);}catch(error){
      log('warn','pvgis.api_response',{status:502,durationMs:Date.now()-start,...errorDetails(error)});
      return send(res,502,{error:['TimeoutError','AbortError'].includes(error.name)?'PVGIS met trop de temps à répondre. Réessayez plus tard.':error.message});
    }
  }
  let path;
  try{path=decodeURIComponent(url.pathname);}catch{return send(res,400,{error:'Chemin invalide'});}
  // Serve only the app, never server source, git metadata or configuration.
  if(path!=='/' && path!=='/index.html' && !path.startsWith('/src/')) return send(res,404,{error:'Page introuvable'});
  const file=resolve(root,'.'+(path==='/'?'/index.html':path));
  if(file!==resolve(root,'index.html') && !file.startsWith(resolve(root,'src')+sep)) return send(res,403,{error:'Accès refusé'});
  const type=types[extname(file)];
  if(!type) return send(res,404,{error:'Fichier introuvable'});
  try{send(res,200,await readFile(file),type);}catch{send(res,404,{error:'Fichier introuvable'});}
});
server.listen(process.env.PORT===undefined?3000:Number(process.env.PORT),process.env.HOST||'127.0.0.1',()=>{
  console.log('Simulateur solaire : http://'+(process.env.HOST||'127.0.0.1')+':'+server.address().port);
});

for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{server.close();Promise.all([flushUsage(),flushPvgisCache(),flushScenarios()]).finally(()=>process.exit(0));});
