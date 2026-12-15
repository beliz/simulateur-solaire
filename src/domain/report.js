import {sum,MONTHS} from './simulation.js';
import {CATALOG} from '../data/catalog.js';
import {investment} from './costs.js';
import {fmt,percent,energy} from '../ui/format.js';
import {yearLabel} from './lifetime.js';
export function reportSummary(c,r){
  return {annualConsumption:sum(c.consumption),peakWatts:c.location.panelCount*c.location.panelWatts,
    batteryCount:c.batteryEnabled?(c.batteryCount||1):0,capacity:c.batteryEnabled?r.firstYear.effectiveCapacity:0,
    requestedRate:c.directRate+(c.batteryEnabled?c.batteryRate:0),actualRate:r.firstYear.directRate+r.firstYear.batteryRate,
    kit:CATALOG.find(p=>p.id===c.catalogId)?.label||'Configuration libre'};
}


export function installation(c){
  const product=CATALOG.find(p=>p.id===c.catalogId)??CATALOG[0];
  const {panelCount:n,panelWatts:w}=c.location;
  const count=product.batteryCount;
  const inverter={panels:'Micro-onduleurs',battery:'Intégré à la batterie',standalone:'Autonome'}[c.inverterType];
  const kit=c.pricingMode==='kit';
  let price='À renseigner',kitOnly=kit;
  if(!kit||Number.isFinite(c.kitCost)){
    const {items,total}=investment(c);
    const money=value=>fmt(value,2)+' €';
    const parts=items.filter(item=>item.value||item.label==='Kit');
    kitOnly=kit&&parts.length===1;
    price=parts.length<2?money(total):parts.map(i=>money(i.value)+' ('+i.label.toLowerCase()+')').join(' + ')+' = '+money(total);
  }
  const rows=[
    ['Panneaux',n?n+' × '+fmt(w)+' Wc · '+fmt(n*w)+' Wc au total':'Aucun'],
    ['Stockage',c.batteryEnabled?(count?count+' batterie'+(count>1?'s':'')+' · ':'')+fmt(c.capacity,3)+' kWh':'Sans batterie'],
    ['Onduleur',inverter+(kit?(c.kitIncludes?.inverter===false?' · hors kit':' · inclus dans le kit'):'')],
    [kitOnly?'Prix du kit':'Prix de l’installation',price]
  ];
  return {product,rows};
}

export function storageExplanation(c,year){
  const t=year.totals;
  if(!c.batteryEnabled||!t.production)return '';
  const charged=t.charge/t.production;
  const limited=charged+0.0001<c.batteryRate;
  return 'Vous souhaitez envoyer '+percent(c.batteryRate)+' de la production à la batterie. La première année, '+percent(charged)+' y entrent ('+energy(t.charge)+'). Avec un rendement de '+percent(c.efficiency)+', la maison récupère '+energy(t.battery)+', soit '+percent(year.batteryRate)+' de la production.'+
    (limited?' Chaque mois, le stockage est limité par le surplus solaire'+(c.preservation?', les besoins restants et la plage de charge autorisée':' et les besoins restants')+'.':'');
}
export function outcome(c,r){
  const net=r.rows.at(-1).combined,money=value=>fmt(value)+' €';
  return (c.productionMode==='manual'&&!c.manualEdited?'Avec la production d’exemple, vous investissez ':'Vous investissez ')+money(r.costs.total)+' et économisez environ '+money(r.firstYear.useful*c.price)+' d’électricité la première année. Au bout de '+yearLabel(r.studyYears)+', '+(net>=0?'votre gain net estimé atteint '+money(net):'il vous reste '+money(-net)+' à amortir')+'.';
}

export function monthlyLimit(months){
  const covered=months.flatMap((m,i)=>m.consumption>0&&m.grid<1e-8?[MONTHS[i]]:[]);
  if(!covered.length)return '';
  return 'Achats au réseau estimés à 0 kWh ('+covered.join(', ')+'). Le bilan mensuel couvre 100 % des besoins sur ces mois. Des achats restent possibles la nuit ou par temps couvert. Les économies peuvent donc être surestimées.';
}

export function reserveSummary(c,year){
  if(!c.gridReserve)return '';
  const count=year.months.filter(m=>m.gridAdjustment>1e-8).length;
  const intro='Part minimale du réseau · '+percent(c.gridReserve)+' des besoins mensuels. ';
  if(!count)return intro+'Cette marge ne modifie pas les achats de la première année.';
  return intro+'La première année, la marge intervient sur '+count+' mois et ajoute '+fmt(year.totals.gridAdjustment,1)+' kWh d’achats au réseau par rapport au calcul sans marge.';
}
