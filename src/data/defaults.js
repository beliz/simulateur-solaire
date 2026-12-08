import {distributeAnnual} from '../domain/simulation.js';
export const SCHEMA_VERSION=1;
export const DEFAULT_STATE={
  version:SCHEMA_VERSION,studyYears:10,panelLifetimeYears:30,batteryLifetimeCycles:6000,batteryCount:1,catalogId:'custom',annual:6000,profile:'electric',consumptionMode:'annual',
  evMode:'none',evKm:12000,evEfficiency:20,evHomeShare:100,
  baseConsumption:distributeAnnual(6000,'electric'),consumption:distributeAnnual(6000,'electric'),
  productionMode:'manual',
  // Illustrative monthly distribution, explicitly labelled; NOT a PVGIS result.
  production:[120,180,300,390,450,470,480,420,330,240,140,100],
  location:{lat:46.6,lon:4.3,tilt:30,azimuth:180,panelCount:8,panelWatts:400,loss:14},
  productionSource:null,
  directRate:0.30,batteryRate:0.20,batteryEnabled:true,efficiency:0.90,capacity:5,
  solarCost:3000,batteryCost:2000,price:0.25,
  pricingMode:'detailed',kitCost:5000,inverterType:'panels',inverterCost:0,accessoriesCost:0,
  preservation:false,socMin:20,socMax:80,degradation:0,batteryFade:0.02,priceGrowth:0,replacementMode:'none',replacementCost:2000,
};
export const freshState=()=>structuredClone(DEFAULT_STATE);
