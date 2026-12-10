import {batteryHealth} from '../src/domain/battery-health.js';
import {lifetimeLabel} from '../src/domain/lifetime.js';
import {investment} from '../src/domain/costs.js';
import {fileURLToPath} from 'node:url';
import PDFDocument from 'pdfkit';
import {simulate,MONTHS} from '../src/domain/simulation.js';
import {reportSummary} from '../src/domain/report.js';
import {CATALOG,productLink} from '../src/data/catalog.js';
import {parsePvgisParams} from './pvgis.js';
import {locationKey,pvgisLocation} from '../src/services/pvgis.js';
const ink='#202d35',green='#19766b',muted='#63727c',gold='#956b25',purple='#7d6ac8';
const f=(n,d=0)=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:d}).format(n).replace(/[\u202f\u00a0]/g,' ');
const euro=n=>f(n)+' €',kwh=n=>f(n,1)+' kWh',pct=n=>f(n*100,1)+' %';
const payback=(n,years)=>n===null?'Non amorti sur '+years+' ans':n===0?'Immédiat':f(n,1)+' ans';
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
  const c=validateReport({studyYears:10,panelLifetimeYears:30,batteryLifetimeCycles:6000,...config}),r=simulate(c),s=reportSummary(c,r),t=r.firstYear.totals;
  const costs=investment(c);
  const financeKeys=!costs.canCompare?['combined']:c.batteryEnabled?['solar','combined']:['solar'];
  const doc=new PDFDocument({size:'A4',margin:42,bufferPages:true,info:{Title:'Simulation de rentabilité solaire',Author:'Pingouin Solaire'}});
  doc.registerFont('Body',fileURLToPath(new URL('./fonts/DejaVuSans.ttf',import.meta.url)));
  const chunks=[];const done=new Promise((resolve,reject)=>{doc.on('data',b=>chunks.push(b));doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});
  const text=(str,x,y,size=10,color=ink,width=510)=>{doc.font('Body').fontSize(size).fillColor(color).text(String(str).replace(/[\u202f\u00a0]/g,' '),x,y,{width,lineGap:3});};
  const title=(str)=>{text('PINGOUIN SOLAIRE / SIMULATION',42,35,9,green);text(str,42,68,23);doc.moveTo(42,str.includes('\n')?122:106).lineTo(553,str.includes('\n')?122:106).strokeColor('#dce5e3').lineWidth(1).stroke();};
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
      for(const key of financeKeys){r.rows.forEach((v,i)=>{const x=left+i*(right-left)/r.studyYears;if(i===0)doc.moveTo(x,y(v[key]));else doc.lineTo(x,y(v[key]));});doc.strokeColor(key==='solar'?green:purple).lineWidth(2).stroke();}
      r.rows.filter(v=>v.year%(r.studyYears/10)===0).forEach(v=>text(v.year,left+v.year*(right-left)/r.studyYears-3,bottom+9,8,muted,25));
      if(low<0){doc.moveTo(left,y(0)).lineTo(right,y(0)).dash(3).strokeColor('#8c9e99').lineWidth(.6).stroke().undash();}
    }
  }
  function table(headers,rows,y,widths){
    const xs=[42];widths.forEach(w=>xs.push(xs.at(-1)+w));
    doc.rect(42,y,511,34).fill('#edf4f1');headers.forEach((h,i)=>text(h,xs[i]+5,y+7,8,green,widths[i]-8));y+=34;
    for(const values of rows){values.forEach((v,i)=>text(v,xs[i]+5,y+8,8,ink,widths[i]-8));doc.moveTo(42,y+27).lineTo(553,y+27).strokeColor('#e3e9e8').lineWidth(.5).stroke();y+=28;}
  }
  title('Les panneaux solaires,\nc’est vraiment rentable ?');
  text('Rapport du '+new Date().toLocaleDateString('fr-FR')+' · '+s.kit,42,137,10,muted);
  const source=c.productionMode==='pvgis'?'Production estimée par PVGIS':c.manualEdited?'Production saisie manuellement':'DONNÉES D’EXEMPLE - à remplacer pour votre projet';
  text(source,42,162,10,gold);
  doc.roundedRect(42,194,511,112,10).fill('#edf6f2');
  row('Consommation annuelle',kwh(s.annualConsumption)+'/an',210);
  row('Puissance photovoltaïque',f(s.peakWatts)+' Wc',232);
  row('Stockage utilisable',s.batteryCount?kwh(s.capacity):'Sans batterie',254);
  row('Autoconsommation utile retenue',pct(s.actualRate)+' (répartition avant stockage : '+pct(s.requestedRate)+')',276);
  section('Résultats de la première année',329);
  row('Économies d’électricité',euro(r.firstYear.useful*c.price),356,green);
  row('Besoins couverts par le solaire',pct(r.firstYear.autonomy),379);
  row('Électricité achetée au réseau',kwh(t.grid),402);
  row('Investissement initial total',euro(costs.total),425,ink);
  section('Consommation et production mensuelles',449);
  chart(true,481,175);
  text('Or : direct   /   Violet : batterie   /   Gris : réseau   /   Courbe verte : production',42,690,9,muted);
  text('Les barres représentent la consommation. Le bilan est calculé mois par mois à partir des taux choisis ; il ne prédit pas les usages heure par heure.',42,716,9,muted);

  doc.addPage();title('Configuration et hypothèses');
  section('Installation et usages',130);
  const specs=[
    ['Durée de l’étude / panneaux',c.studyYears+' ans / '+c.panelLifetimeYears+' ans'],
    ['Seuil de retrait batterie',c.batteryEnabled?f(c.batteryLifetimeCycles)+' cycles équivalents':'Sans objet'],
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
    ['Préservation batterie',c.batteryEnabled&&c.preservation?c.socMin+'–'+c.socMax+' % ; au plus 1 parcours/jour':'Désactivée'],
  ];specs.forEach((v,i)=>row(...v,159+i*25));
  doc.roundedRect(42,500,511,250,10).fill('#f5f7f8');section('Budget et tarifs',515,ink);
  const money=[['Prix du kWh acheté',f(c.price,3)+' €/kWh TTC'],['Évolution annuelle du tarif',pct(c.priceGrowth)],[costs.canCompare?'Panneaux, onduleur et accessoires':'Kit et accessoires hors kit',euro(costs.canCompare?costs.solar:costs.total)],['Coût de la batterie',costs.canCompare?euro(costs.battery):'Inclus dans le kit'],['Remplacement batterie',c.batteryEnabled&&c.replacementMode==='cycles'?'Au seuil de cycles : '+euro(c.replacementCost)+' par remplacement':'Aucun remplacement programmé']];
  money.forEach((v,i)=>row(...v,546+i*30,ink));

  doc.addPage();title('Bilan énergétique détaillé');
  text('Première année · toutes les quantités en kWh',42,128,10,muted);
  const fields=['consumption','production','direct','battery','charge','losses','unused','grid'];
  const rows=r.firstYear.months.map((m,i)=>[MONTHS[i],...fields.map(k=>f(m[k],1))]);rows.push(['Total',...fields.map(k=>f(t[k],1))]);
  table(['Mois','Conso.','Prod.','Direct','Batterie\nutile','Charge','Pertes','Surplus','Réseau'],rows,155,[43,59,59,59,59,58,58,58,58]);
  section('Lecture du bilan',584);
  text('Production = consommation directe + énergie restituée par la batterie + pertes de stockage + surplus non valorisé.\nConsommation = solaire direct + énergie restituée par la batterie + achats au réseau.\nLa charge de la batterie inclut les pertes ; seule l’énergie restituée fait économiser de l’électricité.',42,614,10,muted);
  text('Les limites de durée de vie et les alertes sont détaillées en fin de rapport.',42,710,9,gold);

  const financialRows=r.rows.map(v=>[v.year,...['solarSaving','batterySaving','replacement','solar','combined'].map(k=>!costs.canCompare&&k==='solar'?'—':f(v[k],1))]);
  for(let offset=0;offset<financialRows.length;offset+=11){
    doc.addPage();title('Rentabilité sur '+r.studyYears+' ans');
    if(offset===0){
      text(costs.canCompare?'Bilan cumulé en euros · vert : panneaux seuls · violet : avec batterie':'Bilan cumulé du kit complet en euros · violet',42,125,9,muted);
      chart(false,157,143);
    }else text('Détail des années '+financialRows[offset][0]+' à '+financialRows[Math.min(offset+10,financialRows.length-1)][0],42,128,10,muted);
    table(['Année','Économie\ndirecte','Économie\nbatterie','Rempla-\ncement',costs.canCompare?'Cumul\npanneaux':'Non ventilé',costs.canCompare?'Cumul avec\nbatterie':'Cumul kit'],financialRows.slice(offset,offset+11),offset===0?335:155,[46,93,93,93,93,93]);
    text(costs.canCompare?'Amortissement panneaux : '+payback(r.payback.solar,r.studyYears)+(c.batteryEnabled?'\nAvec batterie : '+payback(r.payback.combined,r.studyYears)+' · Batterie seule : '+payback(r.payback.incremental,r.studyYears):''):'Amortissement du kit : '+payback(r.payback.combined,r.studyYears)+'\nComparaison des composants indisponible : prix non ventilé.',42,697,10,green);
  }

  doc.addPage();title('Méthode et provenance');
  section('Hypothèses du modèle',133);
  text('Les taux sont rapportés à la production solaire et appliqués chaque mois. Les flux sont plafonnés par les besoins et le surplus disponible. La capacité de batterie sert à exprimer les cycles équivalents ; elle ne garantit pas que le taux demandé soit réalisable.\n\nLe prix d’achat est déduit en année zéro. Les économies annuelles tiennent compte du prix du kWh, du vieillissement et des remplacements. Les consommations restent constantes. Au seuil de cycles, la batterie est arrêtée pour le reste du mois. Si le renouvellement est activé, elle est remplacée au prochain mois avec un besoin de stockage ; chaque achat est facturé dans son année.\n\nL’amortissement correspond au premier franchissement de zéro, interpolé entre deux bilans annuels. Un remplacement ultérieur peut ramener le bilan en négatif. Les montants ne sont pas actualisés. Aucun revenu de revente, recharge depuis le réseau, financement ou baisse d’abonnement n’est pris en compte.\n\nLe modèle mensuel ne simule ni la puissance maximale instantanée, ni les limites d’injection, ni l’état de charge horaire. Il ne tient pas compte des arbres et bâtiments proches.',42,164,11,muted);
  section('Provenance de la production',493);
  text(source+(c.productionMode==='pvgis'?'\nPVGIS 5.3, calcul récupéré le '+String(c.productionSource.retrievedAt).slice(0,10):'\nLes valeurs mensuelles saisies sont reproduites dans le bilan énergétique.'),42,523,10,muted);
  const preset=CATALOG.find(p=>p.id===c.catalogId);
  if(preset?.source){section('Préconfiguration '+(preset.brand||''),589);text(preset.label+'\nCaractéristiques vérifiées le '+preset.verifiedAt+'. Capacité nominale : '+kwh(preset.nominalUnitKWh*preset.batteryCount)+'. La plage de préservation réduit séparément la capacité accessible. Rendement et prix restent modifiables.\n'+preset.source,42,618,10,muted);}
  text('Version du modèle : 0.4 · https://github.com/beliz/simulateur-solaire',42,747,8,muted);
  doc.addPage();title('Durées de vie et repères');
  section('Conventions de durée de vie',133);
  text('Étude : '+c.studyYears+' ans. Production arrêtée après '+c.panelLifetimeYears+' ans, sans remplacement automatique des panneaux.\nBatterie : seuil de '+f(c.batteryLifetimeCycles)+' cycles complets équivalents. Le calcul arrête sa contribution à ce seuil jusqu’au remplacement programmé éventuel. Ce seuil est une convention économique, pas une prédiction de panne. Le vieillissement calendaire et les cycles sont distincts.\nRendement de 90 % : pour 1 kWh chargé, 0,9 kWh est restitué aux appareils. Les pertes ne sont comptées qu’une fois.',42,162,10,muted);
  if(c.batteryEnabled)text('Épuisement des cycles estimé : '+lifetimeLabel(r.batteryLifetimeMonths,c.panelLifetimeYears)+'. Durée théorique au rythme de la première année, hors prédiction de panne.',42,292,10,green);
  if(r.notices.length)text(r.notices.join('\n'),42,340,9,gold);
  section('Sources pour choisir vos hypothèses',440);
  const citations=[
    ['JRC : autoconsommation selon production et consommation','https://publications.jrc.ec.europa.eu/repository/handle/JRC89291'],
    ['ADEME : déplacer les usages vers les heures solaires','https://www.ademe.fr/wp-content/uploads/2025/01/avis-ademe-autoconsommation-photovoltaique_-janvier-2025.pdf'],
    ['HTW Berlin : dimensionnement et utilisation des batteries','https://solar.htw-berlin.de/faq-unabhaengigkeitsrechner/'],
    ['Jordan & Kurtz (2013) : médiane historique de dégradation 0,5 %/an','https://doi.org/10.1002/pip.1182']
  ];
  citations.forEach(([label,url],i)=>{
    text(label,42,471+i*40,9,green);
    doc.link(42,471+i*40,511,30,url);
    text('Ouvrir la source',42,487+i*40,8,muted);
  });
  const chosenLink=productLink(preset);
  if(chosenLink){text('Voir le kit sélectionné'+(chosenLink.affiliated?' (lien affilié)':''),42,651,10,green);doc.link(42,651,511,25,chosenLink.url);}
  text('Les taux documentés sont des repères, pas une promesse pour ce logement. Les curseurs portent sur la production : 30 % en direct + 40 % vers la batterie = 70 % orientés vers le foyer avant pertes du stockage. Le bilan ne valorise que les kWh utiles après pertes. Les courbes horaires et l’état de charge ne sont pas simulés.',42,693,9,muted);
  doc.addPage();title('Repères de consommation et production');
  section('Consommation du foyer',310);
  text('Exemples EDF : 2 personnes / 70 m², 3 200 kWh/an pour les usages courants ou 8 200 avec chauffage et eau chaude électriques. 4 personnes / 120 m² : 5 800 ou 12 000 kWh/an. Ce ne sont pas des moyennes nationales par taille de foyer. Consultez le détail dans votre espace client fournisseur.',42,340,10,muted);
  doc.link(42,340,511,80,'https://particulier.edf.fr/fr/accueil/guide-energie/electricite/estimation-consommation-electricite.html');
  section('Orientation et pertes PVGIS',445);
  text('En France métropolitaine : plein sud, environ 30–35° pour la production annuelle ; près de 60° pour favoriser l’hiver (EDF solutions solaires). Comparez les simulations pour votre lieu et vos usages.',42,475,10,muted);
  doc.link(42,475,511,60,'https://www.edf-solutions-solaires.com/guide-solaire/inclinaison-panneaux-solaires/');
  text('PVGIS est appelé sans forfait de pertes (loss=0). Les pertes d’onduleur et la baisse annuelle des panneaux sont appliquées séparément par le simulateur. Température et incidence restent calculées par PVGIS. Câbles, salissures et ombrages locaux ne sont pas chiffrés séparément.',42,565,10,muted);
  doc.link(42,565,511,105,'https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/general-information/data-sources-calculation-methods_en');
  if(c.batteryEnabled){
    doc.addPage();title('Capacité et utilisation de la batterie');
    section('Première année',133);
    text(f(r.firstYear.cycles,1)+' cycles équivalents/an, soit '+f(r.firstYear.cycles/365,2)+' par jour.\nStockage : '+kwh(r.firstYear.totals.charge)+' envoyés, '+kwh(r.firstYear.totals.battery)+' restitués, '+kwh(r.firstYear.totals.losses)+' de pertes.',42,165,11,ink);
    section('Batterie initiale, sans remplacement',250);
    text('Baisse de capacité : '+pct(c.batteryFade)+' par an. Projection de capacité, sans garantie de fonctionnement sur toute la durée.',42,280,10,muted);
    [0,5,10,15,20,30].forEach((year,i)=>{
      const h=batteryHealth(c,year);
      text((year?year+' ans':'Au départ')+' : '+pct(h.remaining)+' — '+kwh(h.capacity)+(c.preservation?' ; accessible : '+kwh(h.usable):''),42,330+i*35,11,ink);
    });
  }
  const range=doc.bufferedPageRange();
  for(let i=0;i<range.count;i++){doc.switchToPage(i);text('Pingouin Solaire',42,790,8,muted);text((i+1)+' / '+range.count,510,790,8,muted,43);}
  doc.end();return done;
}
