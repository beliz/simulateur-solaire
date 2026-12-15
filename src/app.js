import {renderResults} from './ui/results.js';
import {setupNumericInputs} from './ui/numeric-inputs.js';
import {renderProduction,recordProduction} from './ui/production-results.js';
import {trackUsage} from './services/usage.js';
import {selfUseDiagram} from './ui/diagrams.js';
import {panelPreview} from './ui/panel-preview.js';
import {setupKits} from './ui/kits.js';
import {investment} from './domain/costs.js';
import {setupPricing,syncBudgetVisibility,includedComponents} from './ui/pricing.js';
import {setupCitySearch} from './ui/city-search.js';
import {setupInputPreviews} from './ui/input-previews.js';
import {setupLocationMap} from './ui/location-map.js';
import {setupTabs} from './ui/tabs.js';
import {simulate,distributeAnnual,MONTHS,sum} from './domain/simulation.js';
import {freshState} from './data/defaults.js';
import {applyPreset} from './data/catalog.js';
import {loadState,saveState} from './services/storage.js';
import {fetchProduction,locationKey,pvgisLocation} from './services/pvgis.js';
import {fmt,energy,percent} from './ui/format.js';

import {renderEvidence,updateGuides} from './ui/evidence.js';
renderEvidence();
const $=id=>document.getElementById(id);
let state=loadState(),result=null,requestController=null,snapshot=null;
const tabs=setupTabs();
const numericFields=['panelLifetimeYears','batteryLifetimeYears','batteryLifetimeCycles','socMin','socMax','price','capacity','solarCost','inverterCost','accessoriesCost','batteryCost'];
const percentFields=['gridReserve','directRate','batteryRate','efficiency','batteryFade','priceGrowth','panelFade','inverterLoss'];
const locationFields=['lat','lon','tilt','azimuth','panelCount','panelWatts'];
const form=$('project-form');
form.querySelectorAll('.help-button').forEach(button=>button.addEventListener('click',()=>{
  const content=$(button.getAttribute('aria-controls')),expanded=button.getAttribute('aria-expanded')==='true';
  button.setAttribute('aria-expanded',String(!expanded));content.hidden=expanded;
}));
for(const button of form.querySelectorAll('[data-duration]')){
  button.addEventListener('click',()=>{
    $('batteryLifetimeYears').value=button.dataset.duration;
    $('batteryLifetimeYears').dispatchEvent(new Event('input',{bubbles:true}));
  });
}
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
  $('preservation').checked=state.preservation===true;
  document.querySelectorAll('[name="inverterType"]').forEach(input=>input.checked=input.value===(state.inverterType??'panels'));
  pricing.sync(state.kitCost===null?'':state.kitCost??0,state.pricingMode??'detailed',state.kitIncludes);
  $('studyYears').value=state.studyYears;
  state.batteryCount ||= 1;
  $('annual').value=state.annual;
  $('profile').value=state.profile;
  $('consumption-mode').value=state.consumptionMode;
  $('production-mode').value=state.productionMode;
  $('batteryEnabled').checked=state.batteryEnabled;
  for(const key of numericFields) $(key).valueAsNumber=state[key];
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
  document.querySelectorAll('.battery-money,.battery-budget').forEach(e=>e.hidden=!enabled);
  for(const id of ['annual','profile']) $(id).disabled=monthly;
  for(let i=0;i<12;i++) {$('cons-'+i).disabled=!monthly;$('prod-'+i).disabled=pvgis;}
  $('soc-fields').hidden=!$('preservation').checked;
  $('socMax').setCustomValidity(enabled&&$('preservation').checked&&$('socMin').valueAsNumber>=$('socMax').valueAsNumber?'La charge maximale doit dépasser la charge minimale.':'');
  for(const key of ['socMin','socMax'])$(key).disabled=!enabled||!$('preservation').checked;
  for(const key of ['batteryLifetimeYears','batteryLifetimeCycles','batteryRate','capacity','efficiency','batteryCost','batteryFade']) $(key).disabled=!enabled;
  syncBudgetVisibility(form,state.pricingMode,state.kitIncludes);
  const included=includedComponents(state);
  $('solarCost').disabled=!!included.panels;
  $('accessoriesCost').disabled=!!included.accessories;
  $('batteryCost').disabled=!!included.battery||!enabled;
  $('inverterCost').disabled=!!included.inverter;
  $('kit-battery').disabled=!enabled||!included.battery;
}
function readInputs() {
  state.preservation=$('preservation').checked;state.degradation=0;state.location.loss=0;
  state.inverterType=document.querySelector('[name="inverterType"]:checked').value;
  state.annual=$('annual').valueAsNumber;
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
function refresh(calculate=false) {
  if(!calculate){result=null;snapshot=null;$('simulation-results').hidden=true;$('simulation-empty').hidden=false;}
  $('direct-guide').textContent='';
  $('storage-guide').textContent='';
  formatNumbers();
  if(!$('batteryEnabled').checked&&document.querySelector('[name="inverterType"]:checked').value==='battery'){
    document.querySelector('[name="inverterType"][value="panels"]').checked=true;
  }
  updateVisibility();
  for(const button of form.querySelectorAll('[data-duration]')){
    button.setAttribute('aria-pressed',String(Number(button.dataset.duration)===$('batteryLifetimeYears').valueAsNumber));
  }
  refreshPreviews();
  try {
    const invalid=[...form.querySelectorAll('input,select')].find(el=>!el.disabled&&!el.checkValidity());
    // Le récapitulatif reste visible pendant la saisie, même si un autre champ est incomplet.
    const preview={...state,location:{...state.location},batteryEnabled:$('batteryEnabled').checked,
      inverterType:document.querySelector('[name="inverterType"]:checked').value};
    for(const key of ['panelCount','panelWatts'])preview.location[key]=$(key).valueAsNumber||0;
    for(const key of ['capacity','inverterCost','batteryCost','solarCost','accessoriesCost']){
      preview[key]=Math.max(0,$(key).valueAsNumber||0);
    }
    kits.sync(preview);
    if(invalid) return unavailable('Vérifiez le champ « '+(invalid.labels?.[0]?.textContent||invalid.id)+' » : une valeur valide est nécessaire.');
    readInputs();
    locationMap?.sync(state.location);
    if(state.consumptionMode==='annual') state.baseConsumption.forEach((v,i)=>$('cons-'+i).valueAsNumber=Number(v.toFixed(2)));
    else {state.annual=sum(state.baseConsumption);$('annual').value=Math.round(state.annual);}
    const maxRate=(100-Math.round(state.directRate*100))/100;
    $('batteryRate').max=Math.round(maxRate*100);
    if(state.batteryRate>maxRate) {state.batteryRate=maxRate;$('batteryRate').value=Math.round(maxRate*100);}
    $('gridReserve-value').textContent=percent(state.gridReserve);
    $('directRate-value').textContent=percent(state.directRate);
    $('batteryRate-value').textContent=percent(state.batteryRate);
    $('battery-max').textContent=percent(maxRate)+' maximum';
    $('self-use-diagram').innerHTML=selfUseDiagram(state.directRate,state.batteryRate,state.batteryEnabled);
    const compass=['Nord','Nord-est','Est','Sud-est','Sud','Sud-ouest','Ouest','Nord-ouest','Nord'];
    $('azimuth-value').textContent=compass[Math.round(state.location.azimuth/45)]+' · '+fmt(state.location.azimuth)+'°';
    $('tilt-value').textContent=fmt(state.location.tilt)+'°';
    $('peak-power').textContent=fmt(state.location.panelCount*state.location.panelWatts/1000,2)+' kWc installés';
    $('consumption-total').textContent='Total simulé : '+energy(sum(state.consumption))+'/an';
    updateGuides(state);
    $('panel-preview').innerHTML=panelPreview(state.location.tilt,state.location.azimuth);
    $('soc-summary').textContent='Capacité accessible : '+fmt(state.capacity*(state.preservation?(state.socMax-state.socMin)/100:1),2)+' kWh sur '+fmt(state.capacity,2)+' kWh.';
    renderProduction(state);
    $('save-state').textContent=saveState(state)?'':'Sauvegarde locale indisponible';
    if(state.productionMode==='pvgis' && (!state.productionSource || state.productionSource.key!==locationKey(pvgisLocation(state)))) {
      $('production-status').textContent='';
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
    renderResults(state,result);
    return true;
  } catch(error) {unavailable(error.message);}
}
$('finance-chart').addEventListener('pointerdown',event=>event.target.closest('.year-hit')?.focus());
$('finance-chart').addEventListener('pointerover',event=>showFinanceTip(event));
$('finance-chart').addEventListener('focusin',event=>showFinanceTip(event));
$('finance-chart').addEventListener('pointerleave',()=>{
  if($('finance-chart').contains(document.activeElement))return;
  const detail=$('finance-detail');detail.textContent=detail.dataset.summary;
});
function showFinanceTip(event){const hit=event.target.closest('.year-hit');if(hit)$('finance-detail').textContent=hit.getAttribute('aria-label');}
form.addEventListener('submit',event=>event.preventDefault());
form.addEventListener('input',event=>{
  if(event.target.id==='city-query'||event.target.closest('[data-kit-picker]'))return;
  if(event.target.id==='production-mode'&&event.target.value==='manual'&&state.productionMode==='pvgis'&&state.productionSource){
    state.productionSource.monthly.forEach((v,i)=>$('prod-'+i).valueAsNumber=v*(1-state.inverterLoss));state.productionSource=null;
  }
  if(event.target.id.startsWith('prod-')) state.manualEdited=true;
  if(event.target.name==='inverterType'&&event.target.value==='battery')$('batteryEnabled').checked=true;
  if(['panelCount','panelWatts','capacity'].includes(event.target.id)){state.catalogId='custom';}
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
  $('production-status').textContent='';
  try {
    const data=await fetchProduction(location,requestController.signal);
    if(locationKey(pvgisLocation(state))!==requestedKey || state.productionMode!=='pvgis') {
      $('production-status').textContent='Les paramètres ont changé. Relancez le calcul.';return;
    }
    state.production=data.monthly;state.productionSource=data;state.manualEdited=true;
    state.productionHistory=recordProduction(state.productionHistory,data,state.city,location);
    data.monthly.forEach((v,i)=>$('prod-'+i).value=Number(v.toFixed(2)));
    $('production-status').textContent='';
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
  const rows=[['Comme un pingouin au soleil — estimation mensuelle, sans simulation horaire'],
    ['Source',state.productionMode==='pvgis'?'PVGIS 5.3':state.manualEdited?'Saisie manuelle':'EXEMPLE'],
    ['Taux direct demandé',state.directRate],['Part envoyée à la batterie demandée',state.batteryEnabled?state.batteryRate:0],
    ['Part minimale achetée au réseau (%)',Math.round(state.gridReserve*100)],
    ['Achats supplémentaires liés à la marge (kWh, première année)',result.firstYear.totals.gridAdjustment.toFixed(2).replace('.',',')],
    ['Durée d’étude (ans)',result.studyYears],
    ...(result.firstBattery?[
      ['Durée de fonctionnement batterie (ans)',result.firstBattery.elapsedYears],
      ['Capacité finale de la batterie (kWh)',result.firstBattery.capacity.toFixed(2).replace('.',',')],
      ['Cycles estimés sur cette durée',Math.round(result.firstBattery.cycles)],['Cycles constructeur',state.batteryLifetimeCycles]]:[]),
    ['Mode de prix',state.pricingMode],['Investissement total EUR',investment(state).total],['Capacité accessible kWh',result.firstYear.effectiveCapacity],['Préservation batterie',state.preservation?state.socMin+'–'+state.socMax+' %':'désactivée'],['Rendement batterie',state.efficiency],['Prix kWh EUR',state.price],
    ['Mois','Consommation kWh','Production kWh','Direct kWh','Batterie utile kWh','Charge kWh','Pertes kWh','Surplus kWh','Réseau kWh'],
    ...result.firstYear.months.map((m,i)=>[MONTHS[i],...['consumption','production','direct','battery','charge','losses','unused','grid'].map(k=>m[k].toFixed(2).replace('.',','))]),
    [],['Année','Économie directe EUR','Économie batterie EUR','Cumul panneaux EUR','Cumul avec batterie EUR'],
    ...result.rows.map(r=>[r.year,...['solarSaving','batterySaving','solar','combined'].map(k=>(!investment(state).canCompare&&k==='solar'?'':r[k].toFixed(2).replace('.',',')))])];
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
      if(!await updateProduction()){
        $('validation').hidden=false;
        $('validation').textContent=$('production-status').textContent||'Vérifiez les paramètres de production.';
        return;
      }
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
$('studyYears').addEventListener('change',()=>{state.studyYears=$('studyYears').value==='auto'?'auto':Number($('studyYears').value);$('pdf-status').textContent='';refresh(true);});
fillInputs();refresh();

locationMap=setupLocationMap({container:$('location-map'),status:$('map-status'),latInput:$('lat'),lonInput:$('lon'),centerButton:$('center-location')});

setupCitySearch({onSelect:(city)=>{state.city=city;const {lat,lon}=city;$('lat').value=lat;$('lon').value=lon;$('lat').dispatchEvent(new Event('input',{bubbles:true}));locationMap?.sync({lat,lon},true,13);}});
