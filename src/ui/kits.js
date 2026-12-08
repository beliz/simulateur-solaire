import {CATALOG,productLink} from '../data/catalog.js';
const label=p=>p.id==='custom'?p.label:'EcoFlow '+p.model+' · '+(p.location?.panelCount?p.location.panelCount+' panneaux × '+p.location.panelWatts+' Wc':'sans panneaux inclus')+' · '+(p.nominalUnitKWh*p.batteryCount).toLocaleString('fr-FR',{maximumFractionDigits:2})+' kWh nominaux';
export function setupKits(root,onSelect){
  const cards=[];
  for(const host of root.querySelectorAll('[data-kit-picker]')){
    host.replaceChildren();host.classList.add('kit-picker');
    const select=document.createElement('select'),caption=document.createElement('label'),details=document.createElement('details'),summary=document.createElement('summary'),options=document.createElement('div'),preview=document.createElement('div'),card=document.createElement('div');
    select.id=host.dataset.kitPicker==='panels'?'preset':'preset-'+host.dataset.kitPicker;caption.htmlFor=select.id;caption.textContent='Choisir un kit';
    select.replaceChildren(...CATALOG.map(p=>new Option(label(p),p.id)));
    select.addEventListener('change',()=>onSelect(select.value));
    summary.textContent='Parcourir les kits avec leurs photos';options.className='kit-options';preview.className='kit-preview';card.className='kit-card';
    function show(target,p){
      target.replaceChildren();if(!p||p.id==='custom')return;
      if(p.image){const img=document.createElement('img');img.src=p.image;img.alt=p.label;img.loading='lazy';target.append(img);}
      const text=document.createElement('p');text.textContent=label(p);target.append(text);
    }
    for(const p of CATALOG.filter(p=>p.id!=='custom')){
      const button=document.createElement('button');button.type='button';button.className='kit-option';button.textContent=label(p);
      if(p.image){const img=document.createElement('img');img.src=p.image;img.alt='';img.loading='lazy';button.prepend(img);}
      button.addEventListener('mouseenter',()=>show(preview,p));button.addEventListener('focus',()=>show(preview,p));
      button.addEventListener('click',()=>{onSelect(p.id);details.open=false;select.focus();});options.append(button);
    }
    details.append(summary,preview,options);host.append(caption,select,details,card);cards.push({select,card,show});
  }
  return {sync(id){const p=CATALOG.find(p=>p.id===id)||CATALOG[0];for(const {select,card,show} of cards){select.value=p.id;if(card.dataset.id===p.id)continue;card.dataset.id=p.id;show(card,p);const target=productLink(p);if(target){const link=document.createElement('a');link.href=target.url;link.target='_blank';link.rel=target.affiliated?'sponsored noopener noreferrer':'noopener noreferrer';link.className='product-link';link.textContent='Voir sur le site du Fabricant ↗';card.append(link);}if(p.id!=='custom'){const note=document.createElement('p');note.className='hint';note.textContent='Prix conservés : renseignez votre devis. Capacité préremplie : '+p.capacity.toLocaleString('fr-FR')+' kWh utilisables (hypothèse modifiable). '+(p.location?.panelCount?'':'Panneaux de votre installation conservés. ')+(p.pvInputW===0?'Onduleur solaire externe nécessaire. ':'')+p.cycles.toLocaleString('fr-FR')+' cycles annoncés à '+Math.round(p.capacityRetention*100)+' % de capacité restante. Puissance de sortie non simulée.';card.append(note);}}}};
}
