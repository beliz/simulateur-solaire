import {automaticYears} from '../domain/battery-health.js';
import {yearLabel} from '../domain/lifetime.js';
import {investment} from '../domain/costs.js';
import {reportSummary,outcome} from '../domain/report.js';
import {MONTHS,sum} from '../domain/simulation.js';
import {batteryHealthCard} from './battery-health.js';
import {icon,summaryUseBar} from './diagrams.js';
import {escapeText} from './production-results.js';
import {colors,monthlyChart,financeChart} from './charts.js';
import {fmt,euro,energy,percent,payback} from './format.js';

const $=id=>document.getElementById(id);
function metric(label,value,detail,featured=false) {
  return '<div class="metric'+(featured?' featured':'')+'"><div class="metric-label">'+label+'</div><strong>'+value+'</strong><small>'+detail+'</small></div>';
}
export function renderResults(state,result) {
  const r=result,a=r.firstYear,t=a.totals,last=r.rows.at(-1),withBattery=state.batteryEnabled;
  const summary=reportSummary(state,result),horizon=r.studyYears,costs=investment(state);
  $('finance-title').textContent='Rentabilité sur '+yearLabel(horizon);$('horizon-unit').textContent=yearLabel(horizon);
  $('studyYears').querySelector('[value="auto"]').textContent='Auto · '+yearLabel(automaticYears(state));
  const productionSource=state.productionMode==='pvgis'?state.productionSource:null,pvgisAnnual=productionSource?.provider==='PVGIS 5.3'?energy(sum(productionSource.monthly)*(1-state.inverterLoss))+' / an':null;
  $('scenario-summary').innerHTML='<div>'+icon('city')+'<small>Commune</small><strong>'+escapeText(state.city?.name||'Non renseignée')+'</strong></div><div>'+icon('money')+'<small>Investissement total</small><strong>'+euro(costs.total)+'</strong></div><div>'+icon('energy')+'<small>Consommation annuelle</small><strong>'+energy(summary.annualConsumption)+'/an</strong></div><div>'+icon('panels')+'<small>Panneaux solaires</small><strong>'+fmt(summary.peakWatts)+' Wc</strong>'+(pvgisAnnual?'<small>(Production Max : '+pvgisAnnual+')</small>':'')+'</div><div>'+icon('battery')+'<small>Stockage brut</small><strong>'+(withBattery?fmt(state.capacity,2)+' kWh':'Sans batterie')+'</strong>'+(withBattery&&state.preservation?'<small>Utilisable : '+fmt(summary.capacity,2)+' kWh</small>':'')+'</div><div>'+summaryUseBar(a.directRate,a.batteryRate)+'<small>Autoconsommation utile</small><strong>'+percent(summary.actualRate)+'</strong><small>Direct '+percent(a.directRate)+' · restitué par la batterie '+percent(a.batteryRate)+'</small></div>';
  $('battery-health').hidden=!withBattery;$('battery-health').innerHTML=batteryHealthCard(state,r);
  const gross=(t.direct+t.battery)*state.price;
  const net=last.combined;
  $('outcome').textContent=outcome(state,r);
  $('metrics').innerHTML=metric('Investissement total',euro(costs.total),'Installation tout inclus')+
    metric('Économies d’électricité / an',euro(gross),'Première année')+
    metric('Bilan net à '+yearLabel(horizon),euro(net),'Achat et frais inclus',net>=0);
  $('monthly-limit').textContent='Part minimale du réseau : '+percent(state.gridReserve??0)+' des besoins mensuels';
  $('monthly-chart').innerHTML=monthlyChart(a.months);
  $('finance-chart').innerHTML=financeChart(r.rows);
  const detail=$('finance-detail');
  detail.dataset.summary='Amortissement estimé · '+payback(r.payback.combined,horizon);
  detail.textContent=detail.dataset.summary;
  document.querySelectorAll('.battery-legend').forEach(e=>e.hidden=!withBattery);
  const portions=[['Direct',t.direct,colors.direct],...(withBattery?[['Vers la batterie',t.charge,colors.battery]]:[]),['Surplus non valorisé',t.unused,'#e2e8ec']];
  let offset=0;
  const bars=portions.map(([,value,color])=>{
    const width=t.production?value/t.production*100:0;
    const rect='<rect x="'+offset+'" y="0" width="'+width+'" height="10" fill="'+color+'"/>';
    offset+=width;return rect;
  }).join('');
  $('energy-split').innerHTML='<svg viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="Répartition de la production solaire">'+bars+'</svg><div class="split-labels">'+
    portions.map(([label,value],i)=>'<div><small>'+label+'</small><strong>'+energy(value)+'</strong>'+
      (i===portions.length-1?'<p class="chart-note">Cette part non valorisée peut être réduite en augmentant votre taux d’autoconsommation.</p>':'')+'</div>').join('')+'</div>';
  $('monthly-table').innerHTML='<caption>Bilan énergétique de la première année · kWh</caption><thead><tr><th scope="col">Mois</th>'+['Consommation','Production','Direct','Via batterie','Charge batterie','Pertes','Surplus','Réseau public'].map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+
    a.months.map((m,i)=>'<tr><th scope="row">'+MONTHS[i]+'</th>'+['consumption','production','direct','battery','charge','losses','unused','grid'].map(k=>'<td>'+fmt(m[k],1)+'</td>').join('')+'</tr>').join('')+
    '<tr><th scope="row">Total</th>'+['consumption','production','direct','battery','charge','losses','unused','grid'].map(k=>'<td>'+fmt(t[k],1)+'</td>').join('')+'</tr></tbody>';
  $('finance-table').innerHTML='<caption>Bilan financier · €</caption><thead><tr><th>Année</th><th>Économies</th><th>Bilan cumulé</th></tr></thead><tbody>'+
    r.rows.map(row=>'<tr><th>'+row.year+'</th><td>'+fmt(row.solarSaving+row.batterySaving,1)+'</td><td>'+fmt(row.combined,1)+'</td></tr>').join('')+'</tbody>';
  const source=state.productionSource?.provider==='Sans panneaux'?'Sans panneaux':state.productionMode==='pvgis'?'PVGIS 5.3, relevé le '+new Date(state.productionSource.retrievedAt).toLocaleDateString('fr-FR'):
    state.manualEdited?'Production mensuelle saisie manuellement':'Production illustrative : remplacez les valeurs avant toute décision';
  const lines=[
    source,
    'Production annuelle · '+energy(t.production)+'   /   Consommation · '+energy(t.consumption),
    'Prix du kWh · '+fmt(state.price,4)+' €   /   Évolution annuelle · '+percent(state.priceGrowth),
    'Durée de l’étude · '+yearLabel(horizon)+'   /   Durée des panneaux · '+state.panelLifetimeYears+' ans',
    'Baisse annuelle de production · '+percent(state.panelFade)+(state.productionMode==='pvgis'?'   /   Pertes de l’onduleur · '+percent(state.inverterLoss):''),
    ...(withBattery?['Batterie · '+fmt(state.batteryLifetimeCycles)+' cycles   /   Rendement · '+percent(state.efficiency),'Baisse annuelle de capacité · '+percent(state.batteryFade)]:[]),
    ...r.notices
  ];
  $('assumptions').replaceChildren(...lines.map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));
}
