import {batteryHealth,capacityMilestones} from '../domain/battery-health.js';
import {fmt,energy,percent} from './format.js';
import {yearLabel} from '../domain/lifetime.js';
import {SOURCES} from '../data/evidence.js';
export function batteryHealthCard(config,result){
 if(!config.batteryEnabled)return '';
 const life=result.firstBattery,years=capacityMilestones(life.elapsedYears),a=result.firstYear;
 return '<h3>Capacité et utilisation de la batterie</h3><div class="battery-health-stats"><div><small>Cycles équivalents · première année</small><strong>'+fmt(a.cycles,1)+' / an</strong><span>'+fmt(a.cycles/365,2)+' par jour en moyenne</span></div><div><small>Cycles estimés sur '+yearLabel(life.elapsedYears)+'</small><strong>'+fmt(life.cycles)+' cycles</strong><span>Repère constructeur · '+fmt(config.batteryLifetimeCycles)+' cycles</span></div><div><small>Pertes du stockage · première année</small><strong>'+energy(a.totals.losses)+'</strong><span>'+energy(a.totals.charge)+' envoyés → '+energy(a.totals.battery)+' restitués</span></div></div>'+
 '<p class="hint">Batterie initiale, sans remplacement : baisse de '+percent(config.batteryFade)+' par an. Cette projection de capacité ne signifie pas que la batterie fonctionnera pendant toute cette durée.</p>'+
 '<div class="table-wrap"><table><thead><tr><th>Temps écoulé</th><th>Capacité restante</th><th>Capacité totale</th>'+(config.preservation?'<th>Accessible avec préservation</th>':'')+'</tr></thead><tbody>'+
 years.map(year=>{const h=batteryHealth(config,year);return '<tr><th scope="row">'+(year?yearLabel(year):'Au départ')+'</th><td><span class="capacity-track"><span style="width:'+100*h.remaining+'%"></span></span>'+percent(h.remaining)+'</td><td>'+fmt(h.capacity,2)+' kWh</td>'+(config.preservation?'<td>'+fmt(h.usable,2)+' kWh</td>':'')+'</tr>';}).join('')+'</tbody></table></div>'+
 '<p class="hint">HTW Berlin cite 150 à 300 cycles complets équivalents/an selon le dimensionnement et les usages. Ce repère ne remplace pas le calcul de votre installation. <a href="'+SOURCES.ageing.url+'" target="_blank" rel="noopener noreferrer">Source HTW Berlin, 2026</a>.</p>';
}
