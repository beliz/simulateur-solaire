import {SOURCES,HESPUL_EXAMPLES} from '../data/evidence.js';
const link=key=>'<a href="'+SOURCES[key].url+'" target="_blank" rel="noopener noreferrer">'+SOURCES[key].label+'</a>';
export function renderEvidence(){
  document.getElementById('self-consumption-evidence').innerHTML=
    '<p><strong>Sans optimisation ni batterie :</strong> EDF solutions solaires donne un ordre de grandeur de 30 à 40 %. C’est un repère commercial, pas une moyenne nationale mesurée. '+link('edf')+'.</p>'+
    '<p><strong>Avec optimisation, sans batterie :</strong> décaler le chauffe-eau, la recharge du véhicule ou les appareils en journée peut augmenter le taux. L’ADEME recommande ces usages flexibles, sans donner de gain universel en points. '+link('ademe')+'.</p>'+
    '<p>Le dimensionnement compte beaucoup. Exemples simulés publiés par Hespul avec AutoCalSol : les usages de jour et d’été se situent plutôt en haut des fourchettes, ceux de nuit et d’hiver plutôt en bas.</p>'+
    '<div class="table-wrap"><table><caption>Exemples de taux d’autoconsommation</caption><thead><tr><th>Consommation / an</th><th>3 kWc</th><th>6 kWc</th></tr></thead><tbody>'+
    HESPUL_EXAMPLES.map(v=>'<tr><td>'+v.consumption+' kWh</td><td>'+v.at3+'</td><td>'+v.at6+'</td></tr>').join('')+'</tbody></table></div><p>'+link('hespul')+'. Ces simulations ne mesurent pas un gain avant/après optimisation chez un même foyer.</p>'+
    '<p><strong>Avec batterie :</strong> EDF évoque 70 à 80 % au total pour un système adapté. Repère commercial conditionnel, ni garantie ni prévision déduite de votre capacité. Le périmètre des pertes peut différer de notre taux utile. Avec 30 % en direct, tester 70 % au total signifie régler la batterie à <strong>40 % supplémentaires</strong>. '+link('edf')+'.</p>'+
    '<p><strong>Autoconsommation ≠ autonomie.</strong> Utiliser 70 % de sa production ne signifie pas couvrir 70 % des besoins du logement. Les deux résultats sont affichés séparément.</p>';
  document.getElementById('degradation-evidence').innerHTML=
    '<h4>Repères — vieillissement des panneaux</h4>'+
    '<p>0,5 %/an signifie environ 95 % de puissance restante après 10 ans et 86 % après 30 ans révolus, à conditions identiques. La première année est la référence du calcul.</p>'+
    '<p>Une revue d’environ 2 000 mesures publiées rapporte une médiane de 0,5 %/an. C’est un repère historique international, pas une garantie pour votre panneau : adaptez-le à sa documentation. '+link('nrel')+'.</p>'+
    '<p>Le ministère indique une durée estimée de 25 à 30 ans pour les modules cristallins ; ce n’est pas une échéance de panne. '+link('lifetime')+'.</p>';
}
