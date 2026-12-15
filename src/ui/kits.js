import {CATALOG,productLink} from '../data/catalog.js';
import {installation} from '../domain/report.js';
import {photos} from '../data/photos.js';

function kitSummary(rows){
 const summary=document.createElement('dl');
 for(const [label,value] of rows){
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=label;dd.textContent=value;summary.append(dt,dd);
 }
 return summary;
}
export const kitLabel=p=>p.id==='custom'?p.label:
  p.kind==='panels'?p.label+' ('+p.price.toLocaleString('fr-FR')+' €)':(p.brand||'Autre marque')+' '+(p.model||p.label)+' · '+(p.location?.panelCount?p.location.panelCount+' × '+p.location.panelWatts+' Wc':'sans panneaux')+' · '+(p.capacity??p.nominalUnitKWh*p.batteryCount).toLocaleString('fr-FR',{maximumFractionDigits:2})+' kWh ('+(Number.isFinite(p.price)?p.price.toLocaleString('fr-FR')+' €':'prix à renseigner')+')';
export function groupKits(catalog=CATALOG){
 const groups=new Map();
 for(const product of catalog){
  if(product.id==='custom')continue;
  const brand=(product.brand?.trim()||'Autres marques')+(product.kind==='panels'?' · Panneaux seuls':'');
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
    select.id=host.dataset.kitPicker==='panels'?'preset':'preset-'+host.dataset.kitPicker;caption.htmlFor=select.id;caption.textContent='Configuration';
    const custom=CATALOG.find(p=>p.id==='custom');
    if(custom)select.append(new Option(kitLabel(custom),custom.id));
    for(const {brand,products} of groupKits()){
      const group=document.createElement('optgroup');group.label=brand;
      group.append(...products.map(p=>new Option(kitLabel(p),p.id)));select.append(group);
    }
    select.addEventListener('change',()=>onSelect(select.value));card.className='kit-card';
    host.append(caption,select,card);cards.push({select,card});
  }
  cards.push({card:document.getElementById('result-kit')});
  return {sync(state){
    const {product:p,rows}=installation(state);
    const key=JSON.stringify([p.id,rows]);

    for(const {select,card} of cards){
      if(select)select.value=p.id;
      if(card.dataset.summary===key)continue;
      card.dataset.summary=key;card.replaceChildren();

      const body=document.createElement('div'),heading=document.createElement('h3');
      heading.textContent=p.label;
      body.append(heading,kitSummary(rows));card.append(body);
      if(p.kind==='panels'){
        const note=document.createElement('p');note.className='hint';
        note.textContent='Panneaux seuls. Onduleur et batterie vendus séparément.';
        body.append(note);
      }
      const image=photos[p.id]||p.image;
      if(image){const img=document.createElement('img');img.src=image;img.alt=p.id==='custom'?'Pingouin bricoleur avec panneaux solaires, batterie et onduleur':p.label;img.loading=select?'lazy':'eager';card.append(img);}
      const target=productLink(p);if(target){const link=document.createElement('a');link.href=target.url;link.target='_blank';link.rel=target.affiliated?'sponsored noopener noreferrer':'noopener noreferrer';link.className='product-link';link.textContent=p.kind==='panels'?'Vérifier le prix des panneaux ↗':'Vérifier le prix de ce kit ↗';card.append(link);}
    }
  }};
}
