# Règle Obligatoire : Mémoire Vivante du Projet (`docs/PROJECT_MEMORY.md`)

`docs/PROJECT_MEMORY.md` est la source de vérité officielle sur l'état d'avancement, l'architecture et le reste à faire de **Tamam Workflow Studio**.

## Protocole obligatoire à CHAQUE session de travail

1. **En début de session (Lecture obligatoire)** :
   - Avant de proposer un plan ou de modifier du code, lis `docs/PROJECT_MEMORY.md` pour connaître les jalons déjà livrés, les entités/endpoints existants et éviter toute régression ou duplication.

2. **En fin de session (Mise à jour bloquante avant toute réponse finale)** :
   - Une tâche n'est **JAMAIS considérée comme terminée** tant que `docs/PROJECT_MEMORY.md` n'a pas été mis à jour pour refléter les changements de la session.
   - Mets systématiquement à jour :
     1. L'en-tête (date, compteurs exacts de tests `dotnet test` et `vitest`, dernière migration EF Core).
     2. Le statut de la fonctionnalité dans le tableau des jalons (`[TODO]` / `[PARTIAL]` -> `[DONE]`).
     3. La section **Ce qui est réellement implémenté** (nouvelles entités, migrations, endpoints, vues React).
     4. La section **Reste à faire** (retirer ce qui vient d'être livré, ajouter les nouveaux points techniques ou dettes identifiés).
     5. Une nouvelle ligne en haut du **Journal des Itérations** (`Date | Périmètre | Fichiers clés | Résultat Tests`).

3. **Dans ta réponse finale à l'utilisateur** :
   - Mentionne explicitement la mise à jour de `docs/PROJECT_MEMORY.md` avec le delta ajouté (ce qui passe en `[DONE]` et ce qui reste dans le backlog).