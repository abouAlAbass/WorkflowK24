# PROJECT MEMORY — Tamam Workflow Studio (`WorkflowK24`)

> **Source de vérité unique** du projet **Tamam Workflow Studio** (`.NET 10` / `React 19`). Ce document consolide l'état réel vérifié dans le code source, les migrations EF Core, l'historique Git et les résultats des suites de tests automatisées.

---

## 1. En-tête & Métriques de santé

| Indicateur | Valeur vérifiée |
| :--- | :--- |
| **Date de dernière synchronisation** | `2026-11-28` |
| **Dernier commit Git** | `c798583` (+ travaux locaux Étapes F.1, F.2, F.3 & F.4 `2026-11-28`) |
| **Tests Backend (`dotnet test`)** | **186 / 186 passés** (0 échec, 0 ignoré) : `Domain.UnitTests` (**32**), `Application.UnitTests` (**15**), `Infrastructure.IntegrationTests` (**16**), `Api.IntegrationTests` (**123**) |
| **Tests Frontend (`npx vitest run`)** | **60 / 60 passés** sur **16 fichiers de tests** (0 échec, 0 ignoré) |
| **Total tests automatisés** | **246 / 246 passés (100 %)** |
| **Migrations EF Core** | **24 migrations** (`20261017090110_InitialCreate` → `20261128213500_AddUserMfaTotp`) |
| **Entités Domaine** | **32 entités** (+ 1 automate métier `WorkflowInstanceStateMachine`) dans `WorkflowEngine.Domain/Entities/` |
| **Groupes d'Endpoints API** | **15 fichiers** (`Auth`, `ExternalAuth`, `Definitions`, `Instances`, `Tasks`, `DelegationRules`, `Diagnostics`, `SmartObjects`, `SmartForms` + `Attachments`, `Users`, `Analytics`, `Settings`, `Connections` + `PersonalVault`, `Webhooks`, `Packages`) |
| **Vues & Stores Frontend** | **10 vues** dans `src/components/views/` · **2 stores Zustand modularisés** (`useWorkflowStore.ts` : 15 lignes / slices `src/store/workflow/*` < 300 lignes, `useSmartFormStore.ts` : 16 lignes / slices `src/store/smartform/*` < 325 lignes) |

---

## 2. Tableau de bord des Jalons (`[DONE]` / `[PARTIAL]` / `[TODO]`)

| Jalon | Périmètre fonctionnel & technique | Statut réel | Preuves vérifiées dans le code |
| :--- | :--- | :---: | :--- |
| **Sprint 0** | Durcissement P0 : Auth PBKDF2-SHA256, JWT fail-fast, Rate Limiting, Security Headers, sous-workflows `Stage`, anti-boucle (250 pas), conditions `AND`/`OR`, `SmtpEmailService`, `useUrlRouter`, soumission atomique (`Idempotency-Key`), concurrence optimiste (`Version`), pièces jointes sécurisées (anti-IDOR, EICAR, magic bytes). | `[DONE]` | `Program.cs`, `AuthEndpoints.cs`, `SmtpEmailService.cs`, `AttachmentSecurityValidator.cs`, `AtomicSubmissionAndConcurrencyTests.cs`, migrations `20261124*`. |
| **A.1** | Machine à états d'instance (`WorkflowInstanceStateMachine`), `InstanceEvent`, `CommandLog`, commandes opérationnelles idempotentes (`suspend`, `resume`, `cancel`, `retry`). | `[DONE]` | `WorkflowInstanceStateMachine.cs`, `InstanceEvent.cs`, `CommandLog.cs`, `InstanceEndpoints.cs`, migration `AddInstanceStateMachineEventsAndCommandLog`. |
| **A.2** | Projection `NodeExecution`, ViewFlow temps réel (`GET /api/instances/{id}/flow`, `/events`), masquage des variables sensibles (`SensitiveDataMasker`), panneau UI `InstanceViewFlowPanel.tsx`. | `[DONE]` | `NodeExecution.cs`, `ViewFlowQueryHandlers.cs`, `SensitiveDataMasker.cs`, `InstanceViewFlowPanel.tsx`, `ViewFlowPanel.test.tsx`. |
| **A.3** | Cycle de vie immuable `SmartFormVersion` (`Draft` → `Published` → `Archived`), épinglage de version sur soumissions et tâches. | `[DONE]` | `SmartFormVersion.cs`, `SmartFormEndpoints.cs`, `SmartFormVersioningTests.cs`, migration `AddSmartFormImmutableVersioning`. |
| **B.1** | Modèle `Connection`, `HttpNodeExecutor` (`HttpNode.tsx`), garde Anti-SSRF (`SsrfGuard` + post-DNS), `SafeTemplateResolver`, `SimpleJsonPathExtractor`, retry & rédaction d'erreurs (`ErrorSanitizer`). | `[DONE]` | `Connection.cs`, `HttpNodeExecutor.cs`, `SsrfGuard.cs`, `HttpConnectorTransport.cs`, `HttpConnectorAndSsrfTests.cs`, migration `AddConnectionsAndHttpConnector`. |
| **B.2** | Contrats `SmartObject@Version`, index JSONB, `SmartObjectNodeExecutor` (`SmartObjectNode.tsx`), providers `InternalStore` & `HttpBinding`, validation de contrat. | `[DONE]` | `SmartObjectNodeExecutor.cs`, `SmartObjectContractValidator.cs`, `HttpBindingSmartObjectProvider.cs`, `SmartObjectWorkflowActionTests.cs`, migration `AddSmartObjectVersioningAndJsonbIndexes`. |
| **C.1** | Délégation de tâches (`delegate`, `reassign`, `recall`, `claim`, `release`), règles Out-of-Office (`DelegationRule`), `TaskAssignment`, `TaskSlot` (quorum), escalade SLA (`TaskEscalationService` + `TaskEscalationBackgroundService`). | `[DONE]` | `TaskEndpoints.cs`, `DelegationRuleEndpoints.cs`, `DelegationResolverService.cs`, `TaskEscalationBackgroundService.cs`, `TaskDelegationAndSlotsTests.cs`. |
| **C.2** | Moteur de règles isomorphe JSONLogic (`FormRulesEditor.tsx`, `jsonLogicEngine`), détection de cycles DAG, champs calculés côté serveur. | `[DONE]` | `FormRulesEditor.tsx`, `jsonLogicEngine.spec.ts`, `SmartFormRulesEngineTests.cs`, migration `AddSmartFormRulesJson`. |
| **C.3** | Portail de services (`ServicePortalView.tsx`), brouillons (`drafts`, `my-submissions`), lookups SmartObject paginés (`/lookup`), registre extensible `FormControlRegistry.tsx` (`peoplePicker`, `signature`, `lookup`, `repeater`). | `[DONE]` | `ServicePortalView.tsx`, `FormControlRegistry.tsx`, `ServicePortalAndLookupsTests.cs`, `ServicePortalAndRegistry.test.tsx`, migration `AddSmartFormSubmissionDrafts`. |
| **D.1** | Exécution parallèle (`ParallelSplitNode.tsx`, `ParallelJoinNode.tsx`), `WorkflowToken`, `JoinState`, `ParallelGraphValidator`, stratégies de fusion (`error_on_conflict`, `last_writer_wins`, `append`, `sum`, `first_non_null`). | `[DONE]` | `WorkflowToken.cs`, `JoinState.cs`, `ParallelGraphValidator.cs`, `WorkflowExecutionEngine.cs`, `ParallelSplitJoinTests.cs`, migration `AddParallelTokensAndJoinState`. |
| **D.2** | Résilience multi-nœuds & Cloud-native : Wolverine Transactional Outbox persistant (actuellement in-memory), stockage objet S3 / Azure Blob (actuellement `LocalBlobStorageService` local), temps réel SignalR, observabilité OpenTelemetry. | `[TODO]` | `Program.cs` (Wolverine in-memory), `LocalBlobStorageService.cs` (disque local uniquement), aucun hub SignalR ni package OpenTelemetry. |
| **E.0** | Socle Secrets, Verrouillage & Audit : `DataProtectionSecretProtector` (clés persistées en BDD), `SecurityAuditEvent` / `SecurityAuditService`, `UserAuditLog`, lockout de compte, `PasswordPolicy`, RBAC par permissions fines (`Permissions.cs`). | `[DONE]` | `DataProtectionSecretProtector.cs`, `SecurityAuditService.cs`, `Permissions.cs`, `Roles.cs`, migrations `AddUserLockoutAndAuditLog` & `AddSecretsFoundationAndAudit`. |
| **E.1** | SSO / OIDC externe : `AuthProvider`, `ExternalUserLogin`, `OidcAuthenticationService`, `OidcDiscoveryCache`, `OidcFlowStateStore`, `OidcRoleMapper`, `ExternalAuthEndpoints.cs`, `AuthProvidersPanel.tsx`. | `[DONE]` | `AuthProvider.cs`, `ExternalAuthEndpoints.cs`, `OidcAuthenticationService.cs`, `AuthProvidersPanel.tsx`, migration `AddExternalOidcAuthProviders`. |
| **E.2a** | Gouvernance des Connexions (`ConnectionPermission`, `ConnectionAccessService`), coffre-fort personnel (`UserConnectionCredential`, `PersonalVaultPanel.tsx`), brokers `PostgresServiceBroker` & `RestServiceBroker`, `ServiceBrokerRegistry`. | `[DONE]` | `ConnectionPermission.cs`, `UserConnectionCredential.cs`, `PostgresServiceBroker.cs`, `RestServiceBroker.cs`, `ConnectionsAndPostgresBrokerTests.cs`. |
| **E.2b** | Brokers natifs `SqlServerServiceBroker` & `SharePointServiceBroker` (Microsoft Graph + résilience Polly retry/Retry-After/circuit breaker), garde d'écriture (`AllowWrite = false` par défaut) et limites de lignes. | `[DONE]` | `SqlServerServiceBroker.cs`, `SharePointServiceBroker.cs`, `SqlServerAndSharePointBrokersTests.cs`, migration `AddConnectionWriteGuardAndRowLimits`. |
| **E.2c** | Découverte de schéma (`GET /api/connections/{id}/discover`), génération sélective de SmartObjects (`POST /generate-smartobject`), `ImportSmartObjectWizardModal.tsx`, garde clé primaire CRUD, synchronisation de schéma (`POST /sync-schema`, `SchemaSyncDiffModal.tsx`). | `[DONE]` | `ConnectionEndpoints.cs`, `SmartObjectEndpoints.cs`, `ImportSmartObjectWizardModal.tsx`, `SchemaSyncDiffModal.tsx`, `SmartObjectDiscoveryAndSyncTests.cs`. |
| **E.3** | Échange OAuth2 On-Behalf-Of (`ExternalUserToken`, `OboTokenExchangeService`), gouvernance avancée (`ConnectionUsageLog`, `ConnectionUsageRecorder`, `ConnectionEnvironmentConfig`), rotation de secrets (`/rotate-secret`), télémétrie d'usage (`/usage`), configs multi-environnements (`/environments`). | `[DONE]` | `ExternalUserToken.cs`, `OboTokenExchangeService.cs`, `ConnectionUsageLog.cs`, `ConnectionEnvironmentConfig.cs`, `OboAndConnectionGovernanceTests.cs`. |
| **F.1** | Stabilisation P0 & Industrialisation : archivage documentaire (`docs/archive/`), synchronisation RBAC `Designer` (`src/types/roles.ts` + gardes UI `AppLayout.tsx`/`App.tsx`), migration `.NET 10` RTM (`10.0.15` / `Npgsql 10.0.4`), conteneurisation Docker (`backend/Dockerfile` non-root, `Dockerfile.frontend` + Nginx `/api` & SPA fallback, `docker-compose.yml` + `.env.example`) et CI GitHub Actions (`.github/workflows/ci.yml`). | `[DONE]` | `docs/archive/`, `src/types/roles.ts`, `Directory.Packages.props`, `backend/Dockerfile`, `Dockerfile.frontend`, `nginx.conf`, `docker-compose.yml`, `.env.example`, `.github/workflows/ci.yml`, `DesignerRoleAuthorizationTests.cs`, `DesignerRoleRbac.test.tsx`. |
| **F.2** | Nœuds `SetVariable` (`setVariable`) & `Timer` (`timer`), reprise automatique (`TimerResumeBackgroundService` avec concurrence optimiste `Version`), déclencheur Webhook entrant HMAC-SHA256 + anti-replay (`POST /api/webhooks/{workflowKey}`, `SecretPurposes.Webhooks`), rotation secret webhook, scheduler CRON (`Cronos` + `CronTriggerBackgroundService`), composants UI `TimerNode.tsx`, `SetVariableNode.tsx`, `TimerConfig.tsx`, `SetVariableConfig.tsx`, et modes de déclenchement sur `StartNode.tsx` / `TriggerConfig.tsx`. | `[DONE]` | `SetVariableNodeExecutor.cs`, `SafeExpressionEvaluator.cs`, `TimerNodeExecutor.cs`, `TimerResumeService.cs`, `TimerResumeBackgroundService.cs`, `WebhookEndpoints.cs`, `CronTriggerService.cs`, `CronTriggerBackgroundService.cs`, `TimerNode.tsx`, `SetVariableNode.tsx`, `TimersVariablesAndTriggersTests.cs`, migration `AddTimersAndTriggers`. |
| **F.3** | Export / Import de packages portables d'environnement `.tamam.json` signés SHA-256 (`POST /api/packages/export`, `POST /api/packages/import` avec mode `dryRun`, import atomique en `Draft` immuable via `IUnitOfWork.ExecuteInTransactionAsync`, placeholders de connexions `HealthStatus = "Unknown"` et zéro secret exporté, audit `PackageExported`/`PackageImported`), enforcement MFA TOTP RFC 6238 au login (`mfaEnforced` + `IsMfaEnabled`, `EncryptedTotpSecret` chiffré sous `Tamam.Users.Mfa`, `/api/auth/mfa/setup`, `/confirm`, `/verify` avec challenge token éphémère 5 min), modale UI `PackageTransferModal.tsx`, parcours MFA login (`ModeSelectorModal.tsx`) et section d'activation MFA (`SettingsView.tsx`). | `[DONE]` | `EnvironmentPackageService.cs`, `PackageEndpoints.cs`, `TotpGenerator.cs`, `AuthEndpoints.cs`, `JwtTokenService.cs`, `PackageTransferModal.tsx`, `ModeSelectorModal.tsx`, `SettingsView.tsx`, `PackagingAndMfaTests.cs`, migration `AddUserMfaTotp`. |
| **F.4** | Recherche Globale `⌘K` / `Ctrl+K` (`GlobalSearchModal.tsx` dans `AppLayout.tsx`, filtrage temps réel sur Workflows, SmartForms, SmartObjects, Instances et Tâches avec navigation clavier `↑`/`↓`/`Enter`/`Esc`), `Undo / Redo` (historique 30 états dans `graphSlice.ts`, raccourcis `Ctrl+Z` / `Ctrl+Y` et barre d'outils flottante sur `WorkflowCanvas.tsx`), et découpage modulaire des stores Zustand (`src/store/workflow/` & `src/store/smartform/`, chaque fichier < 350 lignes, exports 100 % rétrocompatibles). | `[DONE]` | `GlobalSearchModal.tsx`, `AppLayout.tsx`, `WorkflowCanvas.tsx`, `src/store/workflow/*`, `src/store/smartform/*`, `GlobalSearchAndUndoRedo.test.tsx`. |

---

## 3. Ce qui est réellement implémenté (Cartographie technique)

### 3.1 Modèle de données & Migrations EF Core

- **Bi-SGBD natif validé E2E** : `PostgreSql` / `postgres` / `npgsql` (`Npgsql`) et `SqlServer` / `mssql` pilotés par `Database:Provider` (`DependencyInjection.cs`, `WorkflowEngineDbContextFactory.cs`), 24 migrations EF Core agnostiques appliquées via `MigrateAsync()` sur PostgreSQL et SQL Server (`DatabaseInitializer.cs`), conversion UTC globale `DateTime` (`UtcDateTimeConverter`), recherche JSONB `ILIKE` (`SmartObjectRepository.cs`), et verrouillage par `PostgresProviderVerificationTests.cs` + `MultiProviderConfigurationTests.cs`.
- **32 entités Domaine** (`backend/src/WorkflowEngine.Domain/Entities/`) regroupées par domaine :
  - **Workflows & Exécution (10)** : `WorkflowDefinition`, `WorkflowVersion`, `WorkflowInstance`, `WorkflowInstanceStateMachine` *(helper)*, `WorkflowToken`, `JoinState`, `NodeExecution`, `InstanceEvent`, `CommandLog`, `WorkflowAuditLog`, `WorkflowError`.
  - **Tâches Humaines & SLA (4)** : `WorkflowTask`, `TaskAssignment`, `TaskSlot`, `DelegationRule`.
  - **SmartForms & Pièces jointes (4)** : `SmartFormEntity`, `SmartFormVersion`, `SmartFormSubmissionEntity`, `FormAttachmentEntity`.
  - **SmartObjects (2)** : `SmartObjectEntity`, `SmartObjectRecordEntity`.
  - **Connexions, Brokers & Gouvernance (5)** : `Connection`, `ConnectionPermission`, `ConnectionEnvironmentConfig`, `ConnectionUsageLog`, `UserConnectionCredential`.
  - **Identité, OIDC, Audit & Système (8)** : `SystemUser`, `UserAuditLog`, `SecurityAuditEvent`, `AuthProvider`, `ExternalUserLogin`, `ExternalUserToken`, `SystemSetting`.
- **24 Migrations EF Core** (`backend/src/WorkflowEngine.Infrastructure/Migrations/`, agnostiques SQL Server & PostgreSQL) :
  1. `20261017090110_InitialCreate`
  2. `20261124204501_AddEnterpriseEntitiesAndP0Security`
  3. `20261124214553_AddSmartFormsAndAttachments`
  4. `20261124221030_AddTaskAuditActorAndFormDiff`
  5. `20261124222517_AddAttachmentOwnershipAndInstanceBinding`
  6. `20261124224647_AddIdempotencyKeyAndOptimisticVersion`
  7. `20261125104413_AddInstanceStateMachineEventsAndCommandLog`
  8. `20261125111408_AddNodeExecutionsProjection`
  9. `20261125140533_AddSmartFormImmutableVersioning`
  10. `20261126124625_AddConnectionsAndHttpConnector`
  11. `20261126125702_AddSmartObjectVersioningAndJsonbIndexes`
  12. `20261126131740_AddTaskDelegationSlotsAndSla`
  13. `20261126135221_AddSmartFormRulesJson`
  14. `20261126141013_AddSmartFormSubmissionDrafts`
  15. `20261126151301_AddParallelTokensAndJoinState`
  16. `20261127202110_AddUserLockoutAndAuditLog`
  17. `20261127204543_AddSecretsFoundationAndAudit`
  18. `20261127205336_AddExternalOidcAuthProviders`
  19. `20261127210854_AddConnectionsPermissionsAndUserVault`
  20. `20261127213339_AddConnectionWriteGuardAndRowLimits`
  21. `20261127215336_AddSmartObjectSourceLinkAndPrimaryKey`
  22. `20261127220702_AddOboTokensAndConnectionGovernance`
  23. `20261128211500_AddTimersAndTriggers`
  24. `20261128213500_AddUserMfaTotp`

### 3.2 Catalogue des Endpoints API (Minimal APIs `.NET 10`)

| Domaine | Préfixe | Endpoints exposés | Autorisation |
| :--- | :--- | :--- | :--- |
| **Système** | `/health` | `GET /health` *(+ `/openapi/v1.json`, `/scalar/v1` en Dev)* | Anonyme |
| **Auth Locale & MFA** | `/api/auth` | `POST /login`, `POST /mfa/setup`, `POST /mfa/confirm`, `POST /mfa/verify`, `POST /change-password`, `GET /me` | `/login` & `/mfa/*` (`AuthPolicy` + challenge/JWT), autres JWT |
| **Auth Externe (OIDC)** | `/api/auth` & `/api/admin/auth-providers` | `GET /providers`, `GET /external/{providerId}/challenge`, `GET /external/{providerId}/callback`, `POST /external/exchange` ; Admin CRUD `GET/POST/PUT/DELETE /api/admin/auth-providers` | Flux OIDC Anonymes ; Admin `users.manage` |
| **Définitions** | `/api/definitions` | `GET /`, `GET /{key}`, `POST /`, `DELETE /{key}`, `POST /{key}/webhook-secret/rotate` | Lecture JWT ; Écriture `workflows.write` |
| **Webhooks** | `/api/webhooks` | `POST /{workflowKey}` (`X-Tamam-Signature` HMAC-SHA256 + `X-Tamam-Delivery-Id` anti-replay) | Anonyme (`AuthPolicy` rate limit + HMAC) |
| **Packages** | `/api/packages` | `POST /export` (manifeste `.tamam.json` signé SHA-256, zéro secret), `POST /import` (`dryRun` + import atomique en `Draft`) | `workflows.write` (`Administrator`, `Designer`) |
| **Instances & ViewFlow** | `/api/instances` | `POST /start`, `GET /`, `GET /bottlenecks`, `GET /{id}`, `GET /{id}/flow`, `GET /{id}/events`, `POST /{id}/commands/{suspend\|resume\|cancel\|retry}` | JWT (+ contrôles métier/rôles dans handlers) |
| **Tâches Humaines** | `/api/tasks` | `GET /`, `GET /{id}`, `GET /assignee/{assigneeId}`, `GET /instance/{instanceId}`, `GET /{id}/assignments`, `POST /{id}/{complete\|delegate\|reassign\|recall\|claim\|release}`, `POST /escalations/check` | JWT ; `/escalations/check` `AdminOnly` |
| **Délégation (OOO)** | `/api/delegation-rules` | `GET /`, `POST /`, `DELETE /{id}` | JWT |
| **Diagnostics** | `/api/diagnostics` | `GET /failing/{instanceId}`, `GET /timeline/{instanceId}` | JWT |
| **SmartObjects** | `/api/smartobjects` | `GET /`, `POST /`, `PUT /{id}`, `DELETE /{id}`, `POST /{id}/{publish\|archive\|sync-schema}`, `GET /{id}/lookup`, `GET/POST /{smartObjectId}/records`, `PUT/DELETE /{smartObjectId}/records/{primaryKeyVal}` | Lecture/Records JWT ; Schéma `designs.write` |
| **SmartForms & Pièces jointes** | `/api/smartforms` & `/api/attachments` | `GET /`, `GET /my-submissions`, `GET /{id}`, `POST /`, `PUT /{id}`, `DELETE /{id}`, `POST /{id}/publish`, `GET /{id}/versions[/{versionId}]`, `POST /generate/{smartObjectId}`, `POST /{id}/drafts`, `POST /{id}/submit`, `GET /{id}/submissions` ; `POST /`, `POST /upload`, `GET /{id}`, `DELETE /{id}` | Lecture/Soumission JWT ; Design `designs.write` |
| **Connexions & Vault** | `/api/connections` & `/api/me/connection-credentials` | `GET/POST /`, `GET/PUT/DELETE /{id}`, `POST /{id}/{test\|invoke\|generate-smartobject\|rotate-secret}`, `GET /{id}/{discover\|usage}`, `GET/PUT /{id}/environments`, `GET/PUT/DELETE /{id}/permissions[/{permissionId}]` ; Vault personnel `GET/PUT /`, `PUT/DELETE /{connectionId}` | Connexions `designs.write` (+ ACL par connexion) ; Vault JWT |
| **Utilisateurs** | `/api/users` | `GET /` (`AdminOnly`), `GET /search` (JWT), `GET /audit`, `POST /`, `PUT /{id}`, `POST /{id}/reset-password`, `DELETE /{id}` | `users.manage` pour mutations & audit |
| **Analytique** | `/api/analytics` | `GET /kpis` | JWT |
| **Paramètres Système** | `/api/settings` | `GET /`, `PUT /` | `AdminOnly` |

### 3.3 Écrans & Composants majeurs Frontend (React 19 / TypeScript / Tailwind 4)

- **Vues (`src/components/views/`)** : `ActiveInstancesView`, `AnalyticsView`, `AuthProvidersPanel`, `DataModelsView`, `InstanceViewFlowPanel`, `ServicePortalView`, `SettingsView`, `SmartFormsView`, `TaskCenterView`, `UsersView` (+ `HomeDashboard` dans `dashboard/`).
- **Nœuds Canvas BPM (`src/components/nodes/`) — 12 types** : `StartNode`, `ApprovalNode`, `DecisionNode`, `SendEmailNode`, `StageNode`, `HttpNode`, `SmartObjectNode`, `ParallelSplitNode`, `ParallelJoinNode`, `TimerNode`, `SetVariableNode`, `EndNode`.
- **Moteur SmartForms (`src/components/forms/`)** : `SmartFormRenderer.tsx` (runtime unique Preview / Portal / Task Inbox), `FormControlRegistry.tsx` (extensible, inclut `peoplePicker`, `signature`, `lookup`, `repeater`), `FormRulesEditor.tsx` (règles JSONLogic).
- **Modales & Panneaux (`src/components/modals/`)** : `GlobalSearchModal` (Command Palette `⌘K`), `ModeSelectorModal` (Demo vs Connected + MFA TOTP), `PackageTransferModal` (Export/Import `.tamam.json` + Dry-Run), `ImportSmartObjectWizardModal`, `SchemaSyncDiffModal`, `PersonalVaultPanel`, `JsonSchemaModal`, `SimulatorPanel`, `ValidationModal`.
- **Transverse** : Mode Démo (`InMemoryWorkflowRepository`) vs Mode Connecté (`HttpWorkflowRepository`), routage HTML5 (`useUrlRouter.ts`), trilingue **EN / FR / AR + RTL natif**, 4 Design Systems (`Corporate`, `Microsoft`, `Apple`, `SAP`) + Dark/Light Mode.

### 3.4 Règles de sécurité actives

1. **Authentification & Re-validation temps réel** : JWT Bearer HS256 avec secret fail-fast ≥ 32 octets ; `OnTokenValidated` re-vérifie à chaque requête en base que le compte est `Active` et que le rôle n'a pas changé. Mots de passe hachés en **PBKDF2-SHA256**, politique de robustesse (`PasswordPolicy`) et verrouillage de compte (*lockout*). Support SSO **OIDC** (`OidcAuthenticationService` avec `AllowAutoRedirect = false`) et échange **OAuth2 OBO**.
2. **RBAC granulaire par permissions** : Mapping centralisé dans `Permissions.cs` & `Roles.cs` (`workflows.write`, `designs.write`, `users.manage`, `users.read`, `AdminOnly`) synchronisé avec `src/types/roles.ts` (`ROLES.Designer`, `hasPermission`, `isAdminRole`, `canAccessRoute`) et appliqué dans les gardes UI (`AppLayout.tsx`, `App.tsx`, `UsersView.tsx`) + ACL par connexion (`ConnectionPermission` / `ConnectionAccessService`) + rôle `Administrator` réservé non assignable via API.
3. **Anti-SSRF strict (`SsrfGuard`)** : Vérification schéma HTTP/HTTPS uniquement, liste blanche `AllowedHosts` obligatoire, résolution post-DNS bloquant loopback, RFC1918, link-local / cloud metadata (`169.254.0.0/16`), IPv6 privées, CGNAT et multicast ; `AllowAutoRedirect = false` sur tous les clients HTTP sortants (OIDC, OBO, Graph, Connector).
4. **Protection des Secrets (Data Protection)** : `DataProtectionSecretProtector` (enveloppe JSON versionnée `{"v":1,"cipher":"..."}`, isolation par *purpose*) avec trousseau de clés persisté en base (`PersistKeysToDbContext<WorkflowEngineDbContext>`). `AllowWrite = false` par défaut sur les brokers SQL/SharePoint.
5. **Audit & Traçabilité** : `SecurityAuditEvent` (`SecurityAuditService`), `UserAuditLog`, `WorkflowAuditLog`, `InstanceEvent`, `CommandLog`, `ConnectionUsageLog`.
6. **Masquage & Sanitization** : `SensitiveDataMasker` masque par défaut en `***` toute variable contenant `password`, `secret`, `token`, `iban`, `salary` (sauf Admin ou permission `instance.view_sensitive`). `ErrorSanitizer` expurge les secrets des erreurs connecteurs.
7. **Défense en profondeur HTTP & Pièces jointes** : Rate Limiting (`AuthPolicy` 30 req/min/IP + Global 300 req/min), Headers (`CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`), validation pièces jointes (`AttachmentSecurityValidator` : magic bytes, limite 10 Mo, blocage exécutables, détection EICAR, empreinte SHA-256, anti-IDOR).

### 3.5 Conteneurisation, Packaging & CI/CD (Étape F.1)

- **Packages `.NET 10` RTM** : `backend/Directory.Packages.props` aligné sur les versions stables `.NET 10` (`Microsoft.EntityFrameworkCore.*`, `JwtBearer`, `DataProtection.EntityFrameworkCore`, `OpenApi`, `Mvc.Testing` en `10.0.15`, `Npgsql.EntityFrameworkCore.PostgreSQL` en `10.0.4`, `System.IdentityModel.Tokens.Jwt` en `8.19.2`) avec `TreatWarningsAsErrors=true`.
- **Images Docker** :
  - `backend/Dockerfile` : build multi-stage `mcr.microsoft.com/dotnet/sdk:10.0` → `aspnet:10.0`, exécution non-root (`USER app`), répertoires persistants `/var/lib/tamam/attachments` et `/home/app/.aspnet/DataProtection-Keys`, healthcheck `/health`.
  - `Dockerfile.frontend` + `nginx.conf` : build `node:22-alpine` (`VITE_API_BASE_URL=/api`) → `nginx:1.27-alpine`, reverse proxy `/api/` → `http://api:8080/api/`, `client_max_body_size 15m`, fallback SPA `try_files $uri $uri/ /index.html`, healthcheck `/nginx-health`.
- **Orchestration & Configuration** : `docker-compose.yml` (`postgres:17-alpine`, `api`, `web` avec healthchecks et volumes nommés `postgres_data`, `tamam_attachments`, `tamam_dataprotection`) + `.env.example` documenté.
- **Intégration Continue** : `.github/workflows/ci.yml` exécutant sur chaque `push`/`pull_request` le job Backend (`dotnet test backend/WorkflowEngine.sln --verbosity minimal`) et le job Frontend (`npm run build` + `npx vitest run`).
- **Assainissement documentaire** : anciens rapports obsolètes (`STATUS.md`, `ROADMAP_TACHES_RESTANTES.md`, `FEATURES_EXISTANTES.md`, `COMPTE_RENDU_ANALYSE_TECHNIQUE.md`) archivés sous `docs/archive/`.

---

## 4. Reste à faire & Écarts détectés (Backlog priorisé)

### P0 — Stabilisation & Industrialisation (Prérequis Production) — `[DONE — Étape F.1]`
- ~~Packaging Docker & CI/CD~~ : résolu (`backend/Dockerfile`, `Dockerfile.frontend`, `nginx.conf`, `docker-compose.yml`, `.env.example`, `.github/workflows/ci.yml`).
- ~~Packages .NET 10 Preview~~ : résolu (migration vers `.NET 10` RTM `10.0.15` / `Npgsql 10.0.4` avec `TreatWarningsAsErrors=true`).
- ~~Écart RBAC Frontend/Backend `Designer`~~ : résolu (`src/types/roles.ts`, gardes UI `AppLayout.tsx`/`App.tsx`, tests `DesignerRoleAuthorizationTests.cs` & `DesignerRoleRbac.test.tsx`).

### P1 — Jalon D.2 & Compléments Moteur / UX (Écarts vs `ROADMAP_TACHES_RESTANTES.md`)
4. **Jalon D.2 — Résilience Multi-Nœuds & Stockage Cloud** :
   - Activer la persistance durable **Wolverine Transactional Outbox** (actuellement configuré uniquement en mémoire dans `Program.cs`).
   - Implémenter un adaptateur `IBlobStorageService` objet (**S3 / MinIO / Azure Blob**) en complément de `LocalBlobStorageService`.
   - Ajouter **SignalR** pour les notifications temps réel (Task Center, ViewFlow) et **OpenTelemetry** (traces/métriques).
5. ~~**Nœuds & Déclencheurs BPM manquants**~~ — `[DONE — Étape F.2]` :
   - ~~Nœuds `Timer / Delay` et `Set Variable / Expression`~~ : implémentés (`SetVariableNodeExecutor`, `SafeExpressionEvaluator`, `TimerNodeExecutor`, `TimerResumeBackgroundService`, `TimerNode.tsx`, `SetVariableNode.tsx`).
   - ~~Déclencheurs réels : endpoint Webhook entrant (`POST /api/webhooks/{key}`) et scheduler CRON automatique~~ : implémentés (`WebhookEndpoints.cs` HMAC-SHA256 + anti-replay `CommandLog`, `CronTriggerBackgroundService` avec `Cronos`).
6. **Refactoring Frontend & UX** :
   - ~~Découper les stores monolithiques `useWorkflowStore.ts` (2 086 lignes) et `useSmartFormStore.ts` (1 329 lignes)~~ — `[DONE — Étape F.4]` (découpés en slices cohésifs < 350 lignes dans `src/store/workflow/` et `src/store/smartform/`). Reste à introduire TanStack Query et la pagination serveur sur les listes principales.
   - ~~Câbler la recherche globale (`⌘K` dans `AppLayout.tsx`, actuellement cosmétique) et ajouter `Undo / Redo` dans le Workflow Designer.~~ — `[DONE — Étape F.4]` (`GlobalSearchModal.tsx`, `Ctrl+K`, pile `Undo/Redo` 30 états `Ctrl+Z`/`Ctrl+Y` + barre d'outils canvas).
   - ~~Appliquer le flag `mfaEnforced` lors du login (actuellement persisté dans `SystemSettings` mais non appliqué).~~ — `[DONE — Étape F.3]`

### P2 — Enterprise & Commercialisation (`ROADMAP_TACHES_RESTANTES.md`)
7. ~~**Promotion & Packaging `Dev → Staging → Production`**~~ — `[DONE — Étape F.3]` : Export/import de packages portables `.tamam.json` signés SHA-256 (`POST /api/packages/export`, `POST /api/packages/import` avec `dryRun`, zéro secret, import atomique en `Draft` + placeholders de connexion `Unknown`, modale UI `PackageTransferModal.tsx`).
8. **Multi-Tenancy complet** : Ajout de `TenantId` + EF Core Global Query Filters (absent de toutes les entités).
9. **Connecteurs & Documentaire complémentaires** : Signature électronique (DocuSign/Yousign), génération PDF/Word depuis templates, Teams Adaptive Cards, tests E2E Playwright, Helm Chart Kubernetes, système de licences.

### P3 — Différenciation IA
10. Copilot IA de génération de Workflows/SmartForms, nœud IDP (OCR + LLM), Marketplace de templates métiers, PWA Mobile.

---

## 5. Décisions d'Architecture (ADR résumés)

| ID | Décision verrouillée | Portée |
| :--- | :--- | :--- |
| **ADR-001** | Standardisation `.NET 10` (`net10.0`), namespace `WorkflowEngine.*`, `Nullable=enable`, `TreatWarningsAsErrors=true`, Clean Architecture stricte (Domain sans dépendance framework). | Backend |
| **ADR-002** | Inversion de contrôle totale pour les handlers Wolverine CQRS : zéro référence EF Core dans `Application`, accès exclusif via Ports (`I*Repository`, `IUnitOfWork`). | Backend |
| **ADR-003/004** | Modèle riche DDD (`WorkflowError.Resolve()`, `WorkflowInstanceStateMachine`) et découplage `ReactFlowNodeData.Label` vs payloads d'exécution. | Domain / App |
| **ADR-005** | Stratégie bi-SGBD native (**PostgreSQL** & **SQL Server**) via Fluent API agnostique et sélection par configuration (`Database:Provider`) avec validation fail-fast. | Infrastructure |
| **ADR-006** | Pattern Port & Adapters Frontend (`WorkflowRepository`) : double mode **Démo** (`InMemoryWorkflowRepository`) vs **Connecté** (`HttpWorkflowRepository`), aucun `fetch()` direct dans les composants. | Frontend |
| **ADR-007** | SmartObjects versionnés (`SmartObject@Version`) supportant 3 providers : stockage interne JSON/JSONB, binding HTTP et Service Brokers natifs (Postgres, SQL Server, SharePoint, REST). | Fullstack |
| **ADR-008** | Sous-workflows `Stage` hiérarchiques avec pile d'exécution (`ExecutionStackJson`) permettant pause sur tâche humaine et reprise du graphe parent. | Moteur BPM |
| **ADR-009** | Sécurité Zéro-Trust : identité extraite uniquement du JWT `ClaimsPrincipal` (re-validé en BDD), permissions fines (`Permissions.cs`), Anti-SSRF post-DNS, secrets chiffrés via Data Protection persisté en BDD, `AllowWrite = false` par défaut sur les brokers. | Sécurité |
| **ADR-010** | Immutabilité & Idempotence : `WorkflowVersion` et `SmartFormVersion` immuables, verrouillage optimiste (`Version` / `409 Conflict`), transactions atomiques (`ExecuteInTransactionAsync`) et `Idempotency-Key` / `commandId`. | Fiabilité |

---

## 6. Journal des Itérations (Changelog chronologique)

| Date | Périmètre | Fichiers clés | Résultat Tests |
| :--- | :--- | :--- | :--- |
| `2026-10-17` | Socle initial Clean Architecture (.NET 10, bi-SGBD, React Flow, Demo/Connected, SmartObjects). | `WorkflowEngine.sln`, `20261017090110_InitialCreate.cs`, `WorkflowExecutionEngine.cs`, `useWorkflowStore.ts` | Baseline validée (Domain + App + Infra) |
| `2026-11-24` (`cd7b2f5`) | Import initial dépôt Git + audit technique initial & feuille de route commerciale. | `docs/COMPTE_RENDU_ANALYSE_TECHNIQUE.md`, `docs/ROADMAP_TACHES_RESTANTES.md`, `docs/STATUS.md`, `docs/DECISIONS.md` | 26 Backend (API 0/11 avant P0) |
| `2026-11-25` (`a8ce664`) | **Sprint 0 + Jalons A.1 & A.2** : Sécurité P0 (PBKDF2, RBAC, Rate Limit, Headers), SmartForms & Pièces jointes sécurisées, Idempotency/Concurrency, State Machine d'instance, `NodeExecution`, ViewFlow & masquage sensible, Skills `.agents/`. | `Program.cs`, `SmartFormEndpoints.cs`, `InstanceEndpoints.cs`, `SensitiveDataMasker.cs`, `InstanceViewFlowPanel.tsx`, migrations `20261124*` → `20261125111408` | 84 tests (47 Backend + 37 Frontend) |
| `2026-11-25` (`f762bbb`) | **Jalon A.3** : Versionning immuable `SmartFormVersion` (`Draft`/`Published`/`Archived`) aligné sur `WorkflowVersion`. | `SmartFormVersion.cs`, `SmartFormVersioningTests.cs`, `20261125140533_AddSmartFormImmutableVersioning.cs` | 100 % pass |
| `2026-11-27` (`c798583`) | **Jalons B.1, B.2, C.1, C.2, C.3, D.1, E.0, E.1, E.2a, E.2b, E.2c, E.3** : Connecteurs HTTP/SSRF, SmartObject@Version & Action Node, Délégation/OOO/Slots/SLA BackgroundService, Moteur JSONLogic, Service Portal & FormControlRegistry, Parallélisme Fork/Join, Lockout/DataProtection/Audit, OIDC externe, Brokers (Postgres, SQL Server, SharePoint Graph+Polly, REST), Discovery & Schema Sync, OBO & Gouvernance Connexions, `CAHIER_DE_RECETTE.md`. | `ConnectionEndpoints.cs`, `ExternalAuthEndpoints.cs`, `DelegationRuleEndpoints.cs`, `TaskEscalationBackgroundService.cs`, `PostgresServiceBroker.cs`, `SqlServerServiceBroker.cs`, `SharePointServiceBroker.cs`, `OboTokenExchangeService.cs`, `ServicePortalView.tsx`, `FormControlRegistry.tsx`, `ImportSmartObjectWizardModal.tsx`, `CAHIER_DE_RECETTE.md`, 13 migrations (`20261126*` → `20261127*`) | **224 / 224 passés** (**171** Backend : 32 Domain + 15 App + 10 Infra + 114 API ; **53** Frontend sur 14 fichiers) |
| `2026-11-28` | **Étape F.1 (Stabilisation P0, Rôle `Designer`, .NET 10 RTM, Docker & CI)** : archivage des anciens documents vers `docs/archive/`, synchronisation RBAC `Designer` dans `src/types/roles.ts` + gardes UI (`AppLayout.tsx`, `App.tsx`), migration `.NET 10` RTM (`10.0.15` / `Npgsql 10.0.4`), conteneurisation (`backend/Dockerfile`, `Dockerfile.frontend`, `nginx.conf`, `docker-compose.yml`, `.env.example`), workflow CI `.github/workflows/ci.yml`, tests RBAC `Designer` Backend & Frontend. | `docs/archive/*`, `src/types/roles.ts`, `src/components/layout/AppLayout.tsx`, `src/App.tsx`, `backend/Directory.Packages.props`, `backend/Dockerfile`, `Dockerfile.frontend`, `nginx.conf`, `docker-compose.yml`, `.env.example`, `.github/workflows/ci.yml`, `DesignerRoleAuthorizationTests.cs`, `DesignerRoleRbac.test.tsx` | **228 / 228 passés** (**172** Backend : 32 Domain + 15 App + 10 Infra + 115 API ; **56** Frontend sur 15 fichiers ; `npm run build` OK) |
| `2026-11-28` | **Étape F.2 (Nœuds Timer & Set Variable + Déclencheurs Webhook HMAC & CRON)** : évaluateur d'expressions déterministe sans `eval` (`SafeExpressionEvaluator`, `SetVariableNodeExecutor`), nœud `Timer` (`TimerNodeExecutor`, `WakeUpAt`/`WaitingNodeId` + `TimerResumeService`/`TimerResumeBackgroundService` avec concurrence optimiste), Webhook entrant `POST /api/webhooks/{workflowKey}` sécurisé HMAC-SHA256 (`Tamam.Webhooks.Secrets`) + anti-replay `CommandLog` + rotation de secret, scheduler CRON (`Cronos`, `CronTriggerService`, `CronTriggerBackgroundService`), migration EF Core `AddTimersAndTriggers`, nœuds React Flow `TimerNode.tsx` & `SetVariableNode.tsx` + inspecteurs + configuration `Manuel`/`Webhook HMAC`/`CRON` sur `StartNode.tsx`/`TriggerConfig.tsx`, 5 tests d'intégration `TimersVariablesAndTriggersTests.cs`. | `SetVariableNodeExecutor.cs`, `SafeExpressionEvaluator.cs`, `TimerNodeExecutor.cs`, `TimerResumeService.cs`, `TimerResumeBackgroundService.cs`, `WebhookEndpoints.cs`, `CronTriggerService.cs`, `CronTriggerBackgroundService.cs`, `20261128211500_AddTimersAndTriggers.cs`, `TimerNode.tsx`, `SetVariableNode.tsx`, `TimerConfig.tsx`, `SetVariableConfig.tsx`, `StartNode.tsx`, `TriggerConfig.tsx`, `TimersVariablesAndTriggersTests.cs` | **233 / 233 passés** (**177** Backend : 32 Domain + 15 App + 10 Infra + 120 API ; **56** Frontend sur 15 fichiers ; `npm run build` OK) |
| `2026-11-28` | **Étape F.3 (Packages d'Environnement `.tamam.json` & Enforcement MFA TOTP RFC 6238)** : export/import de packages portables signés SHA-256 (`EnvironmentPackageService.cs`, `PackageEndpoints.cs` : `POST /api/packages/export` & `POST /api/packages/import` avec `dryRun`, détection connexions manquantes, import atomique en `Draft` immuable via `IUnitOfWork.ExecuteInTransactionAsync`, placeholders `HealthStatus = "Unknown"`, zéro secret exporté, audit `PackageExported`/`PackageImported`), MFA TOTP RFC 6238 (`TotpGenerator.cs`, `SystemUser.EncryptedTotpSecret` sous `Tamam.Users.Mfa`, `SystemUser.IsMfaEnabled`, migration `AddUserMfaTotp`, endpoints `/api/auth/mfa/setup`, `/confirm`, `/verify` + enforcement `mfaEnforced` au login avec challenge token 5 min), modale UI `PackageTransferModal.tsx` (Designer & Dashboard), parcours MFA dans `ModeSelectorModal.tsx` et section d'activation MFA dans `SettingsView.tsx`, 3 tests d'intégration `PackagingAndMfaTests.cs`. | `EnvironmentPackageService.cs`, `PackageDtos.cs`, `PackageEndpoints.cs`, `TotpGenerator.cs`, `SystemUser.cs`, `AuthEndpoints.cs`, `JwtTokenService.cs`, `20261128213500_AddUserMfaTotp.cs`, `PackageTransferModal.tsx`, `ModeSelectorModal.tsx`, `SettingsView.tsx`, `PackagingAndMfaTests.cs` | **236 / 236 passés** (**180** Backend : 32 Domain + 15 App + 10 Infra + 123 API ; **56** Frontend sur 15 fichiers ; `npm run build` OK) |
| `2026-11-28` | **Étape F.4 (Recherche Globale `⌘K`, Undo/Redo Designer & Modularisation Stores Zustand)** : Command Palette globale `GlobalSearchModal.tsx` (`Ctrl+K` / `⌘K` ou clic barre de recherche dans `AppLayout.tsx`, filtrage temps réel sur Workflows, SmartForms, SmartObjects, Instances et Tâches, navigation clavier `↑`/`↓`/`Enter`/`Esc`), pile `Undo / Redo` 30 états sur le graphe React Flow (`graphSlice.ts`, raccourcis `Ctrl+Z` / `Ctrl+Y` et barre d'outils flottante sur `WorkflowCanvas.tsx`), découpage complet des stores monolithiques `useWorkflowStore.ts` (2 099 → 15 lignes via `src/store/workflow/*`) et `useSmartFormStore.ts` (1 329 → 16 lignes via `src/store/smartform/*`) en slices cohésifs (< 350 lignes/fichier) 100 % rétrocompatibles, 4 tests Vitest `GlobalSearchAndUndoRedo.test.tsx`. | `GlobalSearchModal.tsx`, `AppLayout.tsx`, `WorkflowCanvas.tsx`, `useWorkflowStore.ts`, `src/store/workflow/*`, `useSmartFormStore.ts`, `src/store/smartform/*`, `GlobalSearchAndUndoRedo.test.tsx` | **240 / 240 passés** (**180** Backend ; **60** Frontend sur 16 fichiers ; `npm run build` OK) |
| `2026-11-28` | **Validation & Durcissement Provider PostgreSQL (E2E)** : support insensible à la casse de `postgres`/`postgresql`/`npgsql` (`DependencyInjection.cs`, `WorkflowEngineDbContextFactory.cs`), correction clé `Database:ConnectionString` dans `appsettings.Development.json`, conversion des 24 migrations EF Core (`*.cs`, `*.Designer.cs`, `ModelSnapshot`) en schéma agnostique SQL Server / PostgreSQL (suppression des types `nvarchar`/`datetime2`/`bit`, ajout `Npgsql:ValueGenerationStrategy`, filtre d'index ANSI `"IdempotencyKey" IS NOT NULL`, `DROP DEFAULT` avant `ALTER COLUMN ... TYPE jsonb`), activation `MigrateAsync()` pour Npgsql dans `DatabaseInitializer.cs`, convertisseurs `DateTime` UTC globaux dans `WorkflowEngineDbContext.cs`, recherche JSONB `ILIKE` paramétrée dans `SmartObjectRepository.cs`, lookup email `ToLower()` dans `SystemUserRepository.cs`, et verrouillage par `PostgresProviderVerificationTests.cs` + `MultiProviderConfigurationTests.cs`. | `appsettings.Development.json`, `DependencyInjection.cs`, `WorkflowEngineDbContextFactory.cs`, `DatabaseInitializer.cs`, `WorkflowEngineDbContext.cs`, `SmartObjectRepository.cs`, `SystemUserRepository.cs`, `Migrations/*`, `MultiProviderConfigurationTests.cs`, `PostgresProviderVerificationTests.cs` | **246 / 246 passés** (**186** Backend : 32 Domain + 15 App + 16 Infra + 123 API ; **60** Frontend sur 16 fichiers) |
