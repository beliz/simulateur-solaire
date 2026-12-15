import {SOURCES,SELF_USE_SCENARIOS} from '../data/evidence.js';
import {fmt,energy,percent} from './format.js';
import {sum} from '../domain/simulation.js';
import {locationKey,pvgisLocation} from '../services/pvgis.js';

const link=key=>'<a href="'+SOURCES[key].url+'" target="_blank" rel="noopener noreferrer">'+SOURCES[key].label+'</a>';

// Midpoints of the three JRC examples, interpolated between observations.
// Outside that range, retain the nearest anchor and enforce the household demand cap.
export function directGuide(demand,production){
 if(!(production>0 && demand>0))return null;
 const ratio=production/demand;
 let estimate=0.75;
 if(ratio>=1) estimate=0.30;
 else if(ratio>0.5) estimate=0.50-0.4*(ratio-0.5);
 else if(ratio>1/3) estimate=0.75-1.5*(ratio-1/3);
 return {ratio,rate:Math.min(Math.round(100*estimate),Math.floor(100*demand/production))};
}

export function updateGuides(state){
 const demand=sum(state.consumption),pv=state.productionMode==='pvgis';
 const ready=!pv||state.productionSource?.key===locationKey(pvgisLocation(state));
 const production=ready?(pv?sum(state.productionSource.monthly)*(1-state.inverterLoss):sum(state.production)):0;
 const guide=directGuide(demand,production);
 const kw=state.location.panelCount*state.location.panelWatts/1000;
 document.getElementById('storage-guide').textContent=kw>0&&demand>0?
  'Pour votre installation ('+fmt(kw*1000)+' Wc de panneaux et '+fmt(demand)+' kWh de consommation annuelle), cela donne un plafond indicatif de '+fmt(Math.min(kw,demand/1000)*1.5,2)+' kWh utilisables.':'';
 document.getElementById('direct-guide').textContent=!ready?'Calculez la production dans « Mes panneaux » pour obtenir votre repère.':
  !guide?'Renseignez une consommation et une production positives pour obtenir un repère.':
  (pv||state.manualEdited?'Dans votre cas':'Avec la production d’exemple')+', pour '+energy(demand)+' de besoins annuels, vos '+energy(production)+' de production représentent '+percent(guide.ratio)+' de vos besoins. Vous pouvez commencer avec '+guide.rate+' % d’autoconsommation directe.';
}
export function renderEvidence(){
 document.getElementById('self-consumption-evidence').innerHTML=`
 <p><strong id="direct-guide" aria-live="polite"></strong></p>
 <p>Plus vous consommez pendant les heures de soleil, plus cette part augmente. Essayez de programmer le chauffe-eau ou le lave-linge à ces heures.</p>
 <div class="table-wrap"><table><caption>Exemples d’autoconsommation directe</caption>
 <thead><tr><th>Consommation du foyer</th><th>Production théorique des panneaux</th><th>Part des besoins</th><th>Autoconsommation réaliste</th></tr></thead>
 <tbody><tr><th>6 000 kWh</th><td>2 000 kWh</td><td>Un tiers</td><td>60 à 90 %</td></tr>
 <tr><th>6 000 kWh</th><td>3 000 kWh</td><td>La moitié</td><td>40 à 60 %</td></tr>
 <tr><th>6 000 kWh</th><td>6 000 kWh</td><td>La totalité</td><td>20 à 40 %</td></tr></tbody></table></div>
 <p>Ces fourchettes viennent de simulations sur 144 foyers allemands.</p>
 <p>${link('jrc')} · ${link('ademe')}</p>`;
 document.getElementById('battery-consumption-evidence').innerHTML=`
 <p>Choisissez la part de toute la production qui ira dans la batterie. Elle dépend du surplus en journée, de la place disponible et de vos besoins le soir.</p>
 <div class="table-wrap"><table><caption>Trois réglages à essayer</caption><thead><tr><th>Situation</th><th>Direct</th><th>Vers la batterie</th><th>Total</th></tr></thead><tbody>
 ${SELF_USE_SCENARIOS.map(s=>'<tr><th>'+s.label+'</th><td>'+s.direct+' %</td><td>'+s.battery+' %</td><td>'+(s.direct+s.battery)+' %</td></tr>').join('')}</tbody></table></div>
 <p>Avec une production égale à la moitié des besoins, le JRC estime que le stockage peut porter l’autoconsommation de 40–60 % à 70–85 %. Cette simulation utilise une grande batterie de 3 kWh par kWc.</p>
 <p>${link('jrc')} · ${link('htw')}</p>`;
}
