/** Optional map adapter. Form inputs remain usable if Leaflet or tiles fail. */
import {DEFAULT_STATE} from '../data/defaults.js';
export function setupLocationMap({container,status,latInput,lonInput,centerButton}) {
  let map=null,marker=null;
  const read=()=>({lat:latInput.valueAsNumber,lon:lonInput.valueAsNumber});
  const valid=p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180;
  function sync(p=read(),force=false,zoom=null){
    if(!map||!valid(p))return;
    const previous=marker.getLatLng();
    if(force||previous.lat!==p.lat||previous.lng!==p.lon){
      marker.setLatLng([p.lat,p.lon]);if(zoom!==null)map.setView([p.lat,p.lon],zoom,{animate:false});else map.panTo([p.lat,p.lon],{animate:false});
    }
  }
  function choose(latlng){
    const p=latlng.wrap();
    latInput.value=Math.max(-90,Math.min(90,p.lat)).toFixed(6);
    lonInput.value=p.lng.toFixed(6);
    // Both coordinates are updated atomically before invalidating cached results.
    latInput.dispatchEvent(new Event('input',{bubbles:true}));
    sync();
  }
  centerButton.addEventListener('click',()=>sync(read(),true));
  import('../vendor/leaflet/leaflet.js').then(L=>{
    const p=read();
    map=L.map(container,{scrollWheelZoom:false,worldCopyJump:true,minZoom:2,maxZoom:19});
    map.setView(valid(p)?[p.lat,p.lon]:[DEFAULT_STATE.location.lat,DEFAULT_STATE.location.lon],11);
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    status.textContent="Cliquez sur la carte pour placer le lieu d'installation des panneaux. Utilisez + et − pour zoomer.";
    tiles.on('tileerror',()=>{status.textContent='Le fond de carte est indisponible. Vous pouvez toujours saisir la latitude et la longitude.';});
    marker=L.marker(map.getCenter(),{draggable:true,title:'Emplacement des panneaux',
      icon:L.divIcon({className:'location-pin',iconSize:[24,24],iconAnchor:[12,12]})}).addTo(map);
    map.on('click',e=>choose(e.latlng));
    marker.on('dragend',()=>choose(marker.getLatLng()));
    // Covers tab switches and responsive resizing without coupling to the tabs module.
    new ResizeObserver(()=>{if(container.clientWidth&&container.clientHeight)map.invalidateSize({pan:false});}).observe(container);
  }).catch(()=>{status.textContent='La carte n’a pas pu être chargée. Saisissez les coordonnées ci-dessous.';});
  return {sync};
}
