import {batteryHealth,capacityMilestones,DEFAULT_BATTERY_YEARS} from '../src/domain/battery-health.js';
import {yearLabel,studyTicks} from '../src/domain/lifetime.js';
import {investment} from '../src/domain/costs.js';
import {fileURLToPath} from 'node:url';
import PDFDocument from 'pdfkit';
import {simulate,MONTHS} from '../src/domain/simulation.js';
import {photos} from '../src/data/photos.js';
import {reportSummary,installation,storageExplanation,outcome,monthlyLimit,reserveSummary} from '../src/domain/report.js';
import {productLink} from '../src/data/catalog.js';
import {parsePvgisParams} from './pvgis.js';
import {locationKey,pvgisLocation} from '../src/services/pvgis.js';
const ink='#202d35',green='#19766b',muted='#63727c',gold='#956b25',purple='#7d6ac8';
const f=(n,d=0)=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:d}).format(n).replace(/[\u202f\u00a0]/g,' ');
const euro=n=>f(n)+' €',kwh=n=>f(n,1)+' kWh',pct=n=>f(n*100,1)+' %';
const payback=(n,years)=>n===null?'Non amorti sur '+yearLabel(years):n===0?'Immédiat':f(n,1)+' ans';
export function validateReport(c){
  simulate(c);
  if(!c.location) throw Error('Configuration des panneaux manquante.');
  parsePvgisParams(new URLSearchParams(c.location));
  if(!Number.isInteger(c.batteryCount)||c.batteryCount<1||c.batteryCount>100) throw Error('Nombre de batteries invalide.');
  if(!['manual','pvgis'].includes(c.productionMode))throw Error('Source de production invalide.');
  if(c.productionMode==='pvgis' && (c.productionSource?.key!==locationKey(pvgisLocation(c))||!Array.isArray(c.productionSource.monthly)||c.production.some((v,i)=>v!==c.productionSource.monthly[i])))throw Error('Résultat PVGIS obsolète. Relancez la simulation.');
  return c;
}
export async function generateReport(config){
  const c=validateReport({studyYears:'auto',batteryLifetimeYears:DEFAULT_BATTERY_YEARS,panelLifetimeYears:30,batteryLifetimeCycles:6000,...config}),r=simulate(c),s=reportSummary(c,r),t=r.firstYear.totals;
  const costs=investment(c);
  const financeKeys=['combined'];
  const doc=new PDFDocument({size:'A4',margin:42,bufferPages:true,info:{Title:'Simulation de rentabilité solaire',Author:'Comme un pingouin au soleil'}});
  doc.registerFont('Body',fileURLToPath(new URL('./fonts/DejaVuSans.ttf',import.meta.url)));
  const chunks=[];const done=new Promise((resolve,reject)=>{doc.on('data',b=>chunks.push(b));doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
  const text=(str,x,y,size=10,color=ink,width=510)=>{doc.font('Body').fontSize(size).fillColor(color).text(String(str).replace(/[\u202f\u00a0]/g,' '),x,y,{width,lineGap:3});};
  const title=(str)=>{text('COMME UN PINGOUIN AU SOLEIL / SIMULATION',42,35,9,green);text(str,42,68,23);doc.moveTo(42,str.includes('\n')?122:106).lineTo(553,str.includes('\n')?122:106).strokeColor('#dce5e3').lineWidth(1).stroke();};
  const section=(str,y,color=green)=>text(str,42,y,13,color);
  const row=(label,value,y,color=ink)=>{text(label,48,y,9,muted,268);text(value,323,y,10,color,222);};
  function chart(monthly,y0,height=190){
    const left=77,right=541,bottom=y0+height;
    const values=monthly?r.firstYear.months.flatMap(m=>[m.production,m.consumption]):r.rows.flatMap(v=>financeKeys.map(key=>v[key]));
    const low=monthly?0:Math.min(0,...values),high=Math.max(1,...values)*1.12;
    const y=v=>bottom-(v-low)/(high-low)*height;
    for(let i=0;i<=4;i++){const v=low+(high-low)*i/4;doc.moveTo(left,y(v)).lineTo(right,y(v)).strokeColor('#e3e9e8').lineWidth(.5).stroke();text(f(v),35,y(v)-4,8,muted,37);}
    if(monthly){
      const dx=(right-left)/12;
      r.firstYear.months.forEach((m,i)=>{let base=0;for(const [key,color] of [['direct','#d69b24'],['battery',purple],['grid','#b5c4d1']]){doc.rect(left+i*dx+9,y(base+m[key]),18,(m[key]/(high-low))*height).fill(color);base+=m[key];}text(MONTHS[i],left+i*dx,bottom+9,8,muted,dx);});
      r.firstYear.months.forEach((m,i)=>{const x=left+(i+.5)*dx;if(i===0)doc.moveTo(x,y(m.production));else doc.lineTo(x,y(m.production));});doc.strokeColor(green).lineWidth(2).stroke();
    }else{
      for(const key of financeKeys){r.rows.forEach((v,i)=>{const x=left+i*(right-left)/r.studyYears;if(i===0)doc.moveTo(x,y(v[key]));else doc.lineTo(x,y(v[key]));});doc.strokeColor(green).lineWidth(2).stroke();}
      r.rows.filter(v=>studyTicks(r.studyYears).includes(v.year)).forEach(v=>text(v.year,left+v.year*(right-left)/r.studyYears-3,bottom+9,8,muted,25));
      if(low<0){doc.moveTo(left,y(0)).lineTo(right,y(0)).dash(3).strokeColor('#8c9e99').lineWidth(.6).stroke().undash();}
    }
  }
  function table(headers,rows,y,widths){
    const xs=[42];widths.forEach(w=>xs.push(xs.at(-1)+w));
    doc.rect(42,y,511,34).fill('#edf4f1');headers.forEach((h,i)=>text(h,xs[i]+5,y+7,8,green,widths[i]-8));y+=34;
    for(const values of rows){values.forEach((v,i)=>text(v,xs[i]+5,y+8,8,ink,widths[i]-8));doc.moveTo(42,y+27).lineTo(553,y+27).strokeColor('#e3e9e8').lineWidth(.5).stroke();y+=28;}
  }

  const {product,rows:details}=installation(c);
  const note=(message,y,h)=>{
    doc.roundedRect(42,y,511,h,8).fill('#edf6f2');
    text(message,54,y+10,10,green,486);
  };
  title('Votre installation');
  const city=typeof c.city?.name==='string'?c.city.name.slice(0,55):'Non renseignée';
  text(new Date().toLocaleDateString('fr-FR')+'   /   '+city,42,119,10,muted);
  row('Consommation annuelle',kwh(s.annualConsumption),146);
  row('Production Max · première année',kwh(t.production),167);
  row('Autoconsommation utile',pct(s.actualRate)+' · direct '+pct(r.firstYear.directRate)+(c.batteryEnabled?' · batterie '+pct(r.firstYear.batteryRate):''),188);
  if(c.batteryEnabled)row('Stockage brut / utilisable',kwh(c.capacity)+' / '+kwh(s.capacity),209);
  doc.roundedRect(42,240,511,198,8).fill('#f5f8f8');
  text(product.label,54,252,11,green);
  const image=photos[product.id];
  if(image)doc.image(image,385,277,{fit:[155,135],align:'center',valign:'center'});
  details.forEach(([label,value],i)=>{
    text(label,54,282+27*i,9,muted,103);
    text(value,160,282+27*i,9,ink,222);
  });
  const link=productLink(product);
  if(link){
    text('Vérifier le prix de ce kit ↗',54,413,9,green,230);
    doc.link(54,412,150,15,link.url);
  }
  section('Votre simulation',462);
  note(outcome(c,r),490,72);
  const cards=[['Investissement total',euro(costs.total),'Installation tout inclus'],
    ['Économies d’électricité',euro(r.firstYear.useful*c.price),'Première année'],
    ['Bilan net à '+yearLabel(r.studyYears),euro(r.rows.at(-1).combined),'Achat et frais inclus']];
  cards.forEach(([name,value,caption],i)=>{
    const x=42+i*173;
    doc.roundedRect(x,580,164,92,8).fill(i===2&&r.rows.at(-1).combined>=0?'#d7efe5':'#f3f6f7');
    text(name,x+10,592,10,ink,146);text(value,x+10,616,14,green,146);text(caption,x+10,647,9,muted,146);
  });
  text(c.productionMode==='pvgis'?(c.location.panelCount?'Production estimée par PVGIS':'Sans panneaux'):c.manualEdited?'Production saisie manuellement':'Production d’exemple à personnaliser',42,704,10,gold);

  doc.addPage();title('Votre énergie, mois par mois');
  text('Première année · kWh',42,122,10,muted);
  chart(true,160,188);
  text('Or · direct    '+(c.batteryEnabled?'Violet · batterie    ':'')+'Gris · réseau public    Courbe verte · production',42,389,9,muted);
  text('Les flux sont estimés à partir de vos taux d’autoconsommation, sans simulation horaire.',42,415,10,muted);
  section('Où va votre production ?',468);
  const parts=[['Direct',t.direct,green],...(c.batteryEnabled?[['Vers la batterie',t.charge,purple]]:[]),['Surplus non valorisé',t.unused,'#d7e1e6']];
  let x=42;
  parts.forEach(([label,value,color],i)=>{
    const width=511*value/(t.production||1);
    doc.rect(x,505,width,16).fill(color);x+=width;
    text(label,42+i*170,537,9,muted,164);
    text(kwh(value),42+i*170,554,11,ink,164);
  });
  text('Cette part non valorisée peut être réduite en augmentant votre taux d’autoconsommation.',42,590,10,muted);
  const explanation=storageExplanation(c,r.firstYear);
  if(explanation)note(explanation,630,118);

  if(c.batteryEnabled){
    doc.addPage();title('Capacité et utilisation de la batterie');
    const life=r.firstBattery;
    row('Durée de vie retenue',yearLabel(life.elapsedYears),138);
    row('Cycles équivalents la première année',f(r.firstYear.cycles,1)+' / an',166);
    row('Cycles estimés sur la durée retenue',f(life.cycles)+' cycles',194);
    row('Repère constructeur',f(c.batteryLifetimeCycles)+' cycles',222);
    table(['Temps écoulé','Capacité restante','Capacité totale','Utilisable'],capacityMilestones(life.elapsedYears).map(year=>{
      const h=batteryHealth(c,year);
      return [year?yearLabel(year):'Au départ',pct(h.remaining),kwh(h.capacity),kwh(h.usable)];
    }),267,[120,140,130,121]);
    note('HTW Berlin observe généralement 150 à 300 cycles complets équivalents par an selon le dimensionnement et les usages.',531,62);
    if(r.studyYears>life.elapsedYears)text('À partir de l’année '+(life.elapsedYears+1)+', seule la consommation directe de la production solaire réduit la facture.',42,622,10,ink);
  }
  const financialRows=r.rows.map(v=>[v.year,f(v.solarSaving+v.batterySaving,1),f(v.combined,1)]);
  for(let offset=0;offset<financialRows.length;offset+=11){
    doc.addPage();title('Rentabilité sur '+yearLabel(r.studyYears));
    if(offset===0){
      text('Bilan net cumulé de l’installation complète en euros',42,125,9,muted);
      chart(false,157,143);
    }else text('Détail des années '+financialRows[offset][0]+' à '+financialRows[Math.min(offset+10,financialRows.length-1)][0],42,128,10,muted);
    table(['Année','Économies','Bilan cumulé'],financialRows.slice(offset,offset+11),offset===0?335:155,[95,200,216]);
    text('Amortissement estimé · '+payback(r.payback.combined,r.studyYears),42,697,10,green);
  }

  doc.addPage();title('Bilan énergétique détaillé');
  text('Première année · toutes les quantités en kWh',42,128,10,muted);
  const fields=['consumption','production','direct','battery','charge','losses','unused','grid'];
  const rows=r.firstYear.months.map((m,i)=>[MONTHS[i],...fields.map(k=>f(m[k],1))]);rows.push(['Total',...fields.map(k=>f(t[k],1))]);
  table(['Mois','Conso.','Prod.','Direct','Batterie\nutile','Charge','Pertes','Surplus','Réseau'],rows,155,[43,59,59,59,59,58,58,58,58]);
  const limit=reserveSummary(c,r.firstYear)||monthlyLimit(r.firstYear.months);
  if(limit)note(limit,693,88);
  section('Lecture du bilan',584);
  text('Production = consommation directe + énergie restituée par la batterie + pertes de stockage + surplus non valorisé.\nConsommation = solaire direct + énergie restituée par la batterie + achats au réseau.\nLa charge de la batterie inclut les pertes ; seule l’énergie restituée fait économiser de l’électricité.',42,614,10,muted);


  doc.addPage();title('Configuration et hypothèses');
  const specs=[
    ['Durée de l’étude / panneaux',yearLabel(r.studyYears)+' / '+yearLabel(c.panelLifetimeYears)],
    ['Durée retenue / repère fabricant',c.batteryEnabled?yearLabel(c.batteryLifetimeYears)+' / '+f(c.batteryLifetimeCycles)+' cycles':'Sans objet'],
    ['Mode de consommation',c.consumptionMode==='monthly'?'Saisie des 12 mois':c.profile==='electric'?'Annuel, profil chauffage électrique / PAC':'Annuel, profil sans chauffage électrique'],
    ['Panneaux',c.location.panelCount+' × '+f(c.location.panelWatts)+' Wc'],
    ['Localisation GPS',f(c.location.lat,5)+' / '+f(c.location.lon,5)+(c.productionMode==='manual'?' (non utilisée en mode manuel)':'')],
    ['Orientation / inclinaison',f(c.location.azimuth)+'° depuis le nord / '+f(c.location.tilt)+'°'],
    ['Pertes de conversion onduleur',pct(c.inverterLoss??0)+(c.productionMode==='manual'?' (déjà dans la saisie)':'')],
    ['Taux direct demandé / retenu',pct(c.directRate)+' / '+pct(r.firstYear.directRate)],
    ['Vers batterie demandé / restitué net',pct(c.batteryEnabled?c.batteryRate:0)+' / '+pct(r.firstYear.batteryRate)],
    ['Capacité accessible / totale',s.batteryCount?kwh(s.capacity)+' / '+kwh(c.capacity):'Sans batterie'],
    ['Rendement aller-retour',c.batteryEnabled?pct(c.efficiency):'Sans objet'],
    ['Sollicitation annuelle',c.batteryEnabled?f(r.firstYear.cycles,1)+' cycles équivalents':'Sans objet'],
    ['Vieillissement solaire / batterie', pct(c.panelFade??0)+'/an / '+(c.batteryEnabled?pct(c.batteryFade)+'/an':'sans objet')],
    ['Préservation batterie',c.batteryEnabled&&c.preservation?c.socMin+'–'+c.socMax+' % · au plus 1 parcours/jour':'Désactivée'],
  ];specs.forEach((v,i)=>row(...v,129+i*24));

  row('Prix du kWh acheté / évolution annuelle',f(c.price,4)+' € / '+pct(c.priceGrowth),465);
  row('Part minimale achetée au réseau',pct(c.gridReserve??0)+' des besoins mensuels',486);
  section('Points à retenir',510);
  text(r.notices.join('\n')||'Les économies dépendent du prix de l’électricité et de vos habitudes de consommation.',42,541,9,muted);
  const range=doc.bufferedPageRange();
  for(let i=0;i<range.count;i++){doc.switchToPage(i);text('Comme un pingouin au soleil',42,790,8,muted);text((i+1)+' / '+range.count,510,790,8,muted,43);}
  doc.end();return done;
}
