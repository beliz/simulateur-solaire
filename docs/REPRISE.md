# État du simulateur — 8 décembre 2026

Les modifications de budget du premier rattrapage étaient publiées dans 6d94ca0.
Ce second rattrapage complète les demandes reformulées dans la conversation :
- repères PAC air/eau (scénarios calculés, rendement saisonnier 3 explicite) ;
- kit partagé dans les trois onglets, dix lots STREAM 5000 / AC 5000 ajoutés aux trois anciens, photos et catalogue déroulant avec aperçu au survol et au clavier ;
- budget intégré, supports/accessoires, orientation/inclinaison avec illustration isométrique et commande PVGIS en dessous ;
- suppression de la baisse annuelle solaire, y compris migration des sauvegardes ;
- capacité batterie avant cycles, nombre de batteries retiré du formulaire, préservation configurable 20–80 % par défaut ;
- historique Base 6 kVA TTC 2000–2026 et scénario à partir de 2027, prix et graphique dans une colonne ;
- recherche locale de communes après téléchargement complet unique, index conservé en IndexedDB et renouvelé après 30 jours ;
- coût total et durée estimée d’épuisement des cycles dans les résultats, exports cohérents.

## Conventions de calcul
20–80 % correspond à 60 % de la capacité utilisable saisie. Préservation désactivée par défaut pour préserver les scénarios existants.
Quand elle est activée, le bilan mensuel plafonne la restitution à un parcours de cette plage par jour (28 jours en février, année type 365 jours). Le dénominateur des cycles complets reste la capacité entière, avant restriction SOC. Le modèle ne simule ni les horaires, ni la puissance d’onduleur, ni une stratégie de pilotage.
Les kits sans panneaux conservent les panneaux renseignés ; STREAM AC requiert un onduleur solaire externe. Les prix existants sont conservés.
Les capacités préremplies sont une hypothèse de 90 % du nominal, explicitement modifiable.
Le prix entré est celui de la première année d’étude, affichée 2027 dans le scénario ; la hausse commence ensuite, exactement comme dans le calcul financier.

## Sources
- EcoFlow : https://fr.ecoflow.com/products/stream-series-solar-battery et https://fr.ecoflow.com/products/stream-ac-solar-battery — galeries de six et quatre lots, vérifiées le 08/12/2026.
- Anciennes séries : https://fr.ecoflow.com/collections/all-products/products/stream-ultra-pro
- Tarifs 2000–2011 : https://baremes.ipp.eu/parameters/tarifs-reglementes-energie/tarifs_energie.tarifs_reglementes_edf.prix_unitaire_base_edf_ttc/table/ — données annuelles Pégase. 2005 reprend l’entrée 2004 maintenue dans le barème. Les métadonnées indiquent des euros TTC pour la série ancienne malgré le suffixe FRF affiché automatiquement avant 2002.
- Tarifs 2012–2026 : CSV Option_Base.csv de la CRE, téléchargé et vérifié ; dernier barème de chaque année, hors abonnement. La différence de convention avec la série annuelle ancienne est affichée.
- Communes : https://geo.api.gouv.fr/communes?fields=nom,code,codesPostaux,centre&format=json

## PVGIS
Appel conservé côté serveur : la documentation officielle exclut les requêtes AJAX et annonce 30 appels/seconde/IP. Le cache 24 h, la déduplication et la file de requêtes existants sont conservés. Aucun mécanisme de rotation d’IP.

## Vérification
Tests métier et PDF exécutés localement. Le contrôle HTTP est exécuté par GitHub Actions : les connexions HTTP locales depuis les outils de cette session sont bloquées (EACCES / timeout).

## Simplification de l’interface — 08/12/2026
Nom : Pingouin Solaire. Titre : « Le solaire, c'est rentable ? ».
Sélection native unique par onglet, photo du kit choisi et lien fabricant. Galerie au survol supprimée.
Le choix d’un kit active la batterie, le mode global et le prix du catalogue dans les trois onglets. Les champs des autres modes sont masqués avec leurs libellés, les montants détaillés restent conservés.
Neuf prix de lots vérifiés le 08/12/2026. Quatre variantes historiques sans prix confirmé (Pro 2×450, Ultra 4×450, Ultra+AC Pro 4×450, STREAM 5000+extension+8×500) restent disponibles mais demandent une saisie ; aucune valeur n’est inventée ni reprise du kit précédent.
Onglets sur sept colonnes dès 901 px, défilement horizontal en dessous. Repères derrière les boutons « Aidez-moi ».
Fonction véhicule retirée des formulaires, calculs et PDF. La migration reprend les consommations du foyer avant ajout véhicule et supprime les anciennes propriétés associées.
