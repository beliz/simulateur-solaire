import {distributeAnnual,MONTHS,sum} from '../domain/simulation.js';
import {fmt,tariff} from './format.js';
import {consumptionPreview,tariffChart} from './input-charts.js';
import {TARIFF_HISTORY,tariffScenario} from '../data/tariffs.js';
export function setupInputPreviews(root=document){
  const $=id=>root.getElementById(id);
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
    $('energy-projection-note').textContent=projected.length?[1,10,20,30].map(year=>String(2026+year)+' : '+tariff(projected[year-1].value)+' €/kWh').join(' · '):'Renseignez un prix et une évolution annuelle valides pour afficher la projection.';
  };
}
