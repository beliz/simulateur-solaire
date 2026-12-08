export async function searchCities(query,{signal,fetcher=fetch}={}){
  const q=query.trim();if(q.length<2||q.length>100)throw Error('Saisissez au moins deux caractères.');
  const params=new URLSearchParams({fields:'nom,code,codesPostaux,centre,departement',format:'json',limit:'8',boost:'population'});
  params.set(/^\d{5}$/.test(q)?'codePostal':'nom',q);
  const response=await fetcher('https://geo.api.gouv.fr/communes?'+params,{signal});
  if(!response.ok)throw Error('Recherche indisponible ('+response.status+'). Saisissez les coordonnées ou utilisez la carte.');
  const body=await response.json();if(!Array.isArray(body))throw Error('Réponse de recherche invalide.');
  return body.filter(c=>typeof c.nom==='string'&&c.centre?.coordinates?.length===2&&c.centre.coordinates.every(Number.isFinite)&&Math.abs(c.centre.coordinates[0])<=180&&Math.abs(c.centre.coordinates[1])<=90).slice(0,8).map(c=>({name:c.nom,code:c.code,postal:(c.codesPostaux||[]).join(', '),department:c.departement?.nom||'',lat:c.centre.coordinates[1],lon:c.centre.coordinates[0]}));
}
