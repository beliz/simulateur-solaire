import {SOURCES,SELF_USE_SCENARIOS} from '../data/evidence.js';
const link=key=>'<a href="'+SOURCES[key].url+'" target="_blank" rel="noopener noreferrer">'+SOURCES[key].label+'</a>';
export function renderEvidence(){
 document.getElementById('self-consumption-evidence').innerHTML=
 '<p><strong>La taille de l’installation change beaucoup le taux.</strong> Une étude du JRC sur 144 foyers allemands estime une autoconsommation directe de 60 à 90 % lorsque la production représente un tiers des besoins annuels, contre 20 à 40 % lorsqu’elle les égale. Ce sont des simulations, pas une moyenne française.</p>'+
 '<p>Dans un autre cas de cette étude, avec une production égale à la moitié des besoins, le taux total passe de 40–60 % sans batterie à 70–85 % avec un stockage de 3 kWh par kWc. Ce stockage est important : ces chiffres ne se transposent pas automatiquement à un petit kit.</p><p>'+link('jrc')+'</p>'+
 '<p><strong>Déplacer vos usages en journée</strong> peut augmenter la part directe : chauffe-eau, lave-linge ou lave-vaisselle, selon vos possibilités. '+link('ademe')+'</p>'+
 '<p>Autoconsommation et autonomie sont différentes : utiliser 70 % de votre production ne signifie pas couvrir 70 % des besoins de la maison.</p>';
 document.getElementById('battery-consumption-evidence').innerHTML=
 '<p>Réglez la part de production <strong>envoyée au stockage</strong> pour être utilisée plus tard. Ce pourcentage porte sur toute la production solaire, pas seulement sur le surplus.</p>'+
 '<p><strong>Point de départ proposé : 30 % en direct + 40 % envoyés à la batterie.</strong> Ce scénario de réglage n’est pas une moyenne mesurée. Adaptez-le à la place disponible dans la batterie, au surplus solaire et à vos besoins du soir.</p>'+
 '<div class="table-wrap"><table><caption>Exemples de réglages à comparer</caption><thead><tr><th>Situation</th><th>Direct</th><th>Vers la batterie</th><th>Total orienté vers le foyer</th></tr></thead><tbody>'+
 SELF_USE_SCENARIOS.map(s=>'<tr><td>'+s.label+'</td><td>'+s.direct+' %</td><td>'+s.battery+' %</td><td>'+(s.direct+s.battery)+' %</td></tr>').join('')+'</tbody></table></div>'+
 '<p>Si la batterie est trop grande par rapport aux panneaux ou aux besoins nocturnes, elle sera rarement entièrement utilisée. HTW Berlin recommande, comme repères de dimensionnement, de rester sous 1,5 kWh de stockage utilisable par kWc et sous 1,5 kWh par 1 000 kWh consommés par an. Ce ne sont pas des limites universelles. '+link('htw')+'</p>';
}
