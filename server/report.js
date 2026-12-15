import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {simulate} from '../src/domain/simulation.js';
import {parsePvgisParams} from './pvgis.js';
import {locationKey,pvgisLocation} from '../src/services/pvgis.js';

export function validateReport(c){
  simulate(c);
  if(!c.location) throw Error('Configuration des panneaux manquante.');
  parsePvgisParams(new URLSearchParams(c.location));
  if(!Number.isInteger(c.batteryCount)||c.batteryCount<1||c.batteryCount>100) throw Error('Nombre de batteries invalide.');
  if(!['manual','pvgis'].includes(c.productionMode))throw Error('Source de production invalide.');
  if(c.productionMode==='pvgis' && (c.productionSource?.key!==locationKey(pvgisLocation(c))||!Array.isArray(c.productionSource.monthly)||c.production.some((v,i)=>v!==c.productionSource.monthly[i])))throw Error('Résultat PVGIS obsolète. Relancez la simulation.');
  return c;
}

const origin='https://simulation.invalid';
let active=0,linuxBinary;
async function launchBrowser(){
  if(process.env.CHROME_PATH)return chromium.launch({executablePath:process.env.CHROME_PATH});
  if(process.platform==='linux'){
    const {default:bundle}=await import('@sparticuz/chromium');
    linuxBinary??=bundle.executablePath().catch(error=>{linuxBinary=null;throw error;});
    return chromium.launch({executablePath:await linuxBinary});
  }
  if(process.platform==='win32'){
    try{return await chromium.launch({channel:'msedge'});}catch{}
  }
  return chromium.launch({channel:'chrome'});
}

// Only local application assets are served. No submitted markup, remote URLs,
// analytics, local storage, map tiles or new requests to PVGIS during export.
async function asset(route){
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  if(url.pathname==='/'){
    const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
    return route.fulfill({contentType:'text/html; charset=utf-8',body:html.replace('<script src="/src/app.js" type="module"></script>','')});
  }
  if(!/^\/src\/[a-zA-Z0-9_/-]+\.(js|css|svg)$/.test(url.pathname))return route.abort();
  const path=new URL('..'+url.pathname,import.meta.url);
  const type={js:'text/javascript',css:'text/css',svg:'image/svg+xml'}[url.pathname.split('.').pop()];
  return route.fulfill({body:await readFile(path),contentType:type+'; charset=utf-8'});
}

export async function generateReport(config){
  const state=validateReport(config);
  if(active>=2)throw Error('Deux exports sont déjà en cours. Réessayez dans quelques secondes.');
  active++;
  let browser;
  try{
    browser=await launchBrowser();
    const page=await browser.newPage({locale:'fr-FR',reducedMotion:'reduce',serviceWorkers:'block'});
    await page.route('**/*',asset);
    await page.goto(origin);
    await page.emulateMedia({media:'print'});
    await page.evaluate(async state=>{
      const [{renderResults},{simulate},{setupKits}]=await Promise.all([
        import('/src/ui/results.js'),import('/src/domain/simulation.js'),import('/src/ui/kits.js')
      ]);
      const $=id=>document.getElementById(id);
      const result=simulate(state);
      const panel=$('panel-simulation');
      document.body.replaceChildren(document.querySelector('.topbar'),panel);
      panel.hidden=false;
      $('simulation-results').hidden=false;
      $('simulation-empty').hidden=true;
      $('studyYears').value=state.studyYears??'auto';
      setupKits(panel).sync(state);
      renderResults(state,result);
      panel.querySelector('details').open=true;
      await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode();}));
      await document.fonts.ready;
    },state);
    return await page.pdf({format:'A4',printBackground:true,scale:.72,margin:{top:'10mm',bottom:'12mm',left:'10mm',right:'10mm'}});
  }catch(error){
    console.error('Échec du rendu PDF',error.message);
    throw Error('Rendu indisponible. Vérifiez le navigateur installé sur le serveur.');
  }finally{
    try{await browser?.close();}finally{active--;}
  }
}
