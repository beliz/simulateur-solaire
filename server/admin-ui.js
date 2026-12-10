const $=id=>document.getElementById(id),fmt=n=>new Intl.NumberFormat('fr-FR').format(n||0);
function cell(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
async function refresh(){
 try{const response=await fetch('/gestion-solaire/stats');if(response.status===401){location.reload();return;}if(!response.ok)throw Error('Tableau de bord indisponible');const {usage,cache,uptimeSeconds}=await response.json(),c=usage.counters;
 $('metrics').replaceChildren(...[['Visites',usage.visits],['Simulations',usage.simulations],['Appels à PVGIS (tentatives incluses)',c.upstreamAttempts],['Réponses servies du cache',c.cacheHits],['Erreurs de calcul PVGIS',c.pvgisErrors]].map(([label,value])=>{const box=cell('article','');box.append(cell('span',label),cell('strong',fmt(value)));return box;}));
 $('cache').replaceChildren(...[['Entrées valides',cache.validEntries],['Entrées stockées',cache.entries],['Capacité maximale',cache.limit],['Durée de conservation (jours)',cache.ttlDays],['Calculs en cours',cache.pending],['Calculs mutualisés',c.cacheShared||0],['Appels PVGIS réussis',c.upstreamSuccesses||0],['Erreurs HTTP PVGIS',c.upstreamHttpErrors||0],['Serveur actif (minutes)',Math.floor(uptimeSeconds/60)]].flatMap(([k,v])=>[cell('dt',k),cell('dd',fmt(v))]));
 $('days').replaceChildren(...usage.days.map(d=>{const tr=cell('tr','');tr.append(...[d.day,fmt(d.visits),fmt(d.visitors),fmt(d.simulations)].map(v=>cell('td',v)));return tr;}));
 $('status').textContent=usage.persistenceError||cache.persistenceError?'Écriture sur disque impossible : '+(usage.persistenceError||cache.persistenceError):'Actualisé à '+new Date().toLocaleTimeString('fr-FR')+' · historique depuis le '+new Date(usage.startedAt).toLocaleDateString('fr-FR');
 }catch(e){$('status').textContent=e.message;}
}
refresh();setInterval(refresh,30000);
