import {distributeAnnual,MONTHS,sum} from '../domain/simulation.js';
import {fmt} from './format.js';
import {consumptionPreview,tariffChart} from './input-charts.js';
import {TARIFF_HISTORY,TARIFF_SOURCES,tariffScenario} from '../data/tariffs.js';
export function setupInputPreviews(root=document){
  const $=id=>root.getElementById(id);
  $('energy-history-source').replaceChildren(...TARIFF_SOURCES.map(s=>{const a=root.createElement('a');a.href=s.url;a.textContent=s.label+' · ';a.target='_blank';a.rel='noopener noreferrer';return a;}));
  $('energy-history-table').innerHTML='<caption>Tarif Bleu Base 6 kVA, hors abonnement</caption><thead><tr><th>Année</th><th>€/kWh TTC</th></tr></thead><tbody>'+TARIFF_HISTORY.map(p=>'<tr><th scope="row">'+p.year+'</th><td>'+fmt(p.value,4)+'</td></tr>').join('')+'</tbody>';
  return function refreshPreviews(){
    const monthly=$('consumption-mode').value==='monthly';
    const baseInputs=monthly?MONTHS.map((_,i)=>$('cons-'+i)):[$('annual')];
    const inputs=baseInputs;
    if(inputs.every(el=>el.checkValidity()&&Number.isFinite(el.valueAsNumber))){
      const values=monthly?baseInputs.map(el=>el.valueAsNumber):distributeAnnual($('annual').valueAsNumber,$('profile').value);
      $('consumption-preview').innerHTML=consumptionPreview(values);
      $('consumption-preview-note').textContent=fmt(sum(values))+' kWh/an';
    }else{
      $('consumption-preview').replaceChildren();$('consumption-preview-note').textContent='Renseignez une consommation valide pour afficher l’aperçu.';
    }
    const valid=['price','priceGrowth'].every(id=>$(id).checkValidity()&&Number.isFinite($(id).valueAsNumber));
    const projected=valid?tariffScenario($('price').valueAsNumber,$('priceGrowth').valueAsNumber/100):[];
    $('energy-projection').innerHTML=tariffChart(TARIFF_HISTORY,projected);
    $('energy-projection-note').textContent=projected.length?[1,10,20,30].map(year=>String(2026+year)+' : '+fmt(projected[year-1].value,4)+' €/kWh').join(' · '):'Renseignez un prix et une évolution annuelle valides pour afficher la projection.';
  };
}
