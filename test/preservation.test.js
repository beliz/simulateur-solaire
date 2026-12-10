import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState} from '../src/data/defaults.js';
import {calculateYear,simulate} from '../src/domain/simulation.js';
import {TARIFF_HISTORY,tariffScenario} from '../src/data/tariffs.js';
import {tariffChart} from '../src/ui/input-charts.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
test('20–80 : 60 % accessibles, cycles partiels et conservation des flux',()=>{
 const c={...freshState(),preservation:true,capacity:10,socMin:20,socMax:80,production:Array(12).fill(1000),consumption:Array(12).fill(2000),directRate:0,batteryRate:1,batteryFade:0};
 const r=calculateYear(c);near(r.effectiveCapacity,6);near(r.months[0].battery,31*6);near(r.cycles,365*.6);
 for(const m of r.months){near(m.production,m.direct+m.battery+m.losses+m.unused);near(m.charge*c.efficiency,m.battery);}
 const narrow=calculateYear({...c,socMin:40,socMax:60});assert.ok(narrow.totals.battery<r.totals.battery);
 assert.throws(()=>calculateYear({...c,socMin:80,socMax:20}));
 near(calculateYear({...c,batteryEnabled:false}).totals.battery,0);
});
test('Seul le nouveau vieillissement des panneaux s’applique, sans l’ancien taux enregistré',()=>{
 const c={...freshState(),degradation:.1,batteryFade:0};
 near(calculateYear(c,20).totals.production,calculateYear(c,1).totals.production*Math.pow(1-c.panelFade,19));
});
test('Historique 2000–2026 et scénario 2027 cohérent avec les finances',()=>{
 assert.equal(TARIFF_HISTORY.length,27);assert.equal(TARIFF_HISTORY[0].year,2000);assert.equal(TARIFF_HISTORY.at(-1).year,2026);
 const c={...freshState(),price:.21,priceGrowth:.04,studyYears:30},projection=tariffScenario(c.price,c.priceGrowth),r=simulate(c);
 assert.equal(projection[0].year,2027);for(let i=0;i<30;i++)near(projection[i].value,r.rows[i+1].price);
 assert.match(tariffChart(TARIFF_HISTORY,projection),/stroke-dasharray/);
});
