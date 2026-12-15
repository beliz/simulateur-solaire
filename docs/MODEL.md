# Modèle énergétique et financier v0.4

## Conventions

- Énergie : kWh ; capacité : kWh utilisables restituables ; puissance PV : kWc.
- Tous les taux sont des fractions entre 0 et 1 dans le domaine.
- a : taux direct demandé, b : part de production envoyée à la batterie, eta : rendement aller-retour.
- Les deux sliders ont le même dénominateur : production photovoltaïque.
- b désigne la part orientée vers la charge AVANT pertes de stockage. La restitution cible vaut b × production × eta.
- Les consommations mensuelles représentent toute la consommation du logement, pas le soutirage d’une maison déjà équipée.
- Deux profils mensuels indicatifs normalisés sont proposés, sans prétention statistique.

## Équations mensuelles

Pour P production et C consommation :

```
direct = min(P × a, C)
surplus = P - direct
besoin = C - direct
batterie = min(P × b × facteurVieillissementBatterie × eta, besoin, surplus × eta, cyclesRestants × capacitéEffective)
charge = batterie / eta
pertes = charge - batterie
surplusNonValorisé = surplus - charge
réseau = besoin - batterie
```

Lorsque la batterie est désactivée, batterie, charge et pertes sont nuls.

Identités vérifiées par les tests :

```
P = direct + batterie + pertes + surplusNonValorisé
C = direct + batterie + réseau
```

Le slider batterie est borné à 1-a, sans dépendre du rendement. Le moteur conserve ses propres plafonds pour accepter de manière sûre d’autres interfaces. Les taux retenus annuels sont les sommes des flux divisées par la somme des productions, pas une moyenne simple de pourcentages.

## Batterie

Cycles complets équivalents = énergie annuelle restituée / capacité utilisable restituable. C’est un indicateur de sollicitation exigée, pas une validation de faisabilité. Un avertissement apparaît au-delà de 365 cycles/an ; ce seuil n’est pas une limite physique universelle.

Aucun état de charge ni limite de puissance n’est simulé. Aucun stockage saisonnier. Pas de capacité déduite du nombre de cycles. Le seuil choisi de cycles est une convention de retrait économique : une spécification constructeur à 70 % ou 80 % de capacité restante n’est pas une date de panne.

Le vieillissement simplifié réduit à la fois capacité et restitution cible. Un remplacement restaure le facteur batterie à 1 ; le vieillissement reprend aux anniversaires du modèle annuel. Son coût est comptabilisé dans son année. Les paramètres d’origine sont repris.

## Finances

Année 0 : prix solaire négatif, plus coût de la batterie dans le scénario combiné.
Année n : production initiale × (1-dégradation)^(n-1).

Exactement : tarif(n) = prixInitial × (1 + croissanceTarif)^(n-1).

Économie brute = énergie solaire utile × prix du kWh.
Flux net panneaux = économie directe.
Flux net combiné = flux panneaux + économie batterie - remplacements.
Gain marginal batterie = cumul combiné - cumul panneaux.

Les trois bilans partagent les mêmes panneaux et le même taux direct. La première année n’est pas déjà dégradée. Les totaux ne sont pas arrondis avant calcul.

Amortissement : premier passage d’un bilan annuel négatif à positif, interpolé linéairement. C’est une approximation annuelle ; un coût de remplacement peut ramener le bilan en négatif ensuite. Pas de revenu d’injection, réduction d’abonnement, crédit, fiscalité, subvention automatique, actualisation ou inflation indépendante du tarif. Les paramètres sont des hypothèses, jamais des prédictions garanties.

## Production et provenance

Les valeurs par défaut sont illustratives. En mode manuel, aucun rendement géographique n’est deviné. En mode PVGIS, le résultat est attaché à une clé comprenant commune, orientation, inclinaison et puissance. Modifier ces paramètres rend le résultat obsolète et masque le bilan jusqu’au nouveau calcul. Le repère GPS précis ne change pas le centre de commune utilisé. Les pertes sont appliquées localement, sans nouvel appel PVGIS. La date et les paramètres du résultat sont conservés localement.

## Horizon et durées de vie (v0.4)

- `studyYears` : 10, 20 ou 30. Le changement dans les résultats recalcule graphiques, tableaux, point d’amortissement et données du PDF. Les séries énergétiques affichées restent celles de la première année.
- `panelLifetimeYears` : entier entre 1 et 60, 30 par défaut. Production nulle à partir de l’année suivante ; aucun remplacement automatique, ni valeur résiduelle.
- `batteryLifetimeCycles` : entre 1 et 100 000, 6 000 par défaut. Cycles équivalents cumulés mois par mois = énergie utile / capacité utilisable effective de l’année. Un dernier mois peut n’utiliser que le reliquat. Les sorties sont ensuite nulles jusqu’à un remplacement.
- `replacementMode` : `none` (aucun renouvellement) ou `cycles`. Au seuil, la restitution est plafonnée au reliquat pour le mois. En mode `cycles`, renouvellement au prochain mois avec production, surplus et besoin de stockage. Chaque achat remet âge et compteur de cycles à zéro, et coûte `replacementCost`. Plusieurs achats sont possibles sur la durée, y compris dans une année. Aucun achat en fin d’étude ni après la fin des panneaux si aucun usage ultérieur n’est simulé. Convention mensuelle conservatrice, pas calendrier physique de panne.
- La diminution annuelle de capacité est indépendante du budget de cycles. Cette approximation ne reproduit pas les courbes électrochimiques et ne déduit pas une durée calendaire du seul nombre de cycles.
- L’année 1 sert de référence : la production de l’année 30 est multipliée par (1-d)^29. La phrase « après 30 ans révolus » utilise (1-d)^30.
- Les anciens scénarios sauvegardés reçoivent les nouveaux paramètres par fusion avec les valeurs par défaut.

Les durées de vie des onduleurs, coûts de remplacement associés et évolutions futures de consommation ne sont pas modélisés automatiquement. Les comparaisons utilisent le même taux direct avec et sans batterie.


## Consommation et migration

La consommation utilisée par le moteur reprend les 12 valeurs du foyer. Les anciennes sauvegardes sont migrées depuis `baseConsumption` : l’ancien ajout de recharge électrique est retiré, sans modifier la consommation saisie du foyer.

## Pertes séparées (décembre 2026)

PVGIS reçoit toujours `loss=0`, sans désactiver son modèle de température ou d’incidence. Le cache serveur conserve une production pour 1 kWc au centre officiel de la commune, pendant 30 jours. La puissance installée est appliquée ensuite.

En mode PVGIS, pour l’année n : `P(n) = P_PVGIS × (1 − inverterLoss) × (1 − panelFade)^(n−1)`. En mode manuel, les kWh saisis sont déjà nets de conversion onduleur : seule la baisse annuelle est appliquée. Valeurs initiales : 3,5 % de pertes onduleur et 0,5 %/an pour les panneaux.

Le stockage applique ensuite son rendement aller-retour (85 % par défaut) uniquement à l’énergie qui le traverse. Sa baisse de capacité annuelle de 2,5 % est une hypothèse simplifiée, modifiable et indépendante du seuil de cycles. Ce modèle correspond à un stockage couplé côté alternatif ; un système intégré côté continu peut avoir d’autres chemins de conversion. Les pertes des câbles, salissures et ombrages proches ne sont pas quantifiées séparément.

Les aides de l’interface citent les sources JRC, SMA, Enphase et NREL/NLR. Les anciens résultats PVGIS sont invalidés lors de la migration pour éviter de leur appliquer deux fois les pertes système. Les réglages de batterie déjà enregistrés sont conservés.

## Indicateur de durée théorique des cycles

L’indicateur affiché en années et mois répète les cycles mensuels de la première année sans plafonner le calcul à la durée de vie des panneaux ou à l’horizon financier. La consommation de cycles de référence est calculée sans retrait prématuré de la batterie. À 24 cycles/an, un budget de 1 080 cycles donne ainsi 45 ans. Sans utilisation de batterie, la durée n’est pas estimable.

Cette projection à usage constant ne modifie pas les retraits ou achats simulés dans les flux financiers : ceux-ci conservent le vieillissement annuel et l’arrêt de production des panneaux.

## Répartition avant pertes du stockage (version 2)

Les curseurs représentent une répartition choisie : part directe et part envoyée à la batterie. Leur somme est bornée à 100 %. Le bilan applique ensuite le rendement aller-retour à la charge retenue, une seule fois. La production de référence reste celle disponible après conversion de l’onduleur. Exemple : 1 000 kWh, 30 % directs, 40 % vers le stockage et 85 % de rendement donnent 300 kWh directs, 400 kWh chargés, 340 kWh restitués, 60 kWh perdus et 300 kWh de surplus, avant autres plafonds.

Les anciennes sauvegardes sans `selfUseRateVersion: 2` sont migrées en divisant leur ancien taux utile batterie par le rendement, dans la limite de 1 − taux direct. Cela préserve le scénario énergétique précédent. Les nouvelles configurations proposent 30 % en direct et 40 % vers le stockage : un scénario de départ, pas une moyenne nationale.

Le bloc vieillissement projette la capacité de la batterie initiale après un nombre d’années révolues (`capacité × (1 − baisse)^années`), sans remplacement ni arrêt pour panne. Il se distingue de la capacité utilisée pendant chaque année financière (année 1 non dégradée). Les cycles affichés sont ceux de la première année.
