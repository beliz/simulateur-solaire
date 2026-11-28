import {simulate,distributeAnnual,MONTHS,sum} from './domain/simulation.js';
import {freshState} from './data/defaults.js';
import {CATALOG} from './data/catalog.js';
import {loadState,saveState} from './services/storage.js';
import {fetchProduction,locationKey} from './services/pvgis.js';
import {monthlyChart,financeChart} from './ui/charts.js';
import {fmt,euro,energy,percent,payback} from './ui/format.js';

const $=id=>document.getElementById(id);
let state=loadState(),result=null,requestController=null;
const numericFields=['price','capacity','solarCost','batteryCost','maintenance','batteryMaintenance','replacementYear','replacementCost'];
const percentFields=['directRate','batteryRate','efficiency','degradation','batteryFade','priceGrowth'];
const locationFields=['lat','lon','tilt','azimuth','panelCount','panelWatts','loss'];
const form=$('project-form');
$('preset').replaceChildren(...CATALOG.map(p=>new Option(p.label,p.id)));
function createMonthInputs(container,prefix) {
  const fragment=document.createDocumentFragment();
  MONTHS.forEach((month,i)=>{
    const div=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input');
    input.id=prefix+'-'+i;input.type='number';input.required=true;input.min='0';input.max='10000000';input.step='any';
    input.setAttribute('aria-label',month+' '+(prefix==='cons'?'consommation':'production')+' en kWh');
    label.htmlFor=input.id;label.textContent=month;div.append(label,input);fragment.append(div);
  });
  container.replaceChildren(fragment);
}
createMonthInputs($('consumption-months'),'cons');
createMonthInputs($('production-months'),'prod');
function fillInputs() {
  $('annual').value=state.annual;
  $('profile').value=state.profile;
  $('consumption-mode').value=state.consumptionMode;
  $('production-mode').value=state.productionMode;
  $('batteryEnabled').checked=state.batteryEnabled;
  for(const key of numericFields) $(key).value=state[key];
  for(const key of percentFields) $(key).value=Number((state[key]*100).toFixed(6));
  for(const key of locationFields) $(key).value=state.location[key];
  state.consumption.forEach((value,i)=>$('cons-'+i).value=Number(value.toFixed(2)));
  state.production.forEach((value,i)=>$('prod-'+i).value=Number(value.toFixed(2)));
}
function updateVisibility() {
  const monthly=$('consumption-mode').value==='monthly',pvgis=$('production-mode').value==='pvgis';
  const enabled=$('batteryEnabled').checked;
  $('annual-fields').hidden=monthly;
  $('consumption-months').hidden=!monthly;
  $('pvgis-fields').hidden=!pvgis;
  $('manual-fields').hidden=pvgis;
  $('battery-fields').hidden=!enabled;
  $('battery-advanced').hidden=!enabled;
  for(const id of ['annual','profile']) $(id).disabled=monthly;
  for(let i=0;i<12;i++) {$('cons-'+i).disabled=!monthly;$('prod-'+i).disabled=pvgis;}
  for(const key of ['lat','lon','tilt','azimuth','loss']) $(key).disabled=!pvgis;
  for(const key of ['batteryRate','capacity','efficiency','batteryCost','batteryFade','batteryMaintenance','replacementYear','replacementCost']) $(key).disabled=!enabled;
}
function readInputs() {
  state.annual=$('annual').valueAsNumber;
  state.profile=$('profile').value;
  state.consumptionMode=$('consumption-mode').value;
  state.productionMode=$('production-mode').value;
  state.batteryEnabled=$('batteryEnabled').checked;
  for(const key of numericFields) state[key]=$(key).type==='number'?$(key).valueAsNumber:Number($(key).value);
  for(const key of percentFields) state[key]=Number($(key).value)/100;
  for(const key of locationFields) state.location[key]=$(key).valueAsNumber;
  state.consumption=state.consumptionMode==='annual'?distributeAnnual(state.annual,state.profile):
    MONTHS.map((_,i)=>$('cons-'+i).valueAsNumber);
  if(state.productionMode==='manual') state.production=MONTHS.map((_,i)=>$('prod-'+i).valueAsNumber);
}
function unavailable(message) {
  result=null;
  $('validation').textContent=message;$('validation').hidden=false;
  $('results-content').hidden=true;
}
function metric(label,value,detail,featured=false) {
  return '<div class="metric'+(featured?' featured':'')+'"><div class="metric-label">'+label+'</div><strong>'+value+'</strong><small>'+detail+'</small></div>';
}
function renderResults() {
  const r=result,a=r.firstYear,t=a.totals,last=r.rows.at(-1),withBattery=state.batteryEnabled;
  const gross=(t.direct+t.battery)*state.price;
  $('metrics').innerHTML=metric('Économies d’électricité / an',euro(gross),'Première année, avant entretien',true)+
    metric('Besoins couverts',percent(a.autonomy),energy(a.useful)+' de solaire utile')+
    metric('Bilan net à 10 ans',euro(withBattery?last.combined:last.solar),'Achat et frais inclus');
  $('monthly-chart').innerHTML=monthlyChart(a.months);
  $('finance-chart').innerHTML=financeChart(r.rows,withBattery);
  document.querySelectorAll('.battery-legend').forEach(e=>e.hidden=!withBattery);
  const portions=[['Direct',t.direct,'#d69b24'],['Via batterie',t.battery,'#7d6ac8'],['Pertes batterie',t.losses,'#d8d4e4'],['Surplus non valorisé',t.unused,'#e2e8ec']];
  let offset=0;
  const bars=portions.map(([,value,color])=>{
    const width=t.production?value/t.production*100:0;
    const rect='<rect x="'+offset+'" y="0" width="'+width+'" height="10" fill="'+color+'"/>';
    offset+=width;return rect;
  }).join('');
  $('energy-split').innerHTML='<svg viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="Répartition de la production solaire">'+bars+'</svg><div class="split-labels">'+
    portions.map(([label,value])=>'<div><small>'+label+'</small><strong>'+energy(value)+'</strong></div>').join('')+'</div>';
  $('rate-summary').innerHTML='<span>Direct demandé : <strong>'+percent(state.directRate)+'</strong> · retenu : <strong>'+percent(a.directRate)+'</strong></span>'+
    (withBattery?'<span>Batterie demandée : <strong>'+percent(state.batteryRate)+'</strong> · retenue : <strong>'+percent(a.batteryRate)+'</strong></span><span><strong>'+fmt(a.cycles,1)+' cycles équivalents/an</strong> · '+fmt(a.cycles/365,2)+'/jour en moyenne</span>':'');
  $('notices').replaceChildren(...r.notices.map(message=>{
    const el=document.createElement('p');el.className='notice';el.textContent=message;return el;
  }));
  $('comparison').innerHTML='<div><h4>Panneaux seuls</h4><strong>'+euro(last.solar)+'</strong><p>Bilan net sur 10 ans</p><p>Amortissement : '+payback(r.payback.solar)+'</p></div>'+
    (withBattery?'<div><h4>Panneaux + batterie</h4><strong>'+euro(last.combined)+'</strong><p>Bilan net sur 10 ans</p><p>Amortissement : '+payback(r.payback.combined)+'</p></div><div><h4>Ce que la batterie ajoute</h4><strong>'+euro(last.incremental)+'</strong><p>Gain net supplémentaire sur 10 ans</p><p>Surcoût amorti : '+payback(r.payback.incremental)+'</p></div>':
      '<div><h4>Investissement initial</h4><strong>'+euro(state.solarCost)+'</strong><p>Installation complète hors batterie</p></div>');
  $('monthly-table').innerHTML='<caption>Bilan énergétique de la première année · kWh</caption><thead><tr><th scope="col">Mois</th>'+['Consommation','Production','Direct','Via batterie','Charge batterie','Pertes','Surplus','Réseau'].map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+
    a.months.map((m,i)=>'<tr><th scope="row">'+MONTHS[i]+'</th>'+['consumption','production','direct','battery','charge','losses','unused','grid'].map(k=>'<td>'+fmt(m[k],1)+'</td>').join('')+'</tr>').join('')+
    '<tr><th scope="row">Total</th>'+['consumption','production','direct','battery','charge','losses','unused','grid'].map(k=>'<td>'+fmt(t[k],1)+'</td>').join('')+'</tr></tbody>';
  $('finance-table').innerHTML='<caption>Bilan financier · € courants, sans actualisation</caption><thead><tr><th scope="col">Année</th><th scope="col">Économie directe</th><th scope="col">Économie batterie</th><th scope="col">Remplacement</th><th scope="col">Cumul panneaux</th><th scope="col">Cumul avec batterie</th></tr></thead><tbody>'+
    r.rows.map(row=>'<tr><th scope="row">'+row.year+'</th>'+['solarSaving','batterySaving','replacement','solar','combined'].map(k=>'<td>'+fmt(row[k],1)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  const source=state.productionMode==='pvgis'?'PVGIS 5.3, relevé le '+new Date(state.productionSource.retrievedAt).toLocaleDateString('fr-FR'):
    state.manualEdited?'Production mensuelle saisie manuellement':'Production illustrative : remplacez les valeurs avant toute décision';
  $('assumptions').textContent=source+'. Production : '+energy(t.production)+'. Consommation : '+energy(t.consumption)+'. Prix du kWh : '+fmt(state.price,3)+' €. Évolution annuelle du tarif : '+percent(state.priceGrowth)+
    '. Dégradation solaire : '+percent(state.degradation)+'/an. Aucun revenu du surplus, recharge réseau exclue, abonnement inchangé. Taux d’usage constants pour chaque mois. La capacité de batterie sert à calculer les cycles équivalents, pas à garantir le taux choisi. Pertes aller-retour appliquées une seule fois. Pas de simulation horaire, ni de report saisonnier du stockage. Le modèle de vieillissement batterie réduit sa restitution cible proportionnellement à sa capacité. Le coût de remplacement est enregistré dans son année et l’amortissement est interpolé entre bilans annuels.';
}
function refresh() {
  updateVisibility();
  try {
    const invalid=[...form.querySelectorAll('input,select')].find(el=>!el.disabled&&!el.checkValidity());
    if(invalid) return unavailable('Vérifiez le champ « '+(invalid.labels?.[0]?.textContent||invalid.id)+' » : une valeur valide est nécessaire.');
    readInputs();
    if(state.consumptionMode==='annual') state.consumption.forEach((v,i)=>$('cons-'+i).value=Number(v.toFixed(2)));
    else {state.annual=sum(state.consumption);$('annual').value=Math.round(state.annual);}
    const maxRate=Math.max(0,(1-state.directRate)*state.efficiency);
    $('batteryRate').max=(maxRate*100).toFixed(6);
    if(state.batteryRate>maxRate) {state.batteryRate=maxRate;$('batteryRate').value=maxRate*100;}
    $('directRate-value').textContent=percent(state.directRate);
    $('batteryRate-value').textContent=percent(state.batteryRate);
    $('battery-max').textContent=percent(maxRate)+' maximum';
    const compass=['Nord','Nord-est','Est','Sud-est','Sud','Sud-ouest','Ouest','Nord-ouest','Nord'];
    $('azimuth-value').textContent=compass[Math.round(state.location.azimuth/45)]+' · '+fmt(state.location.azimuth)+'°';
    $('tilt-value').textContent=fmt(state.location.tilt)+'°';
    $('peak-power').textContent=fmt(state.location.panelCount*state.location.panelWatts/1000,2)+' kWc installés';
    $('consumption-total').textContent='Total : '+energy(sum(state.consumption))+'/an';
    $('manual-hint').textContent=state.manualEdited?'Production saisie en kWh/mois. Elle ne change pas automatiquement avec le nombre de panneaux.':'Valeurs d’exemple à remplacer : elles ne sont pas calculées à partir de vos panneaux.';
    const badge=$('source-badge');
    badge.classList.toggle('verified',state.productionMode==='pvgis' && state.productionSource?.key===locationKey(state.location));
    badge.textContent=state.productionMode==='pvgis'?'Estimation PVGIS':state.manualEdited?'Production saisie':'Données d’exemple';
    $('save-state').textContent=saveState(state)?'Sauvegarde sur cet appareil':'Sauvegarde locale indisponible';
    if(state.productionMode==='pvgis' && (!state.productionSource || state.productionSource.key!==locationKey(state.location))) {
      $('production-status').textContent='Cliquez sur « Calculer la production PVGIS » pour ces paramètres.';
      return unavailable('La production doit être calculée pour les paramètres actuels. Aucun ancien résultat n’est réutilisé.');
    }
    if(state.productionMode==='pvgis') state.production=[...state.productionSource.monthly];
    result=simulate(state);
    $('validation').hidden=true;$('results-content').hidden=false;
    renderResults();
  } catch(error) {unavailable(error.message);}
}
form.addEventListener('submit',event=>event.preventDefault());
form.addEventListener('input',event=>{
  if(event.target.id.startsWith('prod-')) state.manualEdited=true;
  if(locationFields.includes(event.target.id)) $('preset').value='custom';
  refresh();
});
form.addEventListener('change',event=>{
  const id=event.target.id;
  if(id==='consumption-mode' && event.target.value==='monthly') {
    state.consumption.forEach((v,i)=>$('cons-'+i).value=Number(v.toFixed(2)));
  }
  if(id==='consumption-mode' && event.target.value==='annual') $('annual').value=Math.round(sum(state.consumption));
  if(id==='preset') {
    const preset=CATALOG.find(p=>p.id===event.target.value);
    if(preset?.location) {
      state.location={...state.location,...preset.location};
      for(const key of ['solarCost','capacity','batteryCost']) state[key]=preset[key];
      state.productionMode='pvgis';fillInputs();
    }
  }
  refresh();
});
$('fetch-pvgis').addEventListener('click',async()=>{
  refresh();
  if(!form.checkValidity()) {form.reportValidity();return;}
  requestController?.abort();requestController=new AbortController();
  const location={...state.location},requestedKey=locationKey(location);
  $('fetch-pvgis').disabled=true;$('fetch-pvgis').textContent='Calcul en cours…';
  $('production-status').textContent='Interrogation de PVGIS…';
  try {
    const data=await fetchProduction(location,requestController.signal);
    if(locationKey(state.location)!==requestedKey || state.productionMode!=='pvgis') {
      $('production-status').textContent='Les paramètres ont changé. Relancez le calcul.';return;
    }
    state.production=data.monthly;state.productionSource=data;state.manualEdited=true;
    data.monthly.forEach((v,i)=>$('prod-'+i).value=Number(v.toFixed(2)));
    $('production-status').textContent='PVGIS : '+energy(sum(data.monthly))+'/an. Moyennes climatiques, pas prévision météo.';
    refresh();
  } catch(error) {
    if(error.name!=='AbortError') $('production-status').textContent=error.message;
  } finally {$('fetch-pvgis').disabled=false;$('fetch-pvgis').textContent='Calculer la production PVGIS';}
});
$('reset').addEventListener('click',()=>{
  if(!window.confirm('Réinitialiser les paramètres et remplacer votre scénario enregistré par les valeurs d’exemple ?')) return;
  requestController?.abort();state=freshState();$('preset').value='custom';$('production-status').textContent='';fillInputs();refresh();
});
$('export').addEventListener('click',()=>{
  if(!result) return;
  const q=value=>'"'+String(value).replaceAll('"','""')+'"';
  const rows=[['Clair solaire — estimation mensuelle, sans simulation horaire'],
    ['Source',state.productionMode==='pvgis'?'PVGIS 5.3':state.manualEdited?'Saisie manuelle':'EXEMPLE'],
    ['Taux direct demandé',state.directRate],['Taux batterie demandé',state.batteryEnabled?state.batteryRate:0],
    ['Rendement batterie',state.efficiency],['Prix kWh EUR',state.price],
    ['Mois','Consommation kWh','Production kWh','Direct kWh','Batterie utile kWh','Charge kWh','Pertes kWh','Surplus kWh','Réseau kWh'],
    ...result.firstYear.months.map((m,i)=>[MONTHS[i],...['consumption','production','direct','battery','charge','losses','unused','grid'].map(k=>m[k].toFixed(2).replace('.',','))]),
    [],['Année','Économie directe EUR','Économie batterie EUR','Remplacement EUR','Cumul panneaux EUR','Cumul avec batterie EUR'],
    ...result.rows.map(r=>[r.year,...['solarSaving','batterySaving','replacement','solar','combined'].map(k=>r[k].toFixed(2).replace('.',','))])];
  const blob=new Blob(['\uFEFF'+rows.map(row=>row.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='simulation-solaire.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
fillInputs();refresh();
