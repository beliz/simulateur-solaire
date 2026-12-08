import {withVehicle,evAnnual} from '../domain/consumption.js';
import {distributeAnnual,MONTHS,sum} from '../domain/simulation.js';
import {fmt} from './format.js';
import {consumptionPreview,energyLineChart,priceProjection,historyPeriods} from './input-charts.js';
import {ELECTRICITY_HISTORY} from '../data/electricity-history.js';
export function setupInputPreviews(root=document){
  const $=id=>root.getElementById(id),history=ELECTRICITY_HISTORY;
  $('energy-history').innerHTML=energyLineChart(history.points.map(p=>({year:p.year,value:p.index})));
  $('history-periods').innerHTML=historyPeriods(history.points.map(p=>({year:p.year,value:p.index}))).map(p=>'<div><span>'+p.from+'–'+p.to+'</span><strong>'+(p.change>0?'+':'')+fmt(p.change,1)+' %</strong><small>sur '+p.years+' ans</small></div>').join('');
  const source=root.createElement('a');source.href=history.url;source.target='_blank';source.rel='noopener noreferrer';source.textContent=history.source+' · '+history.points[0].year+'–'+history.points.at(-1).year;
  $('energy-history-source').replaceChildren(source,root.createTextNode(' · Données récupérées le 08/12/2026. Années complètes ; 2026 n’est pas encore incluse.'));
  $('energy-history-table').innerHTML='<caption>Indice annuel des prix de l’électricité en France, base 2015 = 100</caption><thead><tr><th>Année</th><th>Indice</th></tr></thead><tbody>'+history.points.map(p=>'<tr><th scope="row">'+p.year+'</th><td>'+fmt(p.index,2)+'</td></tr>').join('')+'</tbody>';
  return function refreshPreviews(){
    const monthly=$('consumption-mode').value==='monthly';
    const baseInputs=monthly?MONTHS.map((_,i)=>$('cons-'+i)):[$('annual')];
    const ev={evMode:$('evMode').value,...Object.fromEntries(['evKm','evEfficiency','evHomeShare'].map(k=>[k,$(k).valueAsNumber]))};
    const inputs=[...baseInputs,...(ev.evMode==='additional'?['evKm','evEfficiency','evHomeShare'].map(k=>$(k)):[])];
    if(inputs.every(el=>el.checkValidity()&&Number.isFinite(el.valueAsNumber))){
      const values=withVehicle(monthly?baseInputs.map(el=>el.valueAsNumber):distributeAnnual($('annual').valueAsNumber,$('profile').value),ev);
      $('consumption-preview').innerHTML=consumptionPreview(values);
      $('consumption-preview-note').textContent=fmt(sum(values))+' kWh/an'+(ev.evMode==='additional'?' (dont '+fmt(evAnnual(ev))+' kWh de recharge ajoutés)':'')+' · '+(monthly?'Vos 12 valeurs mensuelles.':'Répartition indicative selon le profil choisi, pas une mesure de vos usages.');
    }else{
      $('consumption-preview').replaceChildren();$('consumption-preview-note').textContent='Renseignez une consommation valide pour afficher l’aperçu.';
    }
    const valid=['price','priceGrowth'].every(id=>$(id).checkValidity()&&Number.isFinite($(id).valueAsNumber));
    const projected=valid?priceProjection($('price').valueAsNumber,$('priceGrowth').valueAsNumber/100):[];
    $('energy-projection').innerHTML=energyLineChart(projected,{projection:true});
    $('energy-projection-note').textContent=projected.length?[1,10,20,30].map(year=>'Année '+year+' : '+fmt(projected[year-1].value,4)+' €/kWh').join(' · '):'Renseignez un prix et une évolution annuelle valides pour afficher la projection.';
  };
}
