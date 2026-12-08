# Modèle énergétique et financier v0.4

## Conventions

- Énergie : kWh ; capacité : kWh utilisables restituables ; puissance PV : kWc.
- Tous les taux sont des fractions entre 0 et 1 dans le domaine.
- a : taux direct demandé, b : taux utile batterie demandé, eta : rendement aller-retour.
- Les deux sliders ont le même dénominateur : production photovoltaïque.
- b est une énergie APRES pertes. La recharge correspondante vaut b × production / eta.
- Les consommations mensuelles représentent toute la consommation du logement, pas le soutirage d’une maison déjà équipée.
- Deux profils mensuels indicatifs normalisés sont proposés, sans prétention statistique.

## Équations mensuelles

Pour P production et C consommation :

```
direct = min(P × a, C)
surplus = P - direct
besoin = C - direct
batterie = min(P × b × facteurVieillissementBatterie, besoin, surplus × eta, cyclesRestants × capacitéEffective)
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

Le slider batterie est borné à (1-a) × eta. Le moteur conserve ses propres plafonds pour accepter de manière sûre d’autres interfaces. Les taux retenus annuels sont les sommes des flux divisées par la somme des productions, pas une moyenne simple de pourcentages.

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

Les valeurs par défaut sont illustratives. En mode manuel, aucun rendement géographique n’est deviné. En mode PVGIS, le résultat est attaché à une clé comprenant coordonnées, orientation, inclinaison, puissance et pertes. Modifier ces paramètres rend le résultat obsolète et masque le bilan jusqu’au nouveau calcul. La date et les paramètres du résultat sont conservés localement.

## Horizon et durées de vie (v0.4)

- `studyYears` : 10, 20 ou 30. Le changement dans les résultats recalcule graphiques, tableaux, point d’amortissement et données du PDF. Les séries énergétiques affichées restent celles de la première année.
- `panelLifetimeYears` : entier entre 1 et 60, 30 par défaut. Production nulle à partir de l’année suivante ; aucun remplacement automatique, ni valeur résiduelle.
- `batteryLifetimeCycles` : entre 1 et 100 000, 6 000 par défaut. Cycles équivalents cumulés mois par mois = énergie utile / capacité utilisable effective de l’année. Un dernier mois peut n’utiliser que le reliquat. Les sorties sont ensuite nulles jusqu’à un remplacement.
- `replacementMode` : `none` (aucun renouvellement) ou `cycles`. Au seuil, la restitution est plafonnée au reliquat pour le mois. En mode `cycles`, renouvellement au prochain mois avec production, surplus et besoin de stockage. Chaque achat remet âge et compteur de cycles à zéro, et coûte `replacementCost`. Plusieurs achats sont possibles sur la durée, y compris dans une année. Aucun achat en fin d’étude ni après la fin des panneaux si aucun usage ultérieur n’est simulé. Convention mensuelle conservatrice, pas calendrier physique de panne.
- La diminution annuelle de capacité est indépendante du budget de cycles. Cette approximation ne reproduit pas les courbes électrochimiques et ne déduit pas une durée calendaire du seul nombre de cycles.
- L’année 1 sert de référence : la production de l’année 30 est multipliée par (1-d)^29. La phrase « après 30 ans révolus » utilise (1-d)^30.
- Les anciens scénarios sauvegardés reçoivent les nouveaux paramètres par fusion avec les valeurs par défaut.

Les durées de vie des onduleurs, coûts de remplacement associés et évolutions futures de consommation ne sont pas modélisés automatiquement. Les comparaisons utilisent le même taux direct avec et sans batterie.


## Voiture électrique et migration (v0.4)

`baseConsumption` conserve les 12 valeurs du foyer. `consumption` contient les valeurs utilisées par le moteur. `evMode` vaut `none`, `included` ou `additional`. Dans les deux premiers cas aucun ajout ; dans le dernier : `evKm × evEfficiency / 100 × evHomeShare / 100` kWh/an, répartis en 12 parts égales. `evEfficiency` est mesurée à la prise et inclut les pertes de charge. Le scénario illustratif (12 000 km, 20 kWh/100 km) n’est pas une moyenne nationale. Les horaires ne sont pas déduits et les taux d’autoconsommation ne changent pas automatiquement. Aucun V2H/V2G.

Le serveur vérifie la cohérence du total et de l’ajout pour le PDF. Les sauvegardes anciennes reprennent leur consommation comme base ; les champs d’entretien sont supprimés et l’ancienne année de remplacement est retirée, avec choix par défaut « aucun ». Les frais d’entretien ne sont plus calculés, même si un ancien client en fournit à l’API.

Le repère PVGIS 14 % comprend une provision moyenne de vieillissement (JRC §5.2.5). Il reste modifiable et conservé par défaut ; l’interface et le PDF explicitent le cumul conservateur avec notre dégradation annuelle et invitent à employer des pertes hors vieillissement documentées pour éviter ce cumul.
