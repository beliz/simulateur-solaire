/** Repères documentés, revus le 28 novembre 2026. Pas de taux national garanti. */
export const SOURCES={
  hespul:{label:'Hespul · simulations AutoCalSol (INES)',url:'https://evaluer-mon-devis.photovoltaique.info/'},
  ademe:{label:'ADEME · avis de janvier 2025',url:'https://www.ademe.fr/wp-content/uploads/2025/01/avis-ademe-autoconsommation-photovoltaique_-janvier-2025.pdf'},
  edf:{label:'EDF solutions solaires · repères commerciaux',url:'https://www.edf-solutions-solaires.com/guide-solaire/panneau-solaire-autoconsommation/'},
  nrel:{label:'Jordan & Kurtz, 2013 · revue scientifique NREL',url:'https://research-hub.nlr.gov/en/publications/photovoltaic-degradation-rates-an-analytical-review-2/'},
  lifetime:{label:'Ministère de la Transition écologique · solaire',url:'https://www.ecologie.gouv.fr/politiques-publiques/solaire'}
};
export const HESPUL_EXAMPLES=[
  {consumption:4000,at3:'35–40 %',at6:'20–25 %'},
  {consumption:5000,at3:'40–50 %',at6:'25–30 %'},
  {consumption:7500,at3:'50–60 %',at6:'30–35 %'}
];
