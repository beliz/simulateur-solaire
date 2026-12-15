/** Catalogue éditable : une entrée par kit. affiliateUrl vide = lien fabricant sans affiliation.
 * Ne jamais inventer une URL partenaire : coller ici le lien fourni par votre programme.
 * Les capacités reprennent les valeurs annoncées par le fabricant.
 */
const source='https://fr.ecoflow.com/collections/all-products/products/stream-ultra-pro';
const common={brand:'EcoFlow',verifiedAt:'2026-11-28',source,archived:true,affiliateUrl:'',chemistry:'LFP',nominalUnitKWh:1.92,usableFraction:1,cycles:6000,capacityRetention:0.7,gridOutputW:800};
export const PRODUCTS=[
  {...common,id:'ecoflow-pro-900',label:'EcoFlow STREAM Pro · 2 × 450 Wc',model:'STREAM Pro',location:{panelCount:2,panelWatts:450},batteryCount:1,capacity:1.92,pvInputW:1500},
  {...common,id:'ecoflow-ultra-1800',label:'EcoFlow STREAM Ultra · 4 × 450 Wc',model:'STREAM Ultra',location:{panelCount:4,panelWatts:450},batteryCount:1,capacity:1.92,pvInputW:2000},
  {...common,id:'ecoflow-ultra-ac-1800',label:'EcoFlow STREAM Ultra + AC Pro · 4 × 450 Wc',model:'STREAM Ultra + STREAM AC Pro',location:{panelCount:4,panelWatts:450},batteryCount:2,capacity:3.84,pvInputW:2000},
];

// Lots affichés dans les galeries officielles, consultées le 08/12/2026.
const stream5000=[["5000","STREAM 5000",0,1,"ecoflow-stream-5000-1253200178_1240x1240.webp?v=1786013591"],["5000-eb","STREAM 5000 + extension",0,2,"ecoflow-stream-5000-1253200179_1240x1240.webp?v=1786013557"],["5000-4","STREAM 5000",4,1,"ecoflow-stream-5000-1253200182_1240x1240.webp?v=1786013501"],["5000-8","STREAM 5000",8,1,"ecoflow-stream-5000-1253200183_1240x1240.webp?v=1786013530"],["5000-eb-8","STREAM 5000 + extension",8,2,"ecoflow-stream-5000-1253200180_1240x1240.webp?v=1786013439"],["5000-2eb-8","STREAM 5000 + 2 extensions",8,3,"ecoflow-stream-5000-1255858459_1240x1240.webp?v=1787741291"],["ac5000","STREAM AC 5000",0,1,"ecoflow-stream-ac-5000-1246106349_1240x1240.webp?v=1782449471"],["ac5000-eb","STREAM AC 5000 + extension",0,2,"ecoflow-stream-ac-5000-1246106348_1240x1240.webp?v=1782449438"],["ac5000-2eb","STREAM AC 5000 + 2 extensions",0,3,"ecoflow-stream-ac-5000-1246106347_1240x1240.webp?v=1782449412"],["2ac5000","2 × STREAM AC 5000",0,2,"ecoflow-stream-ac-5000-1255636866_1240x1240.png?v=1787575750"]];
PRODUCTS.push(...stream5000.map(([id,model,panels,batteries,image])=>{
 const ac=model.includes('AC'),url='https://fr.ecoflow.com/products/'+(ac?'stream-ac-solar-battery':'stream-series-solar-battery');
 return {id:'ecoflow-'+id,label:'EcoFlow '+model,model,brand:'EcoFlow',verifiedAt:'2026-12-08',source:url,productUrl:url,affiliateUrl:'',image:'https://fr.ecoflow.com/cdn/shop/files/'+image,chemistry:'LFP',nominalUnitKWh:5.024,usableFraction:1,capacity:Number((batteries*5.024).toFixed(4)),batteryCount:batteries,cycles:10000,capacityRetention:.6,inverterType:ac?'standalone':'battery',location:panels?{panelCount:panels,panelWatts:500}:null,pvInputW:ac?0:5000,gridOutputW:ac&&batteries===1?2500:3000};
}));

const legacyImages=['ecoflow-stream-ultra-pro-1167013291_530x530.png?v=1748749323','ecoflow-stream-ultra-pro-max-1174678951_530x530.png?v=1761567319','ecoflow-stream-ultra-pro-max-1182456156_530x530.png?v=1770347165'];
PRODUCTS.slice(0,3).forEach((p,i)=>{p.image='https://fr.ecoflow.com/cdn/shop/files/'+legacyImages[i];});

// Prix TTC vérifiés dans le catalogue français le 15/12/2026.
// null = variante historique sans prix public vérifiable, jamais un prix nul.
const prices={'ecoflow-5000':1699,'ecoflow-5000-eb':2798,'ecoflow-5000-4':2199,'ecoflow-5000-8':2899,'ecoflow-5000-eb-8':3858,'ecoflow-5000-2eb-8':5259,'ecoflow-ac5000':1499,'ecoflow-ac5000-eb':2698,'ecoflow-ac5000-2eb':3897,'ecoflow-2ac5000':2998};
PRODUCTS.forEach(p=>{p.price=prices[p.id]??null;p.priceCheckedAt=null;});

// Identifiants des variantes vérifiés dans le catalogue français du fabricant.
const variants={
  '5000':'53725498245467','5000-4':'53725498278235','5000-8':'53725498311003',
  '5000-eb':'53725498343771','5000-eb-8':'53725498376539','5000-2eb-8':'53725498442075',
  'ac5000':'53445676564827','ac5000-eb':'53445676597595','ac5000-2eb':'53445676630363','2ac5000':'53870836187483'
};
for(const product of PRODUCTS){
  const variant=variants[product.id.slice('ecoflow-'.length)];
  if(variant){
    product.productUrl+='?variant='+variant;
    product.priceCheckedAt='2026-12-15';
  }
}
