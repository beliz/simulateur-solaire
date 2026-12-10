import {fmt,energy} from './format.js';
import {locationKey,pvgisLocation} from '../services/pvgis.js';
const months=['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'];
export const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const valid=e=>e&&Array.isArray(e.monthly)&&e.monthly.length===12&&e.monthly.every(n=>Number.isFinite(n)&&n>=0)&&Number.isFinite(e.tilt)&&Number.isFinite(e.azimuth);
export function recordProduction(history,data,city,location){
 const entry={monthly:[...data.monthly],city:data.city?.name||city?.name||'Commune non sélectionnée',code:data.city?.code||city?.code||'',tilt:location.tilt,azimuth:location.azimuth,power:location.panelCount*location.panelWatts/1000,loss:location.loss,runAt:new Date().toISOString(),key:data.key};
 return [entry,...(Array.isArray(history)?history.filter(valid):[])].slice(0,12);
}
export function productionBars(values,max=Math.max(1,...values),mini=false){
 const w=600,h=mini?110:220,bottom=h-24,top=mini?5:24,dx=46;
 let svg='';
 for(let i=0;i<12;i++){
  const x=24+i*dx,height=values[i]/max*(bottom-top),y=bottom-height;
  svg+='<rect x="'+x+'" y="'+y+'" width="29" height="'+height+'" rx="3" fill="#19766b"><title>'+months[i]+' : '+fmt(values[i],1)+' kWh</title></rect><text x="'+(x+14)+'" y="'+(h-6)+'" text-anchor="middle" font-size="12" fill="#3c544c">'+months[i]+'</text>';
  if(!mini)svg+='<text x="'+(x+14)+'" y="'+(y-5)+'" text-anchor="middle" font-size="11" fill="#3c544c">'+fmt(values[i])+'</text>';
 }
 return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Production mensuelle en kWh : '+values.map((n,i)=>months[i]+' '+fmt(n)).join(', ')+'">'+svg+'</svg>';
}
export function renderProduction(state,root=document){
 const host=root.getElementById('production-result'),historyHost=root.getElementById('production-history');
 const history=(state.productionHistory||[]).filter(valid).slice(0,12).map(e=>({...e,monthly:e.monthly.map(n=>n*(1-(state.inverterLoss??0)))})),data=state.productionSource;
 const max=Math.max(1,...history.flatMap(e=>e.monthly),...(data?.monthly||[]).map(n=>n*(1-(state.inverterLoss??0))));
 if(!data){host.hidden=true;}else{
  const usable=data.monthly.map(n=>n*(1-(state.inverterLoss??0)));
  const p=data.parameters||state.location,city=data.city?.name||history[0]?.city||state.city?.name||'Commune non sélectionnée';
  const stale=data.key!==locationKey(pvgisLocation(state));
  host.hidden=false;host.innerHTML='<div class="production-card-heading"><span>'+escapeText(city)+'</span><strong>'+energy(usable.reduce((a,b)=>a+b,0))+' / an</strong></div><p>Orientation : <strong>'+fmt(p.azimuth)+'°</strong> · Inclinaison : <strong>'+fmt(p.tilt)+'°</strong> · '+fmt(p.panelCount*p.panelWatts/1000,2)+' kWc</p><p class="hint">'+(stale?'Paramètres modifiés : ce résultat correspond au dernier calcul.':'Centre de la commune · première année, après pertes d’onduleur.')+'</p>'+productionBars(usable,max);
 }
 const past=history.slice(data?1:0);
 historyHost.hidden=!past.length;
 historyHost.innerHTML=past.length?'<h3>Calculs précédents</h3><p>Tous les graphiques utilisent le même réglage actuel de pertes d’onduleur et la même échelle.</p><div class="table-wrap"><table><thead><tr><th>Commune et réglages</th><th>Production annuelle</th><th>Répartition mensuelle</th></tr></thead><tbody>'+past.map(e=>'<tr><td>'+escapeText(e.city)+'<br>'+fmt(e.azimuth)+'° · inclinaison '+fmt(e.tilt)+'°<br>'+fmt(e.power,2)+' kWc · première année</td><td>'+energy(e.monthly.reduce((a,b)=>a+b,0))+'</td><td>'+productionBars(e.monthly,max,true)+'</td></tr>').join('')+'</tbody></table></div>':'';
}
