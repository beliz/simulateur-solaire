import {batteryHealth,capacityMilestones} from '../domain/battery-health.js';
import {fmt,percent} from './format.js';
import {yearLabel} from '../domain/lifetime.js';
import {SOURCES} from '../data/evidence.js';
export function batteryHealthCard(config,result){
 if(!config.batteryEnabled)return '';
 const life=result.firstBattery,years=capacityMilestones(life.elapsedYears),a=result.firstYear;
 return '<h3>Capacité et utilisation de la batterie</h3><div class="battery-health-stats"><div><small>Cycles équivalents · première année</small><strong>'+fmt(a.cycles,1)+' / an</strong><span>'+fmt(a.cycles/365,2)+' par jour en moyenne</span></div><div><small>Cycles estimés sur '+yearLabel(life.elapsedYears)+'</small><strong>'+fmt(life.cycles)+' cycles</strong><span>Repère constructeur · '+fmt(config.batteryLifetimeCycles)+' cycles</span></div><div><small>Durée de vie retenue</small><strong>'+yearLabel(life.elapsedYears)+'</strong><span>'+fmt(life.capacity,2)+' kWh en fin de période</span></div></div>'+
 '<div class="table-wrap"><table><thead><tr><th>Temps écoulé</th><th>Capacité restante</th><th>Capacité totale</th>'+(config.preservation?'<th>Accessible avec préservation</th>':'')+'</tr></thead><tbody>'+
 years.map(year=>{const h=batteryHealth(config,year);return '<tr><th scope="row">'+(year?yearLabel(year):'Au départ')+'</th><td><span class="capacity-track"><span style="width:'+100*h.remaining+'%"></span></span>'+percent(h.remaining)+'</td><td>'+fmt(h.capacity,2)+' kWh</td>'+(config.preservation?'<td>'+fmt(h.usable,2)+' kWh</td>':'')+'</tr>';}).join('')+'</tbody></table></div>'+
 '<p class="info-note">HTW Berlin observe généralement 150 à 300 cycles complets équivalents/an selon le dimensionnement et les usages. <a href="'+SOURCES.ageing.url+'" target="_blank" rel="noopener noreferrer">Source HTW Berlin, 2026</a>.</p>';
}
