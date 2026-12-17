# Comme un pingouin au soleil — simulateur d’autoconsommation

Version 0.3 d’un simulateur pédagogique, avec deux taux choisis par l’utilisateur : consommation directe et part envoyée à la batterie avant pertes. Interface en français, responsive, thème clair.

## Réglages initiaux

Modifiez [src/data/defaults.js](src/data/defaults.js) pour les nouveaux projets. Les scénarios déjà enregistrés dans le navigateur gardent leurs valeurs jusqu’à réinitialisation. PVGIS est sélectionné par défaut. La carte démarre à Joze sans sélectionner de commune. Prix initial de 0,2001 €/kWh TTC (Tarif Bleu Base 6 kVA au 1er août 2026), hausse annuelle hypothétique de 3 %, durée d’étude automatique.

En mode automatique, l’étude couvre la durée retenue pour la batterie (15 années complètes par défaut), ou 30 ans sans batterie. Les anciens scénarios de 30 ans adoptent ce mode. Les études de 10 et 20 ans gardent leur durée.

## Démarrer

Utilisez Node.js 22 ou supérieur.

```sh
git clone https://github.com/beliz/simulateur-solaire.git
cd simulateur-solaire
npm ci
npm run communes:update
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
- Projection automatique ou manuelle sur 10, 15, 20 ou 30 ans, avec vieillissement et arrêt du stockage à la durée retenue.
- Graphiques SVG, tableaux accessibles, export CSV des résultats, sauvegarde locale versionnée.
- Kits EcoFlow STREAM 5000 et panneaux seuls. Un lot de panneaux active le budget détaillé et désactive la batterie. Les prix saisis pour les supports et l’onduleur restent disponibles.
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

Pas de compte. Le scénario détaillé est sauvegardé dans le navigateur. Les compteurs de visites et de simulations sont enregistrés séparément des configurations techniques facultatives (voir Administration). PVGIS utilise le centre officiel de la commune ; le repère précis n’est pas envoyé par le nouveau client. Le PDF est généré localement. Le lien GitHub est externe.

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

Le bouton « Imprimer ou enregistrer en PDF » ouvre la boîte de dialogue du navigateur. Sélectionnez la destination PDF. Les styles d’impression reprennent les cartes et graphiques HTML et développent les tableaux détaillés. Le rendu peut varier selon le navigateur et les options d’impression.

Sous PowerShell, après mise à jour :

```powershell
git pull
npm.cmd ci
npm.cmd start
```

Les préconfigurations conservent les prix déjà saisis : renseignez les prix de votre devis et le surcoût du stockage. Les caractéristiques d’entrée et de sortie ne remplacent pas une simulation horaire ; la limite réseau de 800 W des modèles STREAM n’est pas simulée dans ce moteur mensuel.

## Catalogue et affiliation

Éditer **[src/data/products.js](src/data/products.js)** : données uniquement, une entrée par kit, identifiant stable, caractéristiques, source et date de vérification. La logique de préremplissage est séparée dans `src/data/catalog.js`. `cycles` préremplit le repère du fabricant. `capacity` indique la capacité nominale avant préservation.

Pour monétiser un kit, remplir son `affiliateUrl` avec le lien fourni par votre programme partenaire. Exemple de propriété à ajouter dans une entrée :

```js
affiliateUrl: 'https://votre-lien-partenaire-fourni-par-la-marque'
```

Ne pas utiliser cette URL d’illustration : coller votre véritable lien. Une valeur vide conserve `productUrl`, sans affiliation. Seules les URL HTTPS sont acceptées. Le bouton et le PDF utilisent le lien sélectionné ; un lien affilié est signalé dans l’interface et porte `rel="sponsored noopener noreferrer"`. Le lien fabricant commun peut mener à une page avec variantes : vérifier et remplacer `productUrl` pour pointer exactement vers votre offre commerciale.

## Durées et sources

Les cycles restent indicatifs. À la fin de la durée choisie, la batterie cesse de fournir de l’énergie. Les panneaux continuent à produire jusqu’à la fin de leur propre durée de fonctionnement.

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

Le dernier onglet affiche la configuration, les résultats et les exports. Les cartes et le PDF partagent les mêmes données et le même détail du prix.

L’historique est divisé à partir de 1996 en intervalles de cinq ans. Variation cumulée = (indice final / indice initial − 1) × 100. Le dernier intervalle 2021–2025 n’a que quatre ans et est identifié comme tel ; aucune année manquante n’est inventée.

Recherche locale de ville ou code postal sur le serveur, limitée à huit suggestions, avec département et codes postaux. Aucune géolocalisation automatique. Le centre de commune sélectionné met à jour les deux coordonnées et recentre la carte. Les requêtes échouées n’effacent pas les coordonnées. Une nouvelle saisie annule les résultats en attente. L'API Géo est utilisée uniquement pour importer la base à la demande ; voir les instructions d'installation.

L’onglet énergie cite les estimations de la CRE sur le réseau. La hausse annuelle du prix du kWh reste une hypothèse modifiable.

## Surcharge PVGIS

Les appels sortants (y compris les nouvelles tentatives) sont espacés d’au moins 125 ms par processus serveur : au plus 8 départs/seconde. Un calcul fait au maximum 3 tentatives au total, avec délais progressifs et aléatoires sur erreurs réseau, HTTP 429, 529, 502, 503 ou 504. Un `Retry-After` valide impose un délai commun aux appels ; s’il dépasse le budget de 25 secondes, la requête échoue avec un message et ne retente pas prématurément. Les erreurs 4xx non transitoires ne sont pas répétées. Cache de 30 jours, déduplication des demandes identiques et plafond de 8 calculs simultanés conservés. Si le service reste indisponible, aucune production factice n’est substituée.

Les limites internes sont par processus ; un déploiement multi-instance doit mutualiser le cache et le régulateur si les instances partagent une IP sortante. Le quota local de 20 demandes/minute utilise l’adresse du pair TCP : derrière un proxy, il est global au proxy tant qu’une politique de proxy de confiance n’est pas configurée. Ne pas faire confiance arbitrairement à X-Forwarded-For.

PVGIS public n’annonce pas de formule payante à quota augmenté ni de SLA commercial. Pour un besoin spécifique, contacter l’équipe JRC-PVGIS@ec.europa.eu, sans présumer d’une dérogation. Documentation : https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/api-non-interactive-service_en


### Repères de simulation

Encarts bleus partagés pour les aides au choix, avec sources EDF / JRC. Consommations de foyers présentées comme exemples dépendant du logement et du chauffage, pas comme moyennes nationales. La durée de fonctionnement de la batterie est documentée dans `docs/MODEL.md`. Les repères sont accessibles par les boutons « Aidez-moi » à côté des champs.


### Prix des équipements et du kit

Les onglets panneaux, onduleur et batterie partagent le montant du kit. Chaque équipement hors kit est ajouté une fois. Si le prix des micro-onduleurs est déjà compris dans celui des panneaux, laissez le coût séparé à zéro.

Le prix global est compté une seule fois. Les équipements hors kit sont ajoutés selon les cases cochées dans les trois onglets.

L’aide propose 10, 15 ou 20 ans de fonctionnement. La durée peut être saisie librement en années entières entre 1 et 60. Une durée de 15 ans inclut toute l’année 15. Dès l’année 16, seuls les panneaux réduisent encore la facture.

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

Les aides s’appuient sur le JRC et HTW Berlin. Le bilan présente la capacité restante et les cycles cumulés de la batterie à la fin de la durée choisie.

Les listes de kits utilisent des groupes par `brand` dans `src/data/products.js`. Une nouvelle marque crée automatiquement son groupe dans les trois onglets. Configuration libre reste en tête.


## Décembre 2026 — Base locale des communes, statistiques et journal

La base des communes est installée **une seule fois** (puis actualisée volontairement). En fonctionnement normal, le navigateur appelle la recherche locale `/api/communes` et le backend résout les centres de communes depuis le fichier local ; aucune requête à l'API Géo n'est émise. Les tuiles demeurent hébergées par OpenStreetMap ; la production vient de PVGIS. Source des communes : API Découpage administratif (https://geo.api.gouv.fr/decoupage-administratif/communes), champs nom, code INSEE, codes postaux, centre et département. Le téléchargement est public, ne contient aucun scénario utilisateur, et se fait uniquement pendant l'import explicite. Le fichier est validé avant remplacement atomique ; en cas d'échec, la précédente base reste en place.

Installation locale : après `npm ci`, lancer `npm run communes:update`, puis `npm start`. Sur Debian, adapter le compte et DATA_DIR au service :

```bash
cd /home/pingouinyt/solaire/simulateur-solaire
npm ci
runuser -u solaire -- env DATA_DIR=/var/lib/simulateur-solaire /usr/bin/node scripts/update-communes.js
systemctl restart simulateur-solaire
```

Si la connexion Géo est instable, télécharger le fichier JSON brut des communes depuis un autre accès internet (URL : https://geo.api.gouv.fr/communes?fields=nom,code,codesPostaux,centre,codeDepartement&format=json), transférer le fichier sur le serveur et fournir son chemin absolu à la commande `npm run communes:update -- /chemin/communes.json` avec le même DATA_DIR. Une mise à jour nécessite de redémarrer Node (index en RAM). En l'absence de base, la recherche et PVGIS signalent une indisponibilité ; le mode manuel reste utilisable.

### Administration

- `/gestion-solaire` affiche l'état de la base locale, les appels PVGIS, le cache et le journal technique récent (250 événements, depuis le démarrage). Le journal JSON complet est écrit vers stdout/stderr : `journalctl -u simulateur-solaire -f` (rétention selon la configuration systemd). Aucun URL complet, coordonnées exactes, IP visiteur ni identifiant client n'est inclus dans ces événements applicatifs.
- Les simulations réussies comptent un événement. En plus du compteur existant, avec la préférence autorisée dans l'interface, seules les caractéristiques techniques sélectionnées (commune, panneaux, capacité batterie, onduleur, kit, angles, mode) sont stockées sans identifiant associé, dans `DATA_DIR/scenarios/YYYY-MM-DD.jsonl`. Conservation 90 jours avec purge quotidienne lors des écritures/démarrage ou contrôle horaire ; tableau de bord limité aux 50 000 plus récentes. Les décomptes sont des simulations, pas des personnes ni des acheteurs. Le choix de partage peut être désactivé et est mémorisé dans le navigateur. Les anciennes statistiques de visites sont conservées séparément.
- Si Node écoute uniquement sur 127.0.0.1 et Nginx **remplace** l'en-tête `X-Real-IP` par `$remote_addr`, définir `TRUST_PROXY=1` dans le service : les quotas utilisent alors l'adresse du visiteur derrière le proxy. Désactivé par défaut ; ne jamais activer si des clients non fiables accèdent directement au port Node, ni si Nginx ne remplace pas l'en-tête. Les limites globales PVGIS (concurrence et départs/seconde) restent en place.
