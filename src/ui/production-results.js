import {fmt,energy} from './format.js';
const months=['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'];
export const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const valid=e=>e&&Array.isArray(e.monthly)&&e.monthly.length===12&&e.monthly.every(n=>Number.isFinite(n)&&n>=0)&&Number.isFinite(e.tilt)&&Number.isFinite(e.azimuth);
export function recordProduction(history,data,city,location){
 const entry={monthly:[...data.monthly],city:data.city?.name||city?.name||'Commune non sélectionnée',code:data.city?.code||city?.code||'',tilt:location.tilt,azimuth:location.azimuth,power:location.panelCount*location.panelWatts/1000,loss:location.loss,runAt:new Date().toISOString(),key:data.key};
 return [entry,...(Array.isArray(history)?history.filter(valid):[])].slice(0,12);
}
export function productionBars(values,max=Math.max(1,...values),mini=false){
 const w=600,h=mini?175:220,bottom=h-24,top=24,dx=46;
 let svg='';
 for(let i=0;i<12;i++){
  const x=24+i*dx,height=values[i]/max*(bottom-top),y=bottom-height;
  svg+='<rect x="'+x+'" y="'+y+'" width="29" height="'+height+'" rx="3" fill="#19766b"><title>'+months[i]+' : '+fmt(values[i],1)+' kWh</title></rect><text x="'+(x+14)+'" y="'+(h-6)+'" text-anchor="middle" font-size="12" fill="#3c544c">'+months[i]+'</text>';
  svg+='<text x="'+(x+14)+'" y="'+(y-5)+'" text-anchor="middle" font-size="11" fill="#3c544c">'+fmt(values[i])+'</text>';
 }
 return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Production mensuelle en kWh : '+values.map((n,i)=>months[i]+' '+fmt(n)).join(', ')+'">'+svg+'</svg>';
}
export function renderProduction(state,root=document){
 const historyHost=root.getElementById('production-history');
 const history=(state.productionHistory||[]).filter(valid).slice(0,12);
 if(!history.length&&state.productionSource?.monthly?.length===12){
   history.push(recordProduction([],state.productionSource,state.city,state.productionSource.parameters||state.location)[0]);
 }
 const past=history.map(e=>({...e,monthly:e.monthly.map(n=>n*(1-(state.inverterLoss??0)))}));
 const max=Math.max(1,...past.flatMap(e=>e.monthly));
 historyHost.hidden=!past.length;
 historyHost.innerHTML=past.length?'<div class="table-wrap"><table><thead><tr><th>Calcul et production annuelle</th><th>Répartition mensuelle · kWh</th></tr></thead><tbody>'+past.map(e=>'<tr><td><strong class="history-annual">'+energy(e.monthly.reduce((a,b)=>a+b,0))+' / an</strong>'+escapeText(e.city)+'<br>'+fmt(e.azimuth)+'° · inclinaison '+fmt(e.tilt)+'°<br>'+fmt(e.power,2)+' kWc · première année</td><td>'+productionBars(e.monthly,max,true)+'</td></tr>').join('')+'</tbody></table></div>':'';
}
