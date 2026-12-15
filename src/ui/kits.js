import {fmt,euro} from './format.js';

function kitSummary(product){
 const count=product.location?.panelCount||0;
 const batteries=product.batteryCount||0;
 const total=product.capacity??batteries*product.nominalUnitKWh;
 const summary=document.createElement('dl');
 const included=product.inverterIncluded??(product.inverterType!=='standalone');
 const rows=[
  ['Panneaux',count?count+' × '+fmt(product.location.panelWatts)+' Wc · '+fmt(count*product.location.panelWatts)+' Wc au total':'Aucun'],
  ['Stockage',batteries?batteries+' batterie'+(batteries>1?'s':'')+' · '+fmt(total,3)+' kWh au total':'Aucune batterie'],
  ['Onduleur solaire',included?'Inclus':'Non inclus'],
  ['Prix du kit',Number.isFinite(product.price)?euro(product.price):'À vérifier chez le fabricant']
 ];
 for(const [label,value] of rows){
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=label;dd.textContent=value;summary.append(dt,dd);
 }
 return summary;
}
import {CATALOG,productLink} from '../data/catalog.js';
export const kitLabel=p=>p.id==='custom'?p.label:(p.brand||'Autre marque')+' '+(p.model||p.label)+' · '+(p.location?.panelCount?p.location.panelCount+' × '+p.location.panelWatts+' Wc':'sans panneaux')+' · '+(p.capacity??p.nominalUnitKWh*p.batteryCount).toLocaleString('fr-FR',{maximumFractionDigits:2})+' kWh ('+(Number.isFinite(p.price)?p.price.toLocaleString('fr-FR')+' €':'prix à renseigner')+')';
export function groupKits(catalog=CATALOG){
 const groups=new Map();
 for(const product of catalog){
  if(product.id==='custom')continue;
  const brand=product.brand?.trim()||'Autres marques';
  if(!groups.has(brand))groups.set(brand,[]);
  groups.get(brand).push(product);
 }
 return [...groups].map(([brand,products])=>({brand,products}));
}
export function setupKits(root,onSelect){
  const cards=[];
  for(const host of root.querySelectorAll('[data-kit-picker]')){
    host.replaceChildren();host.classList.add('kit-picker');
    const select=document.createElement('select'),caption=document.createElement('label'),card=document.createElement('div');
    select.id=host.dataset.kitPicker==='panels'?'preset':'preset-'+host.dataset.kitPicker;caption.htmlFor=select.id;caption.textContent='Kit préconfiguré';
    const custom=CATALOG.find(p=>p.id==='custom');
    if(custom)select.append(new Option(kitLabel(custom),custom.id));
    for(const {brand,products} of groupKits()){
      const group=document.createElement('optgroup');group.label=brand;
      group.append(...products.map(p=>new Option(kitLabel(p),p.id)));select.append(group);
    }
    select.addEventListener('change',()=>onSelect(select.value));card.className='kit-card';
    host.append(caption,select,card);cards.push({select,card});
  }
  return {sync(id){
    const p=CATALOG.find(p=>p.id===id)||CATALOG[0];
    for(const {select,card} of cards){
      select.value=p.id;if(card.dataset.id===p.id)continue;card.dataset.id=p.id;card.replaceChildren();
      if(p.id==='custom')continue;
      card.append(kitSummary(p));
      if(p.image){const img=document.createElement('img');img.src=p.image;img.alt=p.label;img.loading='lazy';card.append(img);}
      const target=productLink(p);if(target){const link=document.createElement('a');link.href=target.url;link.target='_blank';link.rel=target.affiliated?'sponsored noopener noreferrer':'noopener noreferrer';link.className='product-link';link.textContent='Vérifier le prix de ce kit ↗';card.append(link);}
    }
  }};
}
