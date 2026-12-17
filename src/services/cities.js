export async function searchCities(query,{signal,fetcher=fetch}={}){
 const q=query.trim();if(q.length<2||q.length>100)throw Error('Saisissez au moins deux caractères.');
 signal?.throwIfAborted();
 const response=await fetcher('/api/communes?'+new URLSearchParams({q}),{signal});
 let data;try{data=await response.json();}catch{throw Error('Recherche de communes indisponible.');}
 if(!response.ok)throw Error(data.error||'Recherche de communes indisponible.');
 if(!Array.isArray(data))throw Error('Recherche de communes indisponible.');
 return data;
}
