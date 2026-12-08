import {lifetimeLabel} from './domain/lifetime.js';
import {investment} from './domain/costs.js';
import {setupPricing} from './ui/pricing.js';
import {withVehicle} from './domain/consumption.js';
import {setupCitySearch} from './ui/city-search.js';
import {setupInputPreviews} from './ui/input-previews.js';
import {setupLocationMap} from './ui/location-map.js';
import {setupTabs} from './ui/tabs.js';
import {reportSummary} from './domain/report.js';
import {simulate,distributeAnnual,MONTHS,sum} from './domain/simulation.js';
import {freshState} from './data/defaults.js';
import {CATALOG,applyPreset,productLink} from './data/catalog.js';
import {loadState,saveState} from './services/storage.js';
import {fetchProduction,locationKey} from './services/pvgis.js';
import {monthlyChart,financeChart} from './ui/charts.js';
import {fmt,euro,energy,percent,payback} from './ui/format.js';

import {renderEvidence} from './ui/evidence.js';
renderEvidence();
const $=id=>document.getElementById(id);
let state=loadState(),result=null,requestController=null,snapshot=null;
const tabs=setupTabs();
const numericFields=['panelLifetimeYears','batteryLifetimeCycles','batteryCount','price','capacity','solarCost','inverterCost','accessoriesCost','batteryCost','evKm','evEfficiency','evHomeShare','replacementCost'];
const percentFields=['directRate','batteryRate','efficiency','degradation','batteryFade','priceGrowth'];
const locationFields=['lat','lon','tilt','azimuth','panelCount','panelWatts','loss'];
const form=$('project-form');
const pricing=setupPricing(form,values=>Object.assign(state,values));
let locationMap=null;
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
const refreshPreviews=setupInputPreviews();
function fillInputs() {
  $('preset').value=state.catalogId||'custom';
  $('inverterType').value=state.inverterType??'panels';
  pricing.sync(state.kitCost??0,state.pricingMode??'detailed');
  $('studyYears').value=state.studyYears??10;
  state.batteryCount ||= 1;
  $('annual').value=state.annual;
  $('profile').value=state.profile;
  $('evMode').value=state.evMode;
  $('replacementMode').value=state.replacementMode;
  $('consumption-mode').value=state.consumptionMode;
  $('production-mode').value=state.productionMode;
  $('batteryEnabled').checked=state.batteryEnabled;
  for(const key of numericFields) $(key).value=state[key];
  for(const key of percentFields) $(key).value=Number((state[key]*100).toFixed(6));
  for(const key of locationFields) $(key).value=state.location[key];
  state.baseConsumption.forEach((value,i)=>$('cons-'+i).value=Number(value.toFixed(2)));
  state.production.forEach((value,i)=>$('prod-'+i).value=Number(value.toFixed(2)));
}
function updateVisibility() {
  const monthly=$('consumption-mode').value==='monthly',pvgis=$('production-mode').value==='pvgis';
  const enabled=$('batteryEnabled').checked;
  const extra=$('evMode').value==='additional';
  $('ev-fields').hidden=!extra;
  for(const key of ['evKm','evEfficiency','evHomeShare'])$(key).disabled=!extra;
  $('annual-fields').hidden=monthly;
  $('consumption-months').hidden=!monthly;
  $('pvgis-fields').hidden=!pvgis;
  $('manual-fields').hidden=pvgis;
  $('battery-fields').hidden=!enabled;
  $('battery-rate-fields').hidden=!enabled;
  $('battery-advanced').hidden=!enabled;
  document.querySelectorAll('.battery-money,.battery-budget').forEach(e=>e.hidden=!enabled);
  for(const id of ['annual','profile']) $(id).disabled=monthly;
  for(let i=0;i<12;i++) {$('cons-'+i).disabled=!monthly;$('prod-'+i).disabled=pvgis;}
  for(const key of ['tilt','azimuth','loss']) $(key).disabled=!pvgis;
  for(const key of ['batteryLifetimeCycles','batteryCount','batteryRate','capacity','efficiency','batteryCost','batteryFade','replacementMode','replacementCost']) $(key).disabled=!enabled;
  $('replacementCost').disabled=!enabled||$('replacementMode').value!=='cycles';
  $('replacement-cost-fields').hidden=$('replacementCost').disabled;
  const kit=state.pricingMode==='kit';
  $('solarCost').disabled=kit;
  $('batteryCost').disabled=kit||!enabled;
  $('inverterCost').disabled=kit||$('inverterType').value!=='standalone';
  document.querySelectorAll('[data-kit-cost]').forEach(input=>input.disabled=!kit);
}
function readInputs() {
  state.inverterType=$('inverterType').value;
  state.annual=$('annual').valueAsNumber;
  state.evMode=$('evMode').value;state.replacementMode=$('replacementMode').value;
  state.profile=$('profile').value;
  state.consumptionMode=$('consumption-mode').value;
  state.productionMode=$('production-mode').value;
  state.batteryEnabled=$('batteryEnabled').checked;
  for(const key of numericFields) if(!$(key).disabled) state[key]=$(key).type==='number'?$(key).valueAsNumber:Number($(key).value);
  for(const key of percentFields) if(!$(key).disabled) state[key]=Number($(key).value)/100;
  for(const key of locationFields) if(!$(key).disabled) state.location[key]=$(key).valueAsNumber;
  state.baseConsumption=state.consumptionMode==='annual'?distributeAnnual(state.annual,state.profile):
    MONTHS.map((_,i)=>$('cons-'+i).valueAsNumber);
  state.consumption=withVehicle(state.baseConsumption,state);
  if(state.productionMode==='manual') state.production=MONTHS.map((_,i)=>$('prod-'+i).valueAsNumber);
}
function unavailable(message) {
  result=null;snapshot=null;
  $('simulation-results').hidden=true;$('simulation-empty').hidden=false;
  $('validation').textContent=message;$('validation').hidden=false;
  $('results-content').hidden=true;
}
function metric(label,value,detail,featured=false) {
  return '<div class="metric'+(featured?' featured':'')+'"><div class="metric-label">'+label+'</div><strong>'+value+'</strong><small>'+detail+'</small></div>';
}
function renderResults() {
  const r=result,a=r.firstYear,t=a.totals,last=r.rows.at(-1),withBattery=state.batteryEnabled;
  const summary=reportSummary(state,result),horizon=r.studyYears,costs=investment(state);
  $('finance-title').textContent='Rentabilité sur '+horizon+' ans';$('horizon-unit').textContent=horizon+' ans';
  $('scenario-summary').innerHTML='<div><small>Consommation annuelle</small><strong>'+energy(summary.annualConsumption)+'/an</strong></div><div><small>Panneaux solaires</small><strong>'+fmt(summary.peakWatts)+' Wc</strong></div><div><small>Stockage utilisable</small><strong>'+(summary.batteryCount?fmt(summary.capacity,2)+' kWh':'Sans batterie')+'</strong></div><div><small>Autoconsommation utile</small><strong>'+percent(summary.actualRate)+'</strong></div><div><small>Investissement total</small><strong>'+euro(costs.total)+'</strong></div>';
  const gross=(t.direct+t.battery)*state.price;
  $('metrics').innerHTML=metric('Économies d’électricité / an',euro(gross),'Première année',true)+
    metric('Investissement total',euro(costs.total),withBattery?'Installation + batterie, TTC':'Installation, TTC')+
    metric('Besoins couverts',percent(a.autonomy),energy(a.useful)+' de solaire utile')+
    metric('Bilan net à '+horizon+' ans',euro(withBattery?last.combined:last.solar),'Achat et frais inclus');
  $('monthly-chart').innerHTML=monthlyChart(a.months);
  $('finance-chart').innerHTML=financeChart(r.rows,withBattery,costs.canCompare);
  document.querySelectorAll('.battery-legend').forEach(e=>e.hidden=!withBattery);
  $('finance-solar-legend').hidden=!costs.canCompare;
  $('finance-kit-legend').hidden=costs.canCompare;
  $('finance-battery-legend').hidden=!costs.canCompare||!withBattery;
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
  if(withBattery)$('rate-summary').insertAdjacentHTML('beforeend','<span>Durée estimée avant épuisement des cycles : <strong>'+lifetimeLabel(r.batteryLifetimeMonths,state.panelLifetimeYears)+'</strong></span>');
  if(withBattery)$('metrics').insertAdjacentHTML('beforeend',metric('Durée de vie de la batterie — épuisement des cycles',lifetimeLabel(r.batteryLifetimeMonths,state.panelLifetimeYears),'Estimation mensuelle du premier seuil de cycles ; ne prédit pas une panne.',true));
  $('notices').replaceChildren(...r.notices.map(message=>{
    const el=document.createElement('p');el.className='notice';el.textContent=message;return el;
  }));
  $('comparison').innerHTML='<div><h4>Panneaux seuls</h4><strong>'+euro(last.solar)+'</strong><p>Bilan net sur '+horizon+' ans</p><p>Amortissement : '+payback(r.payback.solar,horizon)+'</p></div>'+
    (withBattery?'<div><h4>Panneaux + batterie</h4><strong>'+euro(last.combined)+'</strong><p>Bilan net sur '+horizon+' ans</p><p>Amortissement : '+payback(r.payback.combined,horizon)+'</p></div><div><h4>Ce que la batterie ajoute</h4><strong>'+euro(last.incremental)+'</strong><p>Gain net supplémentaire sur '+horizon+' ans</p><p>Coût de la batterie amorti : '+payback(r.payback.incremental,horizon)+'</p></div>':
      '<div><h4>Investissement initial</h4><strong>'+euro(costs.solar)+'</strong><p>Installation complète hors batterie</p></div>');
  if(!costs.canCompare)$('comparison').innerHTML='<div><h4>Kit complet</h4><strong>'+euro(last.combined)+'</strong><p>Bilan net sur '+horizon+' ans</p><p>Amortissement : '+payback(r.payback.combined,horizon)+'</p><p>Comparaison des composants indisponible : le prix du kit n’est pas ventilé.</p></div>';
  $('monthly-table').innerHTML='<caption>Bilan énergétique de la première année · kWh</caption><thead><tr><th scope="col">Mois</th>'+['Consommation','Production','Direct','Via batterie','Charge batterie','Pertes','Surplus','Réseau'].map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+
    a.months.map((m,i)=>'<tr><th scope="row">'+MONTHS[i]+'</th>'+['consumption','production','direct','battery','charge','losses','unused','grid'].map(k=>'<td>'+fmt(m[k],1)+'</td>').join('')+'</tr>').join('')+
    '<tr><th scope="row">Total</th>'+['consumption','production','direct','battery','charge','losses','unused','grid'].map(k=>'<td>'+fmt(t[k],1)+'</td>').join('')+'</tr></tbody>';
  $('finance-table').innerHTML='<caption>Bilan financier · € courants, sans actualisation</caption><thead><tr><th scope="col">Année</th><th scope="col">Économie directe</th><th scope="col">Économie batterie</th><th scope="col">Remplacement</th><th scope="col">Cumul panneaux</th><th scope="col">Cumul avec batterie</th></tr></thead><tbody>'+
    r.rows.map(row=>'<tr><th scope="row">'+row.year+'</th>'+['solarSaving','batterySaving','replacement','solar','combined'].map(k=>'<td>'+fmt(row[k],1)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  if(!costs.canCompare)$('finance-table').innerHTML='<caption>Bilan financier du kit · €</caption><thead><tr><th>Année</th><th>Économie directe</th><th>Économie batterie</th><th>Remplacement</th><th>Bilan cumulé du kit</th></tr></thead><tbody>'+r.rows.map(row=>'<tr><th>'+row.year+'</th>'+['solarSaving','batterySaving','replacement','combined'].map(k=>'<td>'+fmt(row[k],1)+'</td>').join('')+'</tr>').join('')+'</tbody>';
  const source=state.productionMode==='pvgis'?'PVGIS 5.3, relevé le '+new Date(state.productionSource.retrievedAt).toLocaleDateString('fr-FR'):
    state.manualEdited?'Production mensuelle saisie manuellement':'Production illustrative : remplacez les valeurs avant toute décision';
  $('assumptions').textContent=source+'. Production : '+energy(t.production)+'. Consommation : '+energy(t.consumption)+'. Prix du kWh : '+fmt(state.price,3)+' €. Évolution annuelle du tarif : '+percent(state.priceGrowth)+
    '. Étude : '+horizon+' ans. Durée des panneaux : '+state.panelLifetimeYears+' ans. Seuil batterie : '+state.batteryLifetimeCycles+' cycles. Dégradation solaire : '+percent(state.degradation)+'/an. Aucun revenu du surplus, recharge réseau exclue, abonnement inchangé. Taux d’usage constants pour chaque mois. La capacité de batterie sert à calculer les cycles équivalents, pas à garantir le taux choisi. Pertes aller-retour appliquées une seule fois. Pas de simulation horaire, ni de report saisonnier du stockage. Le modèle de vieillissement batterie réduit sa restitution cible proportionnellement à sa capacité. Le coût de remplacement est enregistré dans son année et l’amortissement est interpolé entre bilans annuels.';
}
function refresh(calculate=false) {
  if(!calculate){result=null;snapshot=null;$('simulation-results').hidden=true;$('simulation-empty').hidden=false;}
  updateVisibility();
  refreshPreviews();
  try {
    const invalid=[...form.querySelectorAll('input,select')].find(el=>!el.disabled&&!el.checkValidity());
    if(invalid) return unavailable('Vérifiez le champ « '+(invalid.labels?.[0]?.textContent||invalid.id)+' » : une valeur valide est nécessaire.');
    readInputs();
    locationMap?.sync(state.location);
    if(state.consumptionMode==='annual') state.baseConsumption.forEach((v,i)=>$('cons-'+i).value=Number(v.toFixed(2)));
    else {state.annual=sum(state.baseConsumption);$('annual').value=Math.round(state.annual);}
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
    $('consumption-total').textContent='Total simulé : '+energy(sum(state.consumption))+'/an';
    $('manual-hint').textContent=state.manualEdited?'Production saisie en kWh/mois. Elle ne change pas automatiquement avec le nombre de panneaux.':'Valeurs d’exemple à remplacer : elles ne sont pas calculées à partir de vos panneaux.';
    const badge=$('source-badge');
    badge.classList.toggle('verified',state.productionMode==='pvgis' && state.productionSource?.key===locationKey(state.location));
    badge.textContent=state.productionMode==='pvgis'?'Estimation PVGIS':state.manualEdited?'Production saisie':'Données d’exemple';
    const preset=CATALOG.find(p=>p.id===state.catalogId);
    const description=$('preset-description');description.replaceChildren();
    $('battery-specs').textContent='Capacité totale utilisable pour l’ensemble des batteries.';
    if(preset?.source){
      const note=document.createElement('p');note.textContent=preset.model+' · '+preset.batteryCount+' batterie(s) · '+fmt(preset.nominalUnitKWh*preset.batteryCount,2)+' kWh nominaux. Capacité utilisable préremplie à 90 % du nominal : hypothèse modifiable. Prix conservés : renseignez votre devis.';
      description.append(note);
      const target=productLink(preset);if(target){const link=document.createElement('a');link.href=target.url;link.target='_blank';link.rel=target.affiliated?'sponsored noopener noreferrer':'noopener noreferrer';link.className='product-link';link.textContent='Voir ce kit EcoFlow ↗';description.append(link);if(target.affiliated){const disclosure=document.createElement('small');disclosure.className='affiliate-note';disclosure.textContent='Lien affilié : un achat peut rémunérer le site.';description.append(disclosure);}}
      $('battery-specs').textContent='LFP · '+fmt(preset.cycles)+' cycles annoncés à '+percent(preset.capacityRetention)+' de capacité restante. Rendement et vieillissement : hypothèses de calcul, pas garanties constructeur. Limite réseau 800 W non simulée par le bilan mensuel.';
    }
    $('save-state').textContent=saveState(state)?'Sauvegarde sur cet appareil':'Sauvegarde locale indisponible';
    if(state.productionMode==='pvgis' && (!state.productionSource || state.productionSource.key!==locationKey(state.location))) {
      $('production-status').textContent='Cliquez sur « Calculer la production PVGIS » pour ces paramètres.';
      if(calculate) return unavailable('La production doit être calculée pour les paramètres actuels.');
      return true;
    }
    if(state.productionMode==='pvgis') state.production=[...state.productionSource.monthly];
    $('validation').hidden=true;
    if(!calculate) return true;
    result=simulate(state);snapshot=structuredClone(state);
    $('simulation-results').hidden=false;$('simulation-empty').hidden=true;
    $('validation').hidden=true;$('results-content').hidden=false;
    renderResults();
    return true;
  } catch(error) {unavailable(error.message);}
}
form.addEventListener('submit',event=>event.preventDefault());
form.addEventListener('input',event=>{
  if(event.target.id==='city-query')return;
  if(event.target.id.startsWith('prod-')) state.manualEdited=true;
  if(['panelCount','panelWatts','capacity','batteryCount'].includes(event.target.id)){state.catalogId='custom';$('preset').value='custom';}
  refresh();
});
form.addEventListener('change',event=>{
  if(event.target.id==='city-query')return;
  const id=event.target.id;
  if(id==='consumption-mode' && event.target.value==='monthly') {
    state.baseConsumption.forEach((v,i)=>$('cons-'+i).value=Number(v.toFixed(2)));
  }
  if(id==='consumption-mode' && event.target.value==='annual') $('annual').value=Math.round(sum(state.baseConsumption));
  if(id==='preset') {
    state=applyPreset(state,event.target.value);fillInputs();
  }
  refresh();
});
async function updateProduction(){
  refresh();
  if(!validateForm()) return false;
  requestController?.abort();requestController=new AbortController();
  const location={...state.location},requestedKey=locationKey(location);
  $('fetch-pvgis').disabled=true;$('fetch-pvgis').textContent='Calcul en cours…';
  $('production-status').textContent='Interrogation de PVGIS… En cas de surcharge, quelques nouvelles tentatives sont automatiques.';
  try {
    const data=await fetchProduction(location,requestController.signal);
    if(locationKey(state.location)!==requestedKey || state.productionMode!=='pvgis') {
      $('production-status').textContent='Les paramètres ont changé. Relancez le calcul.';return;
    }
    state.production=data.monthly;state.productionSource=data;state.manualEdited=true;
    data.monthly.forEach((v,i)=>$('prod-'+i).value=Number(v.toFixed(2)));
    $('production-status').textContent='PVGIS : '+energy(sum(data.monthly))+'/an. Moyennes climatiques, pas prévision météo.';
    refresh();return true;
  } catch(error) {
    if(error.name!=='AbortError') $('production-status').textContent=error.message;
  } finally {$('fetch-pvgis').disabled=false;$('fetch-pvgis').textContent='Calculer la production PVGIS';}
}
$('fetch-pvgis').addEventListener('click',updateProduction);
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
    ['Mode de prix',state.pricingMode],['Investissement total EUR',investment(state).total],['Rendement batterie',state.efficiency],['Prix kWh EUR',state.price],
    ['Mois','Consommation kWh','Production kWh','Direct kWh','Batterie utile kWh','Charge kWh','Pertes kWh','Surplus kWh','Réseau kWh'],
    ...result.firstYear.months.map((m,i)=>[MONTHS[i],...['consumption','production','direct','battery','charge','losses','unused','grid'].map(k=>m[k].toFixed(2).replace('.',','))]),
    [],['Année','Économie directe EUR','Économie batterie EUR','Remplacement EUR','Cumul panneaux EUR','Cumul avec batterie EUR'],
    ...result.rows.map(r=>[r.year,...['solarSaving','batterySaving','replacement','solar','combined'].map(k=>(!investment(state).canCompare&&k==='solar'?'':r[k].toFixed(2).replace('.',',')))])];
  const blob=new Blob(['\uFEFF'+rows.map(row=>row.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='simulation-solaire.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
function validateForm(){
  const invalid=[...form.querySelectorAll('input,select')].find(e=>!e.disabled&&!e.checkValidity());
  if(invalid){tabs.reveal(invalid);invalid.reportValidity();return false;}return true;
}
$('calculate').addEventListener('click',async()=>{
  if(!validateForm() || !refresh()) return;
  $('calculate').disabled=true;$('calculate').textContent='Calcul en cours…';
  try{
    if(state.productionMode==='pvgis' && state.productionSource?.key!==locationKey(state.location)){
      if(!await updateProduction()) return;
    }
    if(refresh(true)) {tabs.reveal($('simulation-results'));$('simulation-results').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}
  }finally{$('calculate').disabled=false;$('calculate').textContent='Lancer la simulation';}
});
$('download-pdf').addEventListener('click',async()=>{
  if(!snapshot || !result) return;
  const config=structuredClone(snapshot);
  $('download-pdf').disabled=true;$('pdf-status').textContent='Préparation du PDF…';
  try{
    const response=await fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(config)});
    if(!response.ok){const error=await response.json();throw Error(error.error||'Export indisponible');}
    const blob=await response.blob(),url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;link.download='simulation-solaire.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('pdf-status').textContent='PDF téléchargé.';
  }catch(error){$('pdf-status').textContent=error.message;}finally{$('download-pdf').disabled=false;}
});
$('studyYears').addEventListener('change',()=>{state.studyYears=Number($('studyYears').value);$('pdf-status').textContent='';refresh(true);});
fillInputs();refresh();

locationMap=setupLocationMap({container:$('location-map'),status:$('map-status'),latInput:$('lat'),lonInput:$('lon'),centerButton:$('center-location')});

setupCitySearch({onSelect:({lat,lon})=>{$('lat').value=lat;$('lon').value=lon;$('lat').dispatchEvent(new Event('input',{bubbles:true}));locationMap?.sync({lat,lon},true,13);}});
