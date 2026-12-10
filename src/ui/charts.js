import {MONTHS} from '../domain/simulation.js';
import {fmt,energy,euro} from './format.js';
const W=760,H=270,L=55,R=16,T=18,B=40;
const colors={direct:'#d69b24',battery:'#7d6ac8',grid:'#b5c4d1',production:'#19766b',solar:'#19766b',combined:'#7d6ac8'};
function axes(max,min=0,money=false) {
  const y=value=>T+(max-value)/(max-min||1)*(H-T-B);
  let svg='';
  for(let i=0;i<=4;i++){
    const value=min+(max-min)*i/4;
    svg+='<line x1="'+L+'" y1="'+y(value)+'" x2="'+(W-R)+'" y2="'+y(value)+'" class="grid-line"/><text x="'+(L-9)+'" y="'+(y(value)+4)+'" text-anchor="end">'+fmt(value)+'</text>';
  }
  if(min<0&&max>0) svg+='<line x1="'+L+'" y1="'+y(0)+'" x2="'+(W-R)+'" y2="'+y(0)+'" class="zero-line"/>';
  svg+='<text x="'+L+'" y="12">'+(money?'€':'kWh')+'</text>';
  return {svg,y};
}
export function monthlyChart(months) {
  const max=Math.max(1,...months.flatMap(m=>[m.production,m.consumption]))*1.12;
  const {svg:axis,y}=axes(max);
  const width=(W-L-R)/12,bar=width*0.48;
  let svg=axis;
  months.forEach((m,i)=>{
    const x=L+width*(i+0.5);
    let base=0;
    for(const key of ['direct','battery','grid']) {
      const height=y(base)-y(base+m[key]);
      svg+='<rect x="'+(x-bar/2)+'" y="'+y(base+m[key])+'" width="'+bar+'" height="'+height+'" fill="'+colors[key]+'"><title>'+MONTHS[i]+' : '+key+' '+energy(m[key])+'</title></rect>';
      base+=m[key];
    }
    svg+='<text x="'+x+'" y="'+(H-13)+'" text-anchor="middle">'+MONTHS[i]+'</text>';
  });
  const points=months.map((m,i)=>(L+width*(i+0.5))+','+y(m.production)).join(' ');
  svg+='<polyline points="'+points+'" fill="none" stroke="'+colors.production+'" stroke-width="3" stroke-linejoin="round"/>';
  months.forEach((m,i)=>{svg+='<circle cx="'+(L+width*(i+0.5))+'" cy="'+y(m.production)+'" r="3.5" fill="'+colors.production+'"><title>'+MONTHS[i]+' : production '+energy(m.production)+'</title></circle>';});
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Consommation mensuelle répartie entre solaire direct, batterie et réseau ; courbe de production solaire. Les valeurs exactes sont dans le tableau de détail.">'+svg+'</svg>';
}
export function financeChart(rows,enabled,canCompare=true) {
  const horizon=rows.at(-1).year;
  const keys=!canCompare?['combined']:enabled?['solar','combined']:['solar'];
  const values=rows.flatMap(r=>keys.map(k=>r[k]));
  const min=Math.min(0,...values)*1.12,max=Math.max(1,...values)*1.12;
  const {svg:axis,y}=axes(max,min,true);
  let svg=axis;
  for(let i=0;i<=10;i++) svg+='<text x="'+(L+(W-L-R)*i/10)+'" y="'+(H-13)+'" text-anchor="middle">'+(i*horizon/10)+'</text>';
  for(const key of keys) {
    const points=rows.map(r=>(L+(W-L-R)*r.year/horizon)+','+y(r[key])).join(' ');
    svg+='<polyline points="'+points+'" fill="none" stroke="'+colors[key]+'" stroke-width="3" stroke-linejoin="round"/>';
    for(const row of rows) svg+='<circle cx="'+(L+(W-L-R)*row.year/horizon)+'" cy="'+y(row[key])+'" r="3" fill="'+colors[key]+'"></circle>';
  }
  const step=(W-L-R)/horizon;
  for(const row of rows){
    const x=L+step*row.year,tipX=Math.max(L,Math.min(W-R-255,x-125));
    const label='Année '+row.year+' · Tarif : '+fmt(row.price,4)+' €/kWh';
    svg+='<g class="year-hit" tabindex="0" role="button" aria-label="'+label+' · '+keys.map(k=>(!canCompare?'Kit':k==='solar'?'Panneaux':'Avec batterie')+' : '+euro(row[k])).join(' · ')+'"><rect x="'+Math.max(L,x-step/2)+'" y="'+T+'" width="'+(row.year===0||row.year===horizon?step/2:step)+'" height="'+(H-T-B)+'" fill="transparent" pointer-events="all"/><g class="finance-tip" pointer-events="none"><line x1="'+x+'" x2="'+x+'" y1="'+T+'" y2="'+(H-B)+'" stroke="#45655b" stroke-dasharray="4 4"/><rect x="'+tipX+'" y="24" width="255" height="'+(keys.length===2?90:70)+'" rx="8" fill="#143d34"/><text x="'+(tipX+12)+'" y="45" fill="white" style="fill:white;font-weight:700">'+label+'</text>'+keys.map((k,i)=>'<text x="'+(tipX+12)+'" y="'+(69+i*22)+'" style="fill:white">'+(!canCompare?'Kit':k==='solar'?'Panneaux':'Avec batterie')+' : '+euro(row[k])+'</text>').join('')+'</g></g>';
  }
  return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Bilan financier cumulé sur la durée choisie. Le franchissement de zéro représente le premier amortissement.">'+svg+'</svg>';
}
