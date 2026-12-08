# Sources et interprétation — 28 novembre 2026

## Taux d’autoconsommation en France

Le dénominateur est la production solaire. L’autonomie (ou autoproduction) porte sur les besoins du logement : les deux ne sont pas interchangeables. Nos curseurs représentent l’énergie utile, après pertes de batterie.

- [Hespul / Photovoltaique.info](https://evaluer-mon-devis.photovoltaique.info/) publie des simulations AutoCalSol (INES), pas une moyenne nationale mesurée. Pour 5 000 kWh/an : 40–50 % à 3 kWc, 25–30 % à 6 kWc. La borne haute correspond davantage aux usages de jour et d’été ; la basse aux usages de nuit et d’hiver. Ce n’est pas une mesure avant/après pilotage d’un même foyer.
- [ADEME, avis janvier 2025](https://www.ademe.fr/wp-content/uploads/2025/01/avis-ademe-autoconsommation-photovoltaique_-janvier-2025.pdf) : privilégier la synchronisation des usages, notamment eau chaude et véhicule électrique. Ce document ne donne pas un gain universel en points après optimisation. Nous n’en inventons pas.
- [EDF solutions solaires](https://www.edf-solutions-solaires.com/guide-solaire/panneau-solaire-autoconsommation/), page mise à jour le 12 novembre 2026 : ordre de grandeur annoncé de 30–40 % sans pilotage ni stockage, 70–80 % avec batterie adaptée. Source commerciale, sans protocole de mesure national présenté. Ces valeurs restent des repères conditionnels ; leur périmètre de pertes n’est pas détaillé.

Conséquence : pas de taux garanti choisi automatiquement selon la simple présence d’une batterie. L’utilisateur règle ses hypothèses. Tester 70 % utiles au total avec 30 % directs implique 40 % supplémentaires via batterie. Le bilan mensuel peut plafonner ces valeurs ; cela ne valide pas la faisabilité horaire.

## Dégradation et longévité

- [Jordan & Kurtz, 2013, Photovoltaic Degradation Rates — An Analytical Review](https://doi.org/10.1002/pip.1182), [notice du laboratoire](https://research-hub.nlr.gov/en/publications/photovoltaic-degradation-rates-an-analytical-review-2/) : près de 2 000 taux rapportés, médiane 0,5 %/an. Ensemble historique international de modules et systèmes, pas une estimation spécifique aux panneaux récents installés en France.
- [Ministère de la Transition écologique](https://www.ecologie.gouv.fr/politiques-publiques/solaire) : durée estimée de 25 à 30 ans pour les technologies cristallines. Ne signifie pas une panne à 30 ans.

À 0,5 % de diminution composée par an, après 10 / 20 / 30 années révolues, la puissance relative est environ 95,1 / 90,5 / 86,0 %. Le modèle commence sans dégradation en année 1 ; son année 30 comporte 29 diminutions. Le défaut de 0,5 % est modifiable selon la documentation du matériel. Une garantie de puissance minimale n’est pas une prédiction de la dégradation moyenne.

## Batterie et seuil de cycles

Les caractéristiques constructeur EcoFlow et leur date sont dans le catalogue. « 6 000 cycles à 70 % de capacité » ne signifie pas batterie morte au cycle 6 001. Notre arrêt au seuil renseigné est une convention de retrait économique explicitée dans l’interface et le PDF. Le vieillissement calendaire simplifié est renseigné séparément. Aucune simulation horaire ou garantie de taux à partir d’une capacité n’est prétendue.


## Repères ajoutés le 8 décembre 2026

- EDF, « Bien estimer votre consommation d’électricité », actualisé le 02/02/2026 : https://particulier.edf.fr/fr/accueil/guide-energie/electricite/estimation-consommation-electricite.html — exemples 2 personnes / 70 m² (3 200 kWh usages courants ; 8 200 tout électrique) et 4 personnes / 120 m² (5 800 ; 12 000). Aucune prétention de moyenne nationale par taille de foyer.
- EDF solutions solaires : https://www.edf-solutions-solaires.com/guide-solaire/inclinaison-panneaux-solaires/ — France métropolitaine, sud, optimum annuel 30–35°, inclinaison vers 60° pour favoriser l’hiver. Améliorer l’autoconsommation reste dépendant des usages.
- JRC, PVGIS §5.2.5 : https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/general-information/data-sources-calculation-methods_en — recommandation 14 % incluant le vieillissement moyen. Ne pas présenter ces 14 % comme uniquement les pertes d’un onduleur neuf. Le cumul avec la dégradation annuelle est signalé, sans correction numérique automatique non documentée.
- Véhicule : 20 kWh/100 km à la prise est un exemple de saisie modifiable, pas une statistique sourcée ; aucune augmentation automatique du taux direct.
