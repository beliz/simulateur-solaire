import {CATALOG,productLink} from '../data/catalog.js';
export const kitLabel=p=>p.id==='custom'?p.label:'EcoFlow '+p.model+' · '+(p.location?.panelCount?p.location.panelCount+' × '+p.location.panelWatts+' Wc':'sans panneaux')+' · '+(p.nominalUnitKWh*p.batteryCount).toLocaleString('fr-FR',{maximumFractionDigits:2})+' kWh ('+(Number.isFinite(p.price)?p.price.toLocaleString('fr-FR')+' €':'prix à renseigner')+')';
export function setupKits(root,onSelect){
  const cards=[];
  for(const host of root.querySelectorAll('[data-kit-picker]')){
    host.replaceChildren();host.classList.add('kit-picker');
    const select=document.createElement('select'),caption=document.createElement('label'),card=document.createElement('div');
    select.id=host.dataset.kitPicker==='panels'?'preset':'preset-'+host.dataset.kitPicker;caption.htmlFor=select.id;caption.textContent='Kit préconfiguré';
    select.replaceChildren(...CATALOG.map(p=>new Option(kitLabel(p),p.id)));
    select.addEventListener('change',()=>onSelect(select.value));card.className='kit-card';
    host.append(caption,select,card);cards.push({select,card});
  }
  return {sync(id){
    const p=CATALOG.find(p=>p.id===id)||CATALOG[0];
    for(const {select,card} of cards){
      select.value=p.id;if(card.dataset.id===p.id)continue;card.dataset.id=p.id;card.replaceChildren();
      if(p.id==='custom')continue;
      if(p.image){const img=document.createElement('img');img.src=p.image;img.alt=p.label;img.loading='lazy';card.append(img);}
      const target=productLink(p);if(target){const link=document.createElement('a');link.href=target.url;link.target='_blank';link.rel=target.affiliated?'sponsored noopener noreferrer':'noopener noreferrer';link.className='product-link';link.textContent='Voir sur le site du Fabricant ↗';card.append(link);}
    }
  }};
}
