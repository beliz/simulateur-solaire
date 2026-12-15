import {DEFAULT_BATTERY_YEARS} from '../domain/battery-health.js';
import {distributeAnnual} from '../domain/simulation.js';
// Configuration des nouveaux projets et du bouton Réinitialiser.
// Taux en fractions (0.03 = 3 %), prix TTC en euros, énergie en kWh.
const annual=6000, profile='electric';
export const SCHEMA_VERSION=1;
export const DEFAULT_STATE={
  version:SCHEMA_VERSION,capacityCatalogVersion:1,studyYears:'auto',batteryLifetimeYears:DEFAULT_BATTERY_YEARS,panelLifetimeYears:30,batteryLifetimeCycles:6000,batteryCount:1,catalogId:'custom',annual,profile,consumptionMode:'annual',
  baseConsumption:distributeAnnual(annual,profile),consumption:distributeAnnual(annual,profile),
  productionMode:'pvgis',
  // Illustrative monthly distribution, explicitly labelled; NOT a PVGIS result.
  production:[120,180,300,390,450,470,480,420,330,240,140,100],
  location:{lat:45.86156,lon:3.30187,tilt:30,azimuth:180,panelCount:8,panelWatts:400,loss:0},
  selfUseRateVersion:2,lossModelVersion:2,panelFade:0.005,inverterLoss:0.035,productionSource:null,city:null,productionHistory:[],
  directRate:0.30,batteryRate:0.40,batteryEnabled:true,efficiency:0.85,capacity:5,
  solarCost:3000,batteryCost:2000,price:0.2001,
  pricingMode:'detailed',kitCost:5000,inverterType:'panels',inverterCost:0,accessoriesCost:0,
  preservation:false,socMin:20,socMax:80,degradation:0,batteryFade:0.025,priceGrowth:0.03,replacementMode:'none',replacementCost:2000,
};
export const freshState=()=>structuredClone(DEFAULT_STATE);
