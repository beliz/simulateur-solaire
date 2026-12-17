import {searchCities} from '../services/cities.js';
export function setupCitySearch({onSelect,root=document,search=searchCities}){
  const $=id=>root.getElementById(id),input=$('city-query'),button=$('city-search-button'),status=$('city-status'),list=$('city-results');
  let controller=null,version=0,timer=null;
  input.addEventListener('input',()=>{version++;controller?.abort();clearTimeout(timer);list.replaceChildren();status.textContent='';button.disabled=false;if(input.value.trim().length>=2)timer=setTimeout(run,180);});
  async function run(){
    clearTimeout(timer);
    const query=input.value.trim(),current=++version;controller?.abort();controller=new AbortController();list.replaceChildren();
    if(query.length<2){status.textContent='Saisissez au moins deux caractères ou un code postal.';return;}
    button.disabled=true;status.textContent='';
    const request=controller;
    const timeout=setTimeout(()=>request.abort(),30000);
    try{
      const cities=await search(query,{signal:request.signal});if(current!==version)return;
      status.textContent=cities.length?'Sélectionnez une commune.':'Aucune commune trouvée. Essayez un autre nom ou un code postal.';
      for(const city of cities){const li=root.createElement('li'),choose=root.createElement('button');choose.type='button';choose.className='quiet';choose.textContent=city.name+(city.postal?' — '+city.postal:'')+(city.department?' · '+city.department:'');choose.addEventListener('click',()=>{version++;onSelect(city);input.value=city.name;list.replaceChildren();status.textContent='';button.disabled=false;});li.append(choose);list.append(li);}
    }catch(error){if(current===version)status.textContent=error.name==='AbortError'?'La recherche a expiré. Réessayez plus tard.':error.message;}
    finally{clearTimeout(timeout);if(current===version)button.disabled=false;}
  }
  button.addEventListener('click',run);input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();run();}});
}
