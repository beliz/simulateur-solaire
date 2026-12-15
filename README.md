# Comme un pingouin au soleil — simulateur d’autoconsommation

Version 0.3 d’un simulateur pédagogique, avec deux taux choisis par l’utilisateur : consommation directe et part envoyée à la batterie avant pertes. Interface en français, responsive, thème clair.

## Réglages initiaux

Modifiez [src/data/defaults.js](src/data/defaults.js) pour les nouveaux projets. Les scénarios déjà enregistrés dans le navigateur gardent leurs valeurs jusqu’à réinitialisation. PVGIS est sélectionné par défaut. La carte démarre à Joze sans sélectionner de commune. Prix initial de 0,2001 €/kWh TTC (Tarif Bleu Base 6 kVA au 1er août 2026), hausse annuelle hypothétique de 3 %, étude sur 30 ans.

Le bilan présente le coût complet. La durée d’utilisation indicative de la batterie retient le premier seuil atteint entre le budget de cycles au rythme initial et 70 % de capacité restante. Seul le remplacement sur cycles, si activé, déclenche une dépense.

## Démarrer

Node.js **22 ou supérieur**, avec PDFKit pour l’export PDF :

```sh
git clone https://github.com/beliz/simulateur-solaire.git
cd simulateur-solaire
npm ci
npm start
```

Ouvrir **http://localhost:3000**. Ne pas ouvrir index.html en file:// : les modules et le relais PVGIS nécessitent le serveur.

```sh
npm test
npm run check
```

Le serveur écoute sur 127.0.0.1 par défaut. Pour un hébergement derrière un reverse proxy, configurer HOST et PORT. Utiliser HTTPS, des limites de requêtes adaptées et une supervision pour la production. Les services PVGIS sont contactés par le serveur ; les consommations restent dans le navigateur.

## Inclus dans cette version

- Saisie annuelle et profils indicatifs avec/sans chauffage électrique, ou douze valeurs mensuelles.
- Production mensuelle manuelle ou calcul PVGIS 5.3 à partir des coordonnées, inclinaison, orientation et puissance crête.
- Deux sliders d’autoconsommation exprimés par rapport à la production solaire.
- Batterie facultative : capacité utilisable, rendement aller-retour, coût, vieillissement simplifié.
- Conservation des flux mensuels, surplus non rémunéré, plafonnement par les besoins.
- Bilan cumulé de l’installation complète et estimation du délai d’amortissement.
- Projection sur 10, 20 ou 30 ans, réglable dans les résultats : prix du kWh, dégradation, remplacement au seuil de cycles facultatif.
- Graphiques SVG, tableaux accessibles, export CSV des résultats, sauvegarde locale versionnée.
- Kits EcoFlow STREAM par marque, prix et capacité annoncée, avec configuration libre.
- Tests du domaine et validation des paramètres PVGIS.

Les données initiales et prix sont des **exemples**, pas une proposition commerciale ni une estimation pour l’adresse de l’utilisateur. En mode manuel, changer les panneaux ne modifie pas la production saisie. En mode PVGIS, tout changement pertinent invalide le résultat jusqu’au nouveau calcul. Aucune production de remplacement silencieuse en cas d’erreur API.

## Architecture

| Dossier | Responsabilité |
| --- | --- |
| src/domain | Fonctions pures de bilan énergétique et financier, sans DOM ni réseau |
| src/data | Valeurs par défaut, profils, catalogue extensible |
| src/services | Adaptateur PVGIS et persistance locale |
| src/ui | Formatage et graphiques, indépendants des entrées |
| src/app.js | Coordination du formulaire, validation et rendu |
| server | Serveur HTTP et proxy PVGIS avec cache borné et délais d’attente |
| test | Tests déterministes du modèle et des entrées |

Le moteur utilise des objets simples et des tableaux de douze kWh mensuels. Il peut être repris dans une interface React/Vue, une API ou un outil CLI sans changement de ses calculs. Aucune bibliothèque graphique ne conditionne les données. Voir [docs/MODEL.md](docs/MODEL.md) et [docs/ROADMAP.md](docs/ROADMAP.md).

## Confidentialité

Pas de compte, pas d’analytics. Un scénario est enregistré dans localStorage du navigateur ; le bouton Réinitialiser le remplace par les valeurs d’exemple. Les coordonnées et caractéristiques photovoltaïques sont envoyées au serveur puis au service PVGIS uniquement lors du clic de calcul. Lors de l’export PDF, le scénario est transmis au serveur de cette application uniquement pour générer le rapport, sans conservation ni transmission à EcoFlow ou PVGIS. Le lien GitHub est externe.

## Limites assumées

Il s’agit d’un modèle **mensuel déclaratif**, pas d’une simulation de batterie heure par heure. Le taux demandé peut être irréalisable malgré un bilan mensuel cohérent. La capacité sert à exprimer les cycles équivalents, pas à déduire automatiquement le taux d’autoconsommation. Aucun report d’énergie d’été vers l’hiver.

Pas encore de recherche d’adresse, d’ombre proche, de multi-orientation, de limitation de puissance d’onduleur, de tarifs horaires, de catalogue commercial vérifié, de financement ou d’actualisation financière. Les conditions de fonctionnement spécifiques des matériels ne sont pas simulées.

## PVGIS

Endpoint officiel : https://re.jrc.ec.europa.eu/api/v5_3/PVcalc

Documentation : https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/api-non-interactive-service_en

Données et calculs : Commission européenne, Joint Research Centre. Le modèle exploite E_m (kWh mensuels). PVGIS reçoit `loss=0` ; les pertes d’onduleur, le vieillissement des panneaux et les pertes batterie sont appliqués séparément par le simulateur. Le relief est demandé, pas les arbres et bâtiments proches. L’orientation de l’interface (nord 0°, sud 180°) est convertie vers la convention PVGIS (sud 0°). Cache persistant 30 jours, 2 500 configurations maximum, 8 appels simultanés au plus, délai 25 s. Les disponibilités et conditions du service externe restent indépendantes du projet.

## Vérification

Les tests Node sont fournis via npm test. Un environnement Node et une vérification visuelle navigateur sont nécessaires avant de considérer une version prête pour un déploiement public. L’intégration réelle PVGIS doit également être essayée dans l’environnement d’hébergement.

## Interface et PDF (v0.3)

Sept onglets couvrent la situation, les panneaux, l’onduleur, la batterie, l’autoconsommation, le tarif et la simulation. Une modification masque le bilan précédent. Le choix de la durée recalcule les résultats et le PDF utilise les paramètres du dernier calcul.

Sous PowerShell, après mise à jour :

```powershell
git pull
npm.cmd ci
npm.cmd start
```

Les préconfigurations conservent les prix déjà saisis : renseignez les prix de votre devis et le surcoût du stockage. Les caractéristiques d’entrée et de sortie ne remplacent pas une simulation horaire ; la limite réseau de 800 W des modèles STREAM n’est pas simulée dans ce moteur mensuel.

## Catalogue et affiliation

Éditer **[src/data/products.js](src/data/products.js)** : données uniquement, une entrée par kit, identifiant stable, caractéristiques, source et date de vérification. La logique de préremplissage est séparée dans `src/data/catalog.js`. `cycles` préremplit la durée de vie modifiable de la batterie. `capacity` est la capacité totale utilisable en kWh, pas la capacité nominale.

Pour monétiser un kit, remplir son `affiliateUrl` avec le lien fourni par votre programme partenaire. Exemple de propriété à ajouter dans une entrée :

```js
affiliateUrl: 'https://votre-lien-partenaire-fourni-par-la-marque'
```

Ne pas utiliser cette URL d’illustration : coller votre véritable lien. Une valeur vide conserve `productUrl`, sans affiliation. Seules les URL HTTPS sont acceptées. Le bouton et le PDF utilisent le lien sélectionné ; un lien affilié est signalé dans l’interface et porte `rel="sponsored noopener noreferrer"`. Le lien fabricant commun peut mener à une page avec variantes : vérifier et remplacer `productUrl` pour pointer exactement vers votre offre commerciale.

## Durées et sources

Les cycles de batterie sont cumulés ; sa contribution cesse au seuil choisi, jusqu’au remplacement programmé éventuel. La production cesse à la durée de vie des panneaux. Ce sont des conventions économiques explicites, pas des prédictions de panne. Aucun remplacement n’est ajouté automatiquement.

Sources et limites de leurs chiffres : [docs/SOURCES.md](docs/SOURCES.md). Les références réutilisables sont dans `src/data/evidence.js`, leur présentation dans `src/ui/evidence.js`.

## Localisation OpenStreetMap

La carte et les champs GPS se trouvent dans « Ma situation », en mode manuel comme en mode PVGIS. Clic ou déplacement du repère : les coordonnées sont mises à jour ensemble, sauvegardées localement, et les anciens résultats invalidés. Une saisie GPS déplace également le repère. Orientation, inclinaison et vieillissement restent dans « Mes panneaux » ; les pertes de conversion se règlent dans « Mon onduleur ». Le mode manuel ne recalcule pas la production à partir de la localisation.

Leaflet 1.9.4 (version stable, licence BSD-2-Clause) est distribué localement dans `src/vendor/leaflet` : pas de CDN JavaScript, pas de clé API. La carte ne bloque pas la saisie si son chargement échoue. Adaptateur indépendant : `src/ui/location-map.js`.

Les images de carte proviennent directement de `https://tile.openstreetmap.org`. Le navigateur transmet à OpenStreetMap son IP et les tuiles de la zone consultée ; aucune demande de géolocalisation automatique. Attribution visible, cache normal du navigateur, aucun téléchargement en masse. [Politique OSM](https://operations.osmfoundation.org/policies/tiles/). Pour un trafic public important, prévoir un fournisseur de tuiles OSM adapté et actualiser l’autorisation `img-src` du serveur. L’en-tête Referrer-Policy autorise l’origine du site dans les requêtes de tuiles, conformément à cette politique.

## Aperçus de saisie et prix de l’énergie

« Ma situation » affiche un histogramme réactif des 12 mois, selon le total et le profil annuels ou les valeurs mensuelles. Cet aperçu ne nécessite pas de lancer la simulation et reste indépendant des erreurs dans les autres paramètres.

« Prix de l’énergie » réunit le tarif hors abonnement et son évolution annuelle. Historique officiel Eurostat : 30 moyennes annuelles 1996–2025 de l’IPCH électricité France, base 2015 = 100. Snapshot et URL d’extraction dans `src/data/electricity-history.js` ; réponse source archivée dans `docs/data/electricity-hicp-1996-2025.json`. Il ne s’agit pas de 30 tarifs en €/kWh : l’indice couvre notamment les charges fixes. Il est donc tracé sur une échelle séparée de la projection tarifaire en pointillés, pour éviter un raccord trompeur.

La projection reste fondée sur le prix saisi : année 1 = prix actuel, année n = prix × (1 + évolution)^(n−1), exactement comme dans le moteur financier. L’historique sert de contexte, il ne détermine pas automatiquement la hausse future et ne participe pas aux économies calculées. Le tarif reste modifiable même hors ligne. Les prévisualisations sont séparées dans `src/ui/input-previews.js` et `src/ui/input-charts.js`.

## Résultats et recherche de communes

Le dernier onglet « Ma Simulation » contient le bouton de calcul, le résumé sans phrase supplémentaire ni nombre de batteries, les résultats et les exports. L’investissement initial total inclut le coût solaire et, si activée, la batterie ; les remplacements futurs restent séparés. Le PDF inclut également cet investissement. Toute modification pertinente invalide les anciens résultats.

L’historique est divisé à partir de 1996 en intervalles de cinq ans. Variation cumulée = (indice final / indice initial − 1) × 100. Le dernier intervalle 2021–2025 n’a que quatre ans et est identifié comme tel ; aucune année manquante n’est inventée.

Recherche de ville ou code postal sur demande avec l’API officielle `geo.api.gouv.fr/communes`, limitée à huit suggestions, avec département et codes postaux. Aucune géolocalisation automatique. Le centre de commune sélectionné met à jour simultanément les deux coordonnées et recentre la carte ; l’emplacement précis doit être ajusté. Les requêtes échouées n’effacent pas les coordonnées. Une nouvelle saisie annule les résultats en attente. L’API reçoit le texte recherché et l’adresse IP ; service distinct de PVGIS. Documentation : https://geo.api.gouv.fr/decoupage-administratif/communes

Les prévisions publiques RTE (2035 et 2050–2060) et CRE (réseaux jusqu’en 2040) sont accessibles depuis l’onglet énergie. Leurs périmètres ne sont pas un tarif résidentiel TTC garanti : elles ne préremplissent pas une hausse annuelle du prix du kWh.

## Surcharge PVGIS

Les appels sortants (y compris les nouvelles tentatives) sont espacés d’au moins 125 ms par processus serveur : au plus 8 départs/seconde. Un calcul fait au maximum 3 tentatives au total, avec délais progressifs et aléatoires sur erreurs réseau, HTTP 429, 529, 502, 503 ou 504. Un `Retry-After` valide impose un délai commun aux appels ; s’il dépasse le budget de 25 secondes, la requête échoue avec un message et ne retente pas prématurément. Les erreurs 4xx non transitoires ne sont pas répétées. Cache de 30 jours, déduplication des demandes identiques et plafond de 8 calculs simultanés conservés. Si le service reste indisponible, aucune production factice n’est substituée.

Les limites internes sont par processus ; un déploiement multi-instance doit mutualiser le cache et le régulateur si les instances partagent une IP sortante. Le quota local de 20 demandes/minute utilise l’adresse du pair TCP : derrière un proxy, il est global au proxy tant qu’une politique de proxy de confiance n’est pas configurée. Ne pas faire confiance arbitrairement à X-Forwarded-For.

PVGIS public n’annonce pas de formule payante à quota augmenté ni de SLA commercial. Pour un besoin spécifique, contacter l’équipe JRC-PVGIS@ec.europa.eu, sans présumer d’une dérogation. Documentation : https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/api-non-interactive-service_en


### Repères et renouvellement

Encarts bleus partagés pour les aides au choix, avec sources EDF / JRC. Consommations de foyers présentées comme exemples dépendant du logement et du chauffage, pas comme moyennes nationales. Aucun entretien annuel ; batterie renouvelable à son seuil de cycles selon la convention mensuelle documentée dans `docs/MODEL.md`. Les repères sont accessibles par les boutons « Aidez-moi » à côté des champs.


### Prix des équipements et du kit

Les onglets panneaux, onduleur et batterie partagent un mode de prix et un montant de kit. En mode détaillé, le total additionne panneaux, onduleur autonome, batterie activée et supports/accessoires. Un onduleur intégré est déjà inclus dans le prix de son équipement.

Le prix global est compté une seule fois. Les équipements hors kit sont ajoutés selon les cases cochées dans les trois onglets.

La durée théorique d’épuisement des cycles répète le rythme mensuel d’utilisation de la première année, sans limite liée à l’horizon financier ou à la durée des panneaux. Elle peut donc dépasser 30 ans. En l’absence de cycles utilisés, elle n’est pas estimable. Les dates de remplacement et les bilans financiers continuent à utiliser le modèle complet de vieillissement, avec arrêt de production à la fin de vie des panneaux. Il ne s’agit pas d’une prédiction de panne.

## Tableau de bord et cache (décembre 2026)

- Page non liée au site : `/gestion-solaire`.
- Définir `ADMIN_PASSWORD` dans l’environnement du service Node, puis redémarrer. Aucun mot de passe n’est enregistré dans le dépôt. Sans cette variable, l’administration reste désactivée.
- En production HTTPS : définir `COOKIE_SECURE=1`. Le cookie d’accès expire après une heure ; cinq échecs de connexion imposent une pause de quinze minutes.
- `DATA_DIR` désigne le répertoire persistant, inscriptible par Node. Par défaut : `.data/`. Préserver ce répertoire lors des déploiements et ne pas le servir publiquement.
- Les statistiques et le cache survivent au redémarrage. Compteurs cumulés, détail des 90 derniers jours ; les navigateurs sont estimés avec un identifiant local renouvelé chaque jour. Aucune adresse IP n’est enregistrée dans ces statistiques. Les compteurs démarrent à l’installation de cette version ; ils ne reconstituent pas les visites passées.
- PVGIS utilise le centre officiel de la commune choisie. Cache de 30 jours, limité à 2 500 entrées et partagé entre puissances installées (rendement calculé pour 1 kWc puis mis à l’échelle), orientation et inclinaison restent dans la clé, les pertes utilisateur sont appliquées après le cache. Les appels simultanés identiques sont mutualisés.
- L’historique des 12 calculs de production est enregistré uniquement dans le navigateur, avec les paramètres et graphiques mensuels.

### Pertes séparées

PVGIS est systématiquement appelé avec `loss=0`. Ses corrections de température et d’incidence demeurent actives. Les résultats bruts sont mis en cache sans les hypothèses utilisateur de conversion ou de vieillissement.
Le simulateur applique 3,5 % de pertes d’onduleur à la production PVGIS, puis 0,5 % de baisse annuelle des panneaux à partir de la deuxième année. Les deux valeurs sont modifiables. La saisie mensuelle manuelle représente une production déjà nette de l’onduleur ; elle ne subit donc que le vieillissement.
Le rendement batterie par défaut est 85 % (repère NREL/NLR ATB 2025, système résidentiel), sa baisse de capacité annuelle 2,5 % (hypothèse simplifiée, pas donnée fabricant). Les scénarios enregistrés conservent leurs réglages batterie.
Les pertes de câbles, salissures et ombrages locaux ne sont pas quantifiées séparément. La batterie est modélisée comme un stockage supplémentaire côté alternatif, approximation à adapter aux systèmes intégrés côté continu.

## Répartition du solaire et relecture (10 décembre 2026)

Les taux choisis séparent désormais consommation directe et énergie envoyée à la batterie, sans déduire les pertes sur le curseur. Les résultats et exports présentent les kWh restitués après rendement. Le scénario de départ est 30 % directs + 40 % vers le stockage ; les anciens réglages sont migrés pour conserver leur bilan.

Les aides s’appuient sur le JRC et HTW Berlin, avec exemples conditionnels, dimensionnement et cycles équivalents. Le bilan comporte la capacité de la batterie initiale après 5, 10, 15, 20 et 30 ans, distincte de l’arrêt au seuil de cycles et des remplacements.

Les listes de kits utilisent des groupes par `brand` dans `src/data/products.js`. Une nouvelle marque crée automatiquement son groupe dans les trois onglets. Configuration libre reste en tête.
