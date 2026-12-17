const $=id=>document.getElementById(id),fmt=n=>new Intl.NumberFormat('fr-FR').format(n||0);
function cell(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
function row(values){const tr=cell('tr','');tr.append(...values.map(v=>cell('td',v)));return tr;}
function pairs(el,entries){el.replaceChildren(...entries.flatMap(([k,v])=>[cell('dt',k),cell('dd',v)]));}
let logs=[];
const titles={cities:'Communes',panelCounts:'Nombre de panneaux',panelWatts:'Puissance par panneau',powers:'Puissance installée',battery:'Capacité de batterie',kits:'Kits',inverters:'Onduleurs'};
function renderLogs(){
 const level=$('log-level').value;
 const data=logs.filter(entry=>!level||entry.level===level||level==='warn'&&entry.level==='error');
 $('logs').replaceChildren(...data.map(({time,level,event,...details})=>{
  const tr=row([new Date(time).toLocaleString('fr-FR'),level,event,Object.entries(details).map(([k,v])=>k+' : '+v).join(' · ')||'—']);
  tr.dataset.level=level;return tr;
 }));
}
$('log-level').addEventListener('change',renderLogs);
function renderScenarios(s){
 $('scenario-summary').textContent=fmt(s.count)+' configurations enregistrées · '+fmt(s.withBattery)+' avec batterie · sur '+s.days+' jours maximum (dernières '+fmt(s.limit)+' configurations). Chaque simulation est un événement, pas un utilisateur unique.';
 $('rankings').replaceChildren(...Object.entries(s.rankings).map(([key,items])=>{
  const article=cell('article','');article.append(cell('h3',titles[key]||key));
  const table=cell('table',''),body=cell('tbody','');body.replaceChildren(...items.map(x=>row([x.label,fmt(x.count)])));
  if(!items.length)article.append(cell('p','Pas encore de données.'));else{table.append(body);article.append(table);}return article;
 }));
 $('scenarios').replaceChildren(...s.recent.map(r=>row([r.day,r.city||'—',r.panelCount+' × '+r.panelWatts+' Wc',fmt(r.panelCount*r.panelWatts/1000)+' kWc',r.batteryEnabled?fmt(r.batteryCapacity)+' kWh':'Sans batterie',r.inverterLabel,r.kitLabel])));
}
async function refresh(){
 try{const response=await fetch('/gestion-solaire/stats');if(response.status===401){location.reload();return;}if(!response.ok)throw Error('Tableau de bord indisponible');const {usage,cache,communes,scenarios,logs:entries,uptimeSeconds}=await response.json(),c=usage.counters;
 $('metrics').replaceChildren(...[['Visites',usage.visits],['Simulations',usage.simulations],['Appels à PVGIS (tentatives incluses)',c.upstreamAttempts],['Réponses servies du cache',c.cacheHits],['Erreurs de calcul PVGIS',c.pvgisErrors]].map(([label,value])=>{const box=cell('article','');box.append(cell('span',label),cell('strong',fmt(value)));return box;}));
 pairs($('communes'),[['Communes indexées',fmt(communes.count)],['Dernier import',communes.updatedAt?new Date(communes.updatedAt).toLocaleString('fr-FR'):'Non installé'],['État',communes.error||'Disponible']]);
 pairs($('cache'),[['Entrées valides',cache.validEntries],['Entrées stockées',cache.entries],['Capacité maximale',cache.limit],['Durée de conservation (jours)',cache.ttlDays],['Calculs en cours',cache.pending],['Calculs mutualisés',c.cacheShared||0],['Appels PVGIS réussis',c.upstreamSuccesses||0],['Erreurs HTTP PVGIS',c.upstreamHttpErrors||0],['Erreurs réseau PVGIS',c.upstreamNetworkErrors||0],['Échecs de résolution commune',c.communeErrors||0],['Serveur actif (minutes)',Math.floor(uptimeSeconds/60)]].map(([k,v])=>[k,fmt(v)]));
 $('days').replaceChildren(...usage.days.map(d=>row([d.day,fmt(d.visits),fmt(d.visitors),fmt(d.simulations)])));
 renderScenarios(scenarios);logs=entries;renderLogs();
 const diskError=usage.persistenceError||cache.persistenceError||scenarios.persistenceError;
 $('status').textContent=diskError?'Écriture sur disque impossible : '+diskError:'Actualisé à '+new Date().toLocaleTimeString('fr-FR')+' · historique depuis le '+new Date(usage.startedAt).toLocaleDateString('fr-FR');
 }catch(e){$('status').textContent=e.message;}
}
refresh();setInterval(refresh,30000);
