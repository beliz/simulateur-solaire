# Vérification initiale

- Moteur pur exécuté dans un environnement JavaScript V8 : 1 000 scénarios déterministes, 47 021 assertions (conservation de l’énergie, pertes, différence de bilans, cas sans batterie, consommation nulle et entrées invalides).
- Syntaxe des modules inspectée par compilation des corps JavaScript après retrait des imports/exports ; cela ne remplace pas le chargement réel des modules.
- Suite Node fournie : tests du domaine, du parseur PVGIS et du serveur HTTP.
- Workflow GitHub Actions configuré pour exécuter npm run check et npm test sur Node 22.

Non vérifié lors de la préparation initiale : rendu visuel réel, interactions DOM, appel externe PVGIS et déploiement HTTPS. Les résultats de CI sont à consulter dans GitHub Actions. Ne pas présenter une exécution de tests du moteur comme une validation intégrale du navigateur.
