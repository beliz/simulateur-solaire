// Base 6 kVA, euros TTC/kWh hors abonnement. No interpolation.
// 2000–2011: annual Pégase data reproduced by IPP (metadata explicitly says euros, including 2000–2001).
// 2005 carries forward the unchanged 2004 entry in IPP's dated parameter table.
// 2012–2026: last tariff revision in each year, official CRE Option_Base.csv downloaded on 2026-12-08.
export const TARIFF_SOURCES=[
{label:'IPP / Pégase : données annuelles anciennes et barèmes',url:'https://baremes.ipp.eu/parameters/tarifs-reglementes-energie/tarifs_energie.tarifs_reglementes_edf.prix_unitaire_base_edf_ttc/table/'},
{label:'CRE : historique officiel depuis 2012',url:'https://www.cre.fr/documents/open-data/historique-des-tarifs-reglementes-de-vente-delectricite-pour-les-consommateurs-residentiels.html'}];
export const TARIFF_HISTORY=[.1028,.1023,.1032,.1043,.1057,.1057,.1064,.1079,.1094,.1096,.1089,.1168,.1263,.1329,.1401,.1437,.1503,.1466,.1450,.1524,.1557,.1558,.1740,.2276,.2516,.1952,.2001].map((value,i)=>({year:2000+i,value}));
export function tariffScenario(price,growth){
 if(!Number.isFinite(price)||price<0||price>10||!Number.isFinite(growth)||growth<-.2||growth>.2)return [];
 // 2027 = first simulation year; same convention as financial simulation.
 return Array.from({length:30},(_,i)=>({year:2027+i,value:price*(1+growth)**i}));
}
