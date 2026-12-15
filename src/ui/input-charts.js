import {MONTHS} from '../domain/simulation.js';
import {fmt,tariff} from './format.js';
const W=760,H=270,L=65,R=20,T=30,B=40;
const green='#19766b',gold='#956b25';
function frame(max,unit,format=v=>fmt(v)){
  max=Math.max(max,0.001)*1.12;
  const y=v=>H-B-v/max*(H-T-B);
  let svg='';
  for(let i=0;i<=4;i++){
    const v=max*i/4;
    svg+=`<line x1="${L}" y1="${y(v)}" x2="${W-R}" y2="${y(v)}" class="grid-line"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${format(v)}</text>`;
  }
  return {y,svg:svg+`<text x="${L}" y="16">${unit}</text>`};
}
const wrap=(body,label)=>`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${body}</svg>`;
export function consumptionPreview(values){
  if(values.length!==12||values.some(v=>!Number.isFinite(v)||v<0))return '';
  const {y,svg}=frame(Math.max(1,...values),'kWh / mois');const width=(W-L-R)/12;
  return wrap(svg+values.map((v,i)=>{
    const x=L+(i+.5)*width;
    return `<rect x="${x-width*.3}" y="${y(v)}" width="${width*.6}" height="${H-B-y(v)}" rx="3" fill="${green}"><title>${MONTHS[i]} : ${fmt(v,1)} kWh</title></rect><text x="${x}" y="${H-13}" text-anchor="middle">${MONTHS[i]}</text>`;
  }).join(''),'Consommation mensuelle : '+values.map((v,i)=>MONTHS[i]+' '+fmt(v,1)+' kWh').join(', '));
}
export function priceProjection(price,growth){
  if(!Number.isFinite(price)||price<0||price>10||!Number.isFinite(growth)||growth<-.2||growth>.2)return [];
  // Same convention as the financial model: year 1 uses the current price.
  return Array.from({length:30},(_,i)=>({year:i+1,value:price*(1+growth)**i}));
}
export function energyLineChart(points,{projection=false}={}){
  if(!points.length||points.some(p=>!Number.isFinite(p.value)||p.value<0))return '';
  const {y,svg}=frame(Math.max(...points.map(p=>p.value)),projection?'€/kWh TTC':'Indice (2015 = 100)',projection?tariff:undefined);
  const x=i=>L+i/(points.length-1||1)*(W-L-R);
  let separators='';
  if(!projection)for(let i=5;i<points.length-1;i+=5)separators+=`<line x1="${x(i)}" y1="${T}" x2="${x(i)}" y2="${H-B}" class="history-divider"/>`;
  let body=svg+separators+`<polyline points="${points.map((p,i)=>x(i)+','+y(p.value)).join(' ')}" fill="none" stroke="${projection?gold:green}" stroke-width="3" ${projection?'stroke-dasharray="7 5"':''}/>`;
  points.forEach((p,i)=>{
    body+=`<circle cx="${x(i)}" cy="${y(p.value)}" r="3" fill="${projection?gold:green}"><title>${projection?'Année ':''}${p.year} : ${projection?tariff(p.value):fmt(p.value,2)}${projection?' €/kWh':' (indice)'}</title></circle>`;
    if(i===0||i===points.length-1||(i>2&&i<points.length-3&&(projection?p.year%5===0:i%5===0)))body+=`<text x="${x(i)}" y="${H-13}" text-anchor="middle">${p.year}</text>`;
  });
  return wrap(body,projection?'Projection hypothétique du prix du kWh sur 30 années, en pointillés. Année 1 : tarif actuel.':'Historique national des prix de l’électricité, indice annuel, de '+points[0].year+' à '+points.at(-1).year+'.');
}

export function historyPeriods(points){
  const periods=[];
  for(let i=0;i<points.length-1;i+=5){
    const start=points[i],end=points[Math.min(i+5,points.length-1)];
    periods.push({from:start.year,to:end.year,years:end.year-start.year,change:(end.value/start.value-1)*100});
  }
  return periods;
}

export function tariffChart(history,projection){
 const points=[...history,...projection];if(!points.length)return '';
 const {y,svg}=frame(Math.max(...points.map(p=>p.value)),'€/kWh TTC',tariff);
 const from=2000,to=2056,x=year=>L+(year-from)/(to-from)*(W-L-R);
 let body=svg;
 for(const [series,color,dashed] of [[history,green,false],[projection,gold,true]]){
   body+='<polyline points="'+series.map(p=>x(p.year)+','+y(p.value)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="3"'+(dashed?' stroke-dasharray="7 5"':'')+'/>';
   for(const p of series)body+='<circle cx="'+x(p.year)+'" cy="'+y(p.value)+'" r="3" fill="'+color+'"><title>'+p.year+' : '+tariff(p.value)+' €/kWh TTC</title></circle>';
 }
 for(const year of [2000,2010,2020,2027,2035,2045,2056])body+='<text x="'+x(year)+'" y="'+(H-13)+'" text-anchor="middle">'+year+'</text>';
 body+='<line x1="'+x(2026.5)+'" x2="'+x(2026.5)+'" y1="'+T+'" y2="'+(H-B)+'" class="history-divider"/>';
 return wrap(body,'Tarif Bleu Base 6 kVA de 2000 à 2026 ; votre hypothèse en pointillés de 2027 à 2056.');
}
