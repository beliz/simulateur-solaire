import {count} from './observability.js';
import {setTimeout as delay} from 'node:timers/promises';
const RETRYABLE=new Set([429,529,502,503,504]);
export function retryDelay(value,now){
  if(!value)return 0;
  const seconds=Number(value);
  return Number.isFinite(seconds)?Math.max(0,seconds*1000):Math.max(0,Date.parse(value)-now)||0;
}
export function createPvgisRequester({fetcher=fetch,now=Date.now,sleep=(ms,signal)=>delay(ms,undefined,{signal}),random=Math.random}={}){
  // Shared per server process, including retries. No IP rotation or quota bypass.
  let nextStart=0;
  return async function request(url){
    const signal=AbortSignal.timeout(25000),deadline=now()+25000;
    for(let attempt=0;attempt<3;attempt++){
      while(now()<nextStart){
        if(nextStart>=deadline)throw Error('PVGIS demande de patienter. Réessayez dans quelques instants.');
        await sleep(nextStart-now(),signal);signal.throwIfAborted();
      }
      signal.throwIfAborted();nextStart=now()+125; // max 8 request starts / second
      let response;
      try{count('upstreamAttempts');response=await fetcher(url,{signal,headers:{Accept:'application/json'}});}
      catch(error){
        count('upstreamNetworkErrors');
        signal.throwIfAborted();
        if(attempt===2)throw Error('Connexion à PVGIS impossible après trois tentatives. Réessayez plus tard.');
        await sleep(500*2**attempt+Math.floor(random()*250),signal);continue;
      }
      if(response.ok){count('upstreamSuccesses');return response;}
      count('upstreamHttpErrors');
      const retry=RETRYABLE.has(response.status);
      const pause=Math.max(500*2**attempt+Math.floor(random()*250),retryDelay(response.headers.get('retry-after'),now()));
      await response.body?.cancel();
      if(retry)nextStart=Math.max(nextStart,now()+pause);
      if(!retry||attempt===2||now()+pause>=deadline)throw Error('PVGIS est '+(retry?'temporairement indisponible':'en erreur')+' ('+response.status+'). Réessayez plus tard ou utilisez une production mensuelle connue.');
    }
  };
}
export const requestPvgis=createPvgisRequester();
