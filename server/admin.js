import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {usageSnapshot} from './observability.js';
import {cacheSnapshot} from './pvgis.js';
import {communeSnapshot} from './communes.js';
import {scenarioSnapshot} from './scenarios.js';
import {logSnapshot} from './logger.js';
import {clientAddress} from './client-address.js';
const sessions=new Map(),attempts=new Map(),BASE='/gestion-solaire',TTL=3600000;
const digest=s=>createHash('sha256').update(s).digest();
export async function adminRoute(req,res,url,send){
 if(!url.pathname.startsWith(BASE))return false;
 res.setHeader('X-Robots-Tag','noindex, nofollow');
 const password=process.env.ADMIN_PASSWORD;
 if(!password){send(res,503,'Tableau de bord désactivé : configurez ADMIN_PASSWORD sur le serveur.','text/plain; charset=utf-8');return true;}
 const now=Date.now();for(const [k,v] of sessions)if(v<now)sessions.delete(k);
 for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);
 const cookie=req.headers.cookie?.match(/(?:^|;\s*)solaire_admin=([a-f0-9]{64})(?:;|$)/)?.[1],authorized=cookie&&sessions.has(cookie);
 let sameOrigin=req.headers['sec-fetch-site']!=='cross-site';
 try{if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)sameOrigin=false;}catch{sameOrigin=false;}
 if(req.method==='POST'&&!sameOrigin){send(res,403,{error:'Origine non autorisée'});return true;}
 if(url.pathname===BASE+'/login'&&req.method==='POST'){
  const ip=clientAddress(req),limit=attempts.get(ip)||{count:0,until:now+15*60000};
  if(limit.count>=5){send(res,429,'Trop de tentatives. Réessayez dans 15 minutes.','text/plain');return true;}
  limit.count++;attempts.set(ip,limit);
  let body='';for await(const chunk of req){body+=chunk;if(body.length>2048){send(res,413,'Requête trop grande','text/plain');return true;}}
  const supplied=new URLSearchParams(body).get('password')||'';
  if(!timingSafeEqual(digest(supplied),digest(password))){send(res,401,'Mot de passe incorrect. Revenez en arrière pour réessayer.','text/plain; charset=utf-8');return true;}
  attempts.delete(ip);if(sessions.size>=100)sessions.delete(sessions.keys().next().value);
  const token=randomBytes(32).toString('hex');sessions.set(token,now+TTL);
  res.setHeader('Set-Cookie','solaire_admin='+token+'; HttpOnly; SameSite=Strict; Path='+BASE+'; Max-Age=3600'+(process.env.COOKIE_SECURE==='1'?'; Secure':''));
  res.writeHead(303,{Location:BASE,'Cache-Control':'no-store'});res.end();return true;
 }
 if(url.pathname===BASE+'/logout'&&req.method==='POST'){
  if(cookie)sessions.delete(cookie);
  res.setHeader('Set-Cookie','solaire_admin=; HttpOnly; SameSite=Strict; Path='+BASE+'; Max-Age=0');res.writeHead(303,{Location:BASE,'Cache-Control':'no-store'});res.end();return true;
 }
 if(url.pathname===BASE+'/stats'){
  if(!authorized)send(res,401,{error:'Mot de passe requis'});else send(res,200,{usage:usageSnapshot(),cache:cacheSnapshot(),communes:communeSnapshot(),scenarios:scenarioSnapshot(),logs:logSnapshot(),uptimeSeconds:Math.floor(process.uptime())});
  return true;
 }
 if(req.method!=='GET'){send(res,405,{error:'Méthode non autorisée'});return true;}
 if(url.pathname===BASE+'/admin.css'){send(res,200,await readFile(new URL('./admin.css',import.meta.url)),'text/css; charset=utf-8');return true;}
 if(url.pathname===BASE+'/admin.js'&&authorized){send(res,200,await readFile(new URL('./admin-ui.js',import.meta.url)),'text/javascript; charset=utf-8');return true;}
 if(url.pathname!==BASE&&url.pathname!==BASE+'/'){send(res,404,{error:'Page introuvable'});return true;}
 const body=authorized?'<header><h1>Utilisation de Comme un pingouin au soleil</h1><form action="'+BASE+'/logout" method="post"><button>Déconnexion</button></form></header><p id="status" role="status">Chargement…</p><div id="metrics"></div><h2>Base locale des communes</h2><dl id="communes"></dl><h2>Cache PVGIS</h2><dl id="cache"></dl><h2>Activité quotidienne</h2><p>Navigateurs distincts estimés par jour, avec un identifiant local renouvelé quotidiennement. Ce ne sont pas des personnes identifiées. Les visites comptent les chargements de page ; les simulations comptent les calculs réussis lancés par le bouton.</p><div class="table-wrap"><table><thead><tr><th>Date</th><th>Visites</th><th>Navigateurs estimés</th><th>Simulations</th></tr></thead><tbody id="days"></tbody></table></div><h2>Configurations étudiées</h2><p id="scenario-summary"></p><div id="rankings" class="rankings"></div><h3>Dernières configurations</h3><div class="table-wrap"><table><thead><tr><th>Date</th><th>Commune</th><th>Panneaux</th><th>Puissance</th><th>Batterie</th><th>Onduleur</th><th>Kit</th></tr></thead><tbody id="scenarios"></tbody></table></div><h2>Journal technique</h2><p>250 événements maximum depuis le dernier démarrage. L’historique complet est consultable sur Debian avec journalctl.</p><div class="log-controls"><label for="log-level">Niveau</label><select id="log-level"><option value="">Tous</option><option value="warn">Avertissements et erreurs</option><option value="error">Erreurs uniquement</option></select></div><div class="table-wrap log-table"><table><thead><tr><th>Date / heure</th><th>Niveau</th><th>Événement</th><th>Détails</th></tr></thead><tbody id="logs"></tbody></table></div><script src="'+BASE+'/admin.js" defer></script>':'<h1>Tableau de bord</h1><form action="'+BASE+'/login" method="post"><label for="password">Mot de passe d’accès</label><input id="password" name="password" type="password" required autocomplete="current-password" maxlength="512"/><button>Ouvrir le tableau de bord</button></form>';
 send(res,200,'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Administration · Comme un pingouin au soleil</title><link rel="stylesheet" href="'+BASE+'/admin.css"></head><body><main>'+body+'</main></body></html>','text/html; charset=utf-8');return true;
}
