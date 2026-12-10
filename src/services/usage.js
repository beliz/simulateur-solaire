export function trackUsage(event){
 try{
  const day=new Date().toISOString().slice(0,10),key='solaire:visitor',saved=JSON.parse(localStorage.getItem(key)||'null');
  const visitor=saved?.day===day?saved.id:crypto.randomUUID();localStorage.setItem(key,JSON.stringify({day,id:visitor}));
  fetch('/api/usage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({event,visitor}),keepalive:true}).catch(()=>{});
 }catch{}
}
