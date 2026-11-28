# Évolutions

## Prochaines étapes
- Vérification visuelle bureau/mobile et tests d’intégration HTTP/PVGIS dans un environnement disponible.
- Carte open source, recherche d’adresse et aide à l’orientation.
- Catalogue de modèles vérifiés avec source constructeur, date, puissance AC et architecture batterie.
- Enregistrement de plusieurs scénarios et comparaison des tailles.
- Module d’ombre simplifiée et groupes d’orientations multiples.
- Déploiement HTTPS derrière reverse proxy, observabilité et contrôle des appels externes.

## Évolutions du modèle
- Conserver le mode mensuel pédagogique comme option simple.
- Introduire un autre moteur de simulation chronologique derrière une interface distincte.
- Étudier les puissances charge/décharge et le couplage AC/DC avant de promettre un taux calculé.
- Ajouter tarifs horaires seulement avec des profils horaires cohérents.
- Étudier coût actualisé et scénarios de prix, sans introduire d’optimisme caché.

## Principes de contribution
1. Le domaine ne dépend ni du navigateur, ni de Node, ni d’un fournisseur.
2. Chaque source indique sa provenance et les unités.
3. Les configurations fabricants ne remplacent jamais silencieusement un prix saisi.
4. Les échecs de données ne produisent pas de résultats fictifs.
5. Préserver les invariants énergétiques et financiers par des tests.
6. Versionner les scénarios enregistrés et documenter les migrations.
7. Ne pas exposer de secrets dans src ou les commits.
