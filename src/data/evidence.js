/** Repères scientifiques et institutionnels, revus le 10 décembre 2026. */
export const SOURCES={
 jrc:{label:'JRC — étude de 144 foyers (2014)',url:'https://publications.jrc.ec.europa.eu/repository/handle/JRC89291'},
 htw:{label:'HTW Berlin — hypothèses et dimensionnement',url:'https://solar.htw-berlin.de/faq-unabhaengigkeitsrechner/'},
 ageing:{label:'HTW Berlin — stockage résidentiel, 2026 (p. 49)',url:'https://solar.htw-berlin.de/wp-content/uploads/HTW-aquu-Stromspeicher-Inspektion-2026.pdf#page=49'},
 ademe:{label:'ADEME — avis de janvier 2025',url:'https://www.ademe.fr/wp-content/uploads/2025/01/avis-ademe-autoconsommation-photovoltaique_-janvier-2025.pdf'}
};
export const SELF_USE_SCENARIOS=[
 {direct:30,battery:20,label:'Batterie peu sollicitée'},
 {direct:30,battery:40,label:'Point de départ avec batterie'},
 {direct:30,battery:50,label:'Surplus et besoins du soir importants'}
];
