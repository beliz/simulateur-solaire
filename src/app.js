import {batteryHealthCard} from './ui/battery-health.js';
import {setupNumericInputs} from './ui/numeric-inputs.js';
import {renderProduction,recordProduction,escapeText} from './ui/production-results.js';
import {trackUsage} from './services/usage.js';
import {icon,summaryUseBar,selfUseDiagram} from './ui/diagrams.js';
import {panelPreview} from './ui/panel-preview.js';
import {setupKits} from './ui/kits.js';
import {lifetimeLabel} from './domain/lifetime.js';
import {investment} from './domain/costs.js';
import {setupPricing,syncBudgetVisibility,includedComponents} from './ui/pricing.js';
import {setupCitySearch} from './ui/city-search.js';
import {setupInputPreviews} from './ui/input-previews.js';
import {setupLocationMap} from './ui/location-map.js';
import {setupTabs} from './ui/tabs.js';
import {reportSummary} from './domain/report.js';
import {simulate,distributeAnnual,MONTHS,sum} from './domain/simulation.js';
import {freshState} from './data/defaults.js';
import {applyPreset} from './data/catalog.js';
import {loadState,saveState} from './services/storage.js';
import {fetchProduction,locationKey,pvgisLocation} from './services/pvgis.js';
import {monthlyChart,financeChart} from './ui/charts.js';
import {fmt,euro,energy,percent,payback} from './ui/format.js';

import {renderEvidence} from './ui/evidence.js';
renderEvidence();
const $=id=>document.getElementById(id);
let state=loadState(),result=null,requestController=null,snapshot=null;
const tabs=setupTabs();
const numericFields=['panelLifetimeYears','batteryLifetimeCycles','socMin','socMax','price','capacity','solarCost','inverterCost','accessoriesCost','batteryCost','replacementCost'];
const percentFields=['directRate','batteryRate','efficiency','batteryFade','priceGrowth','panelFade','inverterLoss'];
const locationFields=['lat','lon','tilt','azimuth','panelCount','panelWatts'];
const form=$('project-form');
form.querySelectorAll('.help-button').forEach(button=>button.addEventListener('click',()=>{
  const content=$(button.getAttribute('aria-controls')),expanded=button.getAttribute('aria-expanded')==='true';
  button.setAttribute('aria-expanded',String(!expanded));content.hidden=expanded;
}));
const pricing=setupPricing(form,values=>Object.assign(state,values));
let locationMap=null;
const kits=setupKits(form,id=>{state=applyPreset(state,id);fillInputs();refresh();});
function createMonthInputs(container,prefix) {
  const fragment=document.createDocumentFragment();
  MONTHS.forEach((month,i)=>{
    const div=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input');
    input.id=prefix+'-'+i;input.type='number';input.required=true;input.min='0';input.max='10000000';input.step='any';
    input.setAttribute('aria-label',month+' '+(prefix==='cons'?'consommation':'production')+' en kWh');
    label.htmlFor=input.id;label.textContent=month;const wrapper=document.createElement('div'),unit=document.createElement('span');wrapper.className='unit-input';unit.className='input-unit';unit.textContent='kWh';unit.setAttribute('aria-hidden','true');wrapper.append(input,unit);div.append(label,wrapper);fragment.append(div);
  });
  container.replaceChildren(fragment);
}
createMonthInputs($('consumption-months'),'cons');
createMonthInputs($('production-months'),'prod');
const formatNumbers=setupNumericInputs(form);
const refreshPreviews=setupInputPreviews();
trackUsage('visit');
function fillInputs() {
  kits.sync(state.catalogId||'custom');$('preservation').checked=state.preservation===true;
  document.querySelectorAll('[name="inverterType"]').forEach(input=>input.checked=input.value===(state.inverterType??'panels'));
  pricing.sync(state.kitCost===null?'':state.kitCost??0,state.pricingMode??'detailed',state.kitIncludes);
  $('studyYears').value=state.studyYears??10;
  state.batteryCount ||= 1;
  $('annual').value=state.annual;
  $('profile').value=state.profile;
  $('replacementMode').value=state.replacementMode;
  $('consumption-mode').value=state.consumptionMode;
  $('production-mode').value=state.productionMode;
  $('batteryEnabled').checked=state.batteryEnabled;
  for(const key of numericFields) $(key).value=state[key];
  for(const key of percentFields) $(key).value=Number((state[key]*100).toFixed(6));
  for(const key of locationFields) $(key).value=state.location[key];
  if(state.location.panelCount===0)$('panelWatts').value='';
  $('city-query').value=state.city?.name||'';
  state.baseConsumption.forEach((value,i)=>$('cons-'+i).value=Number(value.toFixed(2)));
  state.production.forEach((value,i)=>$('prod-'+i).value=Number(value.toFixed(2)));
  formatNumbers();
}
function updateVisibility() {
  const monthly=$('consumption-mode').value==='monthly',pvgis=$('production-mode').value==='pvgis';
  const enabled=$('batteryEnabled').checked;
  $('panelWatts').disabled=$('panelCount').valueAsNumber===0;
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
  $('soc-fields').hidden=!$('preservation').checked;
  $('socMax').setCustomValidity(enabled&&$('preservation').checked&&$('socMin').valueAsNumber>=$('socMax').valueAsNumber?'La charge maximale doit dépasser la charge minimale.':'');
  for(const key of ['socMin','socMax'])$(key).disabled=!enabled||!$('preservation').checked;
  for(const key of ['batteryLifetimeCycles','batteryRate','capacity','efficiency','batteryCost','batteryFade','replacementMode','replacementCost']) $(key).disabled=!enabled;
  $('replacementCost').disabled=!enabled||$('replacementMode').value!=='cycles';
  $('replacement-cost-fields').hidden=$('replacementCost').disabled;
  syncBudgetVisibility(form,state.pricingMode,state.kitIncludes);
  const included=includedComponents(state);
  $('solarCost').disabled=!!included.panels;
  $('accessoriesCost').disabled=!!included.accessories;
  $('batteryCost').disabled=!!included.battery||!enabled;
  $('inverterCost').disabled=!!included.inverter||document.querySelector('[name="inverterType"]:checked').value!=='standalone';
  document.querySelector('#inverterCost').closest('[data-budget-fields]').hidden=!!included.inverter||document.querySelector('[name="inverterType"]:checked').value!=='standalone';
  $('kit-battery').disabled=!enabled||!included.battery;
}
function readInputs() {
  state.preservation=$('preservation').checked;state.degradation=0;state.location.loss=0;
  state.inverterType=document.querySelector('[name="inverterType"]:checked').value;
  state.annual=$('annual').valueAsNumber;
  state.replacementMode=$('replacementMode').value;
  state.profile=$('profile').value;
  state.consumptionMode=$('consumption-mode').value;
  state.productionMode=$('production-mode').value;
  state.batteryEnabled=$('batteryEnabled').checked;
  for(const key of numericFields) if(!$(key).disabled) state[key]=$(key).valueAsNumber;
  for(const key of percentFields) if(!$(key).disabled) state[key]=($(key).dataset.numeric?$(key).valueAsNumber:Number($(key).value))/100;
  for(const key of locationFields) if(!$(key).disabled) state.location[key]=$(key).valueAsNumber;
  if(state.location.panelCount===0){state.location.panelWatts=0;$('panelWatts').value='';}
  state.baseConsumption=state.consumptionMode==='annual'?distributeAnnual(state.annual,state.profile):
    MONTHS.map((_,i)=>$('cons-'+i).valueAsNumber);
  state.consumption=[...state.baseConsumption];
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
  const productionSource=state.productionSource,pvgisAnnual=productionSource?.provider==='PVGIS 5.3'?energy(sum(productionSource.monthly)*(1-state.inverterLoss))+' / an':null;
  $('scenario-summary').innerHTML='<div>'+icon('city')+'<small>Commune</small><strong>'+escapeText(state.city?.name||'Non renseignée')+'</strong></div><div>'+icon('money')+'<small>Investissement total</small><strong>'+euro(costs.total)+'</strong></div><div>'+icon('energy')+'<small>Consommation annuelle</small><strong>'+energy(summary.annualConsumption)+'/an</strong></div><div>'+icon('panels')+'<small>Panneaux solaires</small><strong>'+fmt(summary.peakWatts)+' Wc</strong>'+(pvgisAnnual?'<small>(Production Maximum : '+pvgisAnnual+')</small>':'')+'</div><div>'+icon('battery')+'<small>Stockage brut</small><strong>'+(withBattery?fmt(state.capacity,2)+' kWh':'Sans batterie')+'</strong>'+(withBattery&&state.preservation?'<small>Utilisable : '+fmt(summary.capacity,2)+' kWh</small>':'')+'</div><div>'+summaryUseBar(a.directRate,a.batteryRate)+'<small>Autoconsommation utile</small><strong>'+percent(summary.actualRate)+'</strong><small>Direct '+percent(a.directRate)+' · batterie '+percent(a.batteryRate)+'</small></div>'+(withBattery?'<div>'+icon('battery')+'<small>Durée de vie batterie · épuisement des cycles</small><strong>'+lifetimeLabel(r.batteryLifetimeMonths,state.panelLifetimeYears)+'</strong></div>':'');

  $('battery-health').hidden=!withBattery;$('battery-health').innerHTML=batteryHealthCard(state,r);
  const gross=(t.direct+t.battery)*state.price;
  $('metrics').innerHTML=metric('Investissement total',euro(costs.total),withBattery?'Installation + batterie, TTC':'Installation, TTC')+
    metric('Économies d’électricité / an',euro(gross),'Première année',true)+
    metric('Bilan net à '+horizon+' ans',euro(withBattery?last.combined:last.solar),'Achat et frais inclus');
  $('secondary-metrics').innerHTML=(withBattery?metric('Durée de vie de la batterie — épuisement des cycles',lifetimeLabel(r.batteryLifetimeMonths),'Durée théorique au rythme d’utilisation de la première année, indépendamment de la durée des panneaux. Ne prédit pas une panne.',true):'')+
    metric('Besoins couverts',percent(a.autonomy),energy(a.useful)+' de solaire utile');
  $('monthly-chart').innerHTML=monthlyChart(a.months);
  $('finance-chart').innerHTML=financeChart(r.rows,withBattery,costs.canCompare);
  $('finance-detail').textContent='Survolez une année du graphique pour afficher son bilan et le prix du kWh.';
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
    (withBattery?'<span>Vers la batterie demandé : <strong>'+percent(state.batteryRate)+'</strong> · restitué après pertes : <strong>'+percent(a.batteryRate)+'</strong></span><span><strong>'+fmt(a.cycles,1)+' cycles équivalents/an</strong> · '+fmt(a.cycles/365,2)+'/jour en moyenne</span>':'');
  if(withBattery)$('rate-summary').insertAdjacentHTML('beforeend','<span>Durée estimée avant épuisement des cycles : <strong>'+lifetimeLabel(r.batteryLifetimeMonths,state.panelLifetimeYears)+'</strong></span>');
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
    '. Étude : '+horizon+' ans. Durée des panneaux : '+state.panelLifetimeYears+' ans. Seuil batterie : '+state.batteryLifetimeCycles+' cycles. PVGIS sans forfait de pertes (loss=0). Panneaux : baisse annuelle de '+percent(state.panelFade)+'. Onduleur : pertes de '+percent(state.inverterLoss)+' appliquées aux données PVGIS ; la saisie manuelle est déjà nette de conversion. Pertes de câbles, salissures et ombrages locaux non chiffrées séparément. Aucun revenu du surplus, recharge réseau exclue, abonnement inchangé. Taux d’usage constants pour chaque mois. La capacité sert au calcul des cycles. Si la préservation est activée, le stockage est plafonné à un parcours de la plage de charge par jour ; le taux choisi n’est pas garanti. Pertes aller-retour appliquées une seule fois. Pas de simulation horaire, ni de report saisonnier du stockage. Le modèle de vieillissement batterie réduit sa restitution cible proportionnellement à sa capacité. Le coût de remplacement est enregistré dans son année et l’amortissement est interpolé entre bilans annuels.';
}
function refresh(calculate=false) {
  if(!calculate){result=null;snapshot=null;$('simulation-results').hidden=true;$('simulation-empty').hidden=false;}
  formatNumbers();
  updateVisibility();
  refreshPreviews();
  try {
    const invalid=[...form.querySelectorAll('input,select')].find(el=>!el.disabled&&!el.checkValidity());
    if(invalid) return unavailable('Vérifiez le champ « '+(invalid.labels?.[0]?.textContent||invalid.id)+' » : une valeur valide est nécessaire.');
    readInputs();
    locationMap?.sync(state.location);
    if(state.consumptionMode==='annual') state.baseConsumption.forEach((v,i)=>$('cons-'+i).valueAsNumber=Number(v.toFixed(2)));
    else {state.annual=sum(state.baseConsumption);$('annual').value=Math.round(state.annual);}
    const maxRate=Math.max(0,1-state.directRate);
    $('batteryRate').max=(maxRate*100).toFixed(6);
    if(state.batteryRate>maxRate) {state.batteryRate=maxRate;$('batteryRate').value=maxRate*100;}
    $('directRate-value').textContent=percent(state.directRate);
    $('batteryRate-value').textContent=percent(state.batteryRate);
    $('battery-max').textContent=percent(maxRate)+' maximum';
    $('self-use-diagram').innerHTML=selfUseDiagram(state.directRate,state.batteryRate,state.batteryEnabled);
    const compass=['Nord','Nord-est','Est','Sud-est','Sud','Sud-ouest','Ouest','Nord-ouest','Nord'];
    $('azimuth-value').textContent=compass[Math.round(state.location.azimuth/45)]+' · '+fmt(state.location.azimuth)+'°';
    $('tilt-value').textContent=fmt(state.location.tilt)+'°';
    $('peak-power').textContent=fmt(state.location.panelCount*state.location.panelWatts/1000,2)+' kWc installés';
    $('consumption-total').textContent='Total simulé : '+energy(sum(state.consumption))+'/an';
    const badge=$('source-badge');
    badge.classList.toggle('verified',state.productionMode==='pvgis' && state.productionSource?.key===locationKey(pvgisLocation(state)));
    badge.textContent=state.productionMode==='pvgis'?'Estimation PVGIS':state.manualEdited?'Production saisie':'Données d’exemple';
    $('panel-preview').innerHTML=panelPreview(state.location.tilt,state.location.azimuth);
    $('soc-summary').textContent='Capacité accessible : '+fmt(state.capacity*(state.preservation?(state.socMax-state.socMin)/100:1),2)+' kWh sur '+fmt(state.capacity,2)+' kWh.';
    kits.sync(state.catalogId);
    renderProduction(state);
    $('save-state').textContent=saveState(state)?'':'Sauvegarde locale indisponible';
    if(state.productionMode==='pvgis' && (!state.productionSource || state.productionSource.key!==locationKey(pvgisLocation(state)))) {
      $('production-status').textContent='Cliquez sur « Calculer la production PVGIS » pour ces paramètres.';
      if(calculate) return unavailable('La production doit être calculée pour les paramètres actuels.');
      return true;
    }
    if(state.productionMode==='pvgis')state.production=[...state.productionSource.monthly];
    $('production-status').textContent=state.productionMode==='pvgis'?'':energy(sum(state.production))+' / an';
    $('validation').hidden=true;
    if(!calculate) return true;
    result=simulate(state);snapshot=structuredClone(state);
    $('simulation-results').hidden=false;$('simulation-empty').hidden=true;
    $('validation').hidden=true;$('results-content').hidden=false;
    renderResults();
    return true;
  } catch(error) {unavailable(error.message);}
}
$('finance-chart').addEventListener('pointerdown',event=>event.target.closest('.year-hit')?.focus());
$('finance-chart').addEventListener('pointerover',event=>showFinanceTip(event));
$('finance-chart').addEventListener('focusin',event=>showFinanceTip(event));
function showFinanceTip(event){const hit=event.target.closest('.year-hit');if(hit)$('finance-detail').textContent=hit.getAttribute('aria-label');}
form.addEventListener('submit',event=>event.preventDefault());
form.addEventListener('input',event=>{
  if(event.target.id==='city-query'||event.target.closest('[data-kit-picker]'))return;
  if(event.target.id==='production-mode'&&event.target.value==='manual'&&state.productionMode==='pvgis'&&state.productionSource){
    state.productionSource.monthly.forEach((v,i)=>$('prod-'+i).valueAsNumber=v*(1-state.inverterLoss));state.productionSource=null;
  }
  if(event.target.id.startsWith('prod-')) state.manualEdited=true;
  if(['panelCount','panelWatts','capacity'].includes(event.target.id)){state.catalogId='custom';kits.sync('custom');}
  refresh();
});
form.addEventListener('change',event=>{
  if(event.target.id==='city-query')return;
  const id=event.target.id;
  if(id==='consumption-mode' && event.target.value==='monthly') {
    state.baseConsumption.forEach((v,i)=>$('cons-'+i).value=Number(v.toFixed(2)));
  }
  if(id==='consumption-mode' && event.target.value==='annual') $('annual').value=Math.round(sum(state.baseConsumption));
  refresh();
});
async function updateProduction(){
  refresh();
  if(!validateForm()) return false;
  requestController?.abort();requestController=new AbortController();
  const location=pvgisLocation(state),requestedKey=locationKey(location);
  $('fetch-pvgis').disabled=true;$('fetch-pvgis').textContent='Calcul en cours…';
  $('production-status').textContent='Interrogation de PVGIS… En cas de surcharge, quelques nouvelles tentatives sont automatiques.';
  try {
    const data=await fetchProduction(location,requestController.signal);
    if(locationKey(pvgisLocation(state))!==requestedKey || state.productionMode!=='pvgis') {
      $('production-status').textContent='Les paramètres ont changé. Relancez le calcul.';return;
    }
    state.production=data.monthly;state.productionSource=data;state.manualEdited=true;
    state.productionHistory=recordProduction(state.productionHistory,data,state.city,location);
    data.monthly.forEach((v,i)=>$('prod-'+i).value=Number(v.toFixed(2)));
    $('production-status').textContent='PVGIS : '+energy(sum(data.monthly))+'/an.';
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
  const rows=[['Pingouin Solaire — estimation mensuelle, sans simulation horaire'],
    ['Source',state.productionMode==='pvgis'?'PVGIS 5.3':state.manualEdited?'Saisie manuelle':'EXEMPLE'],
    ['Taux direct demandé',state.directRate],['Part envoyée à la batterie demandée',state.batteryEnabled?state.batteryRate:0],
    ['Mode de prix',state.pricingMode],['Investissement total EUR',investment(state).total],['Capacité accessible kWh',result.firstYear.effectiveCapacity],['Préservation batterie',state.preservation?state.socMin+'–'+state.socMax+' %':'désactivée'],['Rendement batterie',state.efficiency],['Prix kWh EUR',state.price],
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
    if(state.productionMode==='pvgis' && state.productionSource?.key!==locationKey(pvgisLocation(state))){
      if(!await updateProduction()) return;
    }
    if(refresh(true)) {trackUsage('simulation');tabs.reveal($('simulation-results'));$('simulation-results').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}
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

setupCitySearch({onSelect:(city)=>{state.city=city;const {lat,lon}=city;$('lat').value=lat;$('lon').value=lon;$('lat').dispatchEvent(new Event('input',{bubbles:true}));locationMap?.sync({lat,lon},true,13);}});
