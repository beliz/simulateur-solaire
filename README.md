# Clair solaire — simulateur d’autoconsommation

Première version d’un simulateur pédagogique, avec deux taux choisis par l’utilisateur : consommation directe et énergie utile restituée par la batterie. Interface en français, responsive, thème clair.

## Démarrer

Node.js **22 ou supérieur**, aucune dépendance à installer :

```sh
git clone https://github.com/beliz/simulateur-solaire.git
cd simulateur-solaire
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
- Comparaison panneaux seuls / panneaux + batterie / rentabilité marginale du stockage.
- Projection sur dix ans : prix du kWh, dégradation, entretien, remplacement facultatif.
- Graphiques SVG, tableaux accessibles, export CSV des résultats, sauvegarde locale versionnée.
- Configurations d’exemple éditables ; **aucune référence constructeur inventée**.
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

Pas de compte, pas d’analytics. Un scénario est enregistré dans localStorage du navigateur ; le bouton Réinitialiser le remplace par les valeurs d’exemple. Les coordonnées et caractéristiques photovoltaïques sont envoyées au serveur puis au service PVGIS uniquement lors du clic de calcul. Les données de consommation ne sont pas envoyées. Le lien GitHub est externe.

## Limites assumées

Il s’agit d’un modèle **mensuel déclaratif**, pas d’une simulation de batterie heure par heure. Le taux demandé peut être irréalisable malgré un bilan mensuel cohérent. La capacité sert à exprimer les cycles équivalents, pas à déduire automatiquement le taux d’autoconsommation. Aucun report d’énergie d’été vers l’hiver.

Pas encore de carte, de recherche d’adresse, d’ombre proche, de multi-orientation, de limitation de puissance d’onduleur, de tarifs horaires, de catalogue commercial vérifié, de financement ou d’actualisation financière. Les conditions de fonctionnement spécifiques des matériels ne sont pas simulées.

## PVGIS

Endpoint officiel : https://re.jrc.ec.europa.eu/api/v5_3/PVcalc

Documentation : https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/api-non-interactive-service_en

Données et calculs : Commission européenne, Joint Research Centre. Le modèle exploite E_m (kWh mensuels). Les pertes globales sont appliquées par PVGIS uniquement ; aucune double soustraction. Le relief est demandé, pas les arbres et bâtiments proches. L’orientation de l’interface (nord 0°, sud 180°) est convertie vers la convention PVGIS (sud 0°). Cache mémoire 24 h, 250 configurations maximum, 8 appels simultanés au plus, délai 25 s. Les disponibilités et conditions du service externe restent indépendantes du projet.

## Vérification

Les tests Node sont fournis via npm test. Un environnement Node et une vérification visuelle navigateur sont nécessaires avant de considérer une version prête pour un déploiement public. L’intégration réelle PVGIS doit également être essayée dans l’environnement d’hébergement.
