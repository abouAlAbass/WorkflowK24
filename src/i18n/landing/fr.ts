import type { LandingTranslations } from './types';

export const landingFr: LandingTranslations = {
  seo: {
    title: 'Tamam Workflow Studio | Plateforme BPM & Automatisation des Processus',
    description:
      'Moteur de workflows visuels, SmartForms dynamiques et intégrations SI. Alternative souveraine et trilingue (FR/AR RTL/EN) à Microsoft Power Platform : déploiement facile, interface conviviale, import/export de packages, audit complet et base de données simple (PostgreSQL/SQL Server).',
    ogTitle: 'Tamam Workflow Studio — Automatisation BPM Souveraine',
    ogDescription:
      'Modélisez vos workflows, créez des formulaires dynamiques et automatisez vos validations en Français, Arabe (RTL) et Anglais.',
  },
  header: {
    brandName: 'TAMAM',
    brandSub: 'WORKFLOW STUDIO',
    nav: {
      features: 'Fonctionnalités',
      howItWorks: 'Comment ça marche',
      integrations: 'Intégrations',
      pricing: 'Tarifs',
      faq: 'FAQ',
    },
    viewDemo: 'Voir la démo',
    getStarted: 'Accéder à la plateforme',
    languageLabel: 'Choisir la langue',
    themeToggleLight: 'Passer en mode clair',
    themeToggleDark: 'Passer en mode sombre',
    openMenu: 'Ouvrir le menu de navigation',
    closeMenu: 'Fermer le menu de navigation',
  },
  hero: {
    eyebrow: 'BPM Souverain · Algérie & MENA',
    // Options de titre (FR) :
    // 1. Divisez vos délais de validation par 4, sur vos propres serveurs.
    // 2. L’alternative souveraine à Power Platform : workflows visuels et formulaires déployés en quelques jours.
    // 3. Reprenez le contrôle de vos processus métiers : zéro dépendance cloud, facturation en Dinars.
    headline: 'Divisez vos délais de validation par 4, sur vos propres serveurs.',
    subheadline:
      'L’alternative souveraine On-Premise à Microsoft Power Platform et aux outils d’automatisation Cloud pour l’Algérie et la région MENA. Déploiement Docker simple, interface conviviale trilingue, import/export de packages, piste d’audit complète et base de données simple (PostgreSQL ou SQL Server) — facturée en DZD.',
    ctaDemo: 'Voir la démo live',
    ctaStart: 'Démarrer',
    highlights: [
      'Arabe (RTL), Français et Anglais natifs',
      'On-Premise, Docker & Cloud Souverain',
      'Tarification prévisible en DZD',
    ],
    canvas: {
      title: 'Validation_Achat_v2.4',
      statusRunning: 'En cours',
      statusApproved: 'Approuvé',
      statusEscalated: 'Escaladé',
      slaTimerLabel: 'SLA',
      slaRemaining: '03h 42m restantes',
      nodes: {
        trigger: 'Soumission Formulaire',
        triggerSub: 'SmartForm · CAPEX',
        condition: 'Montant > 500k DA',
        conditionSub: 'Règle logique (ET)',
        approval: 'Direction Financière',
        approvalSub: 'Tâche · Quorum 1/1',
        escalate: 'Escalade DG / CFO',
        escalateSub: 'Délai > 24h',
      },
      inspector: {
        header: 'Propriétés du nœud',
        nodeName: 'Validation Direction Financière',
        assigneeLabel: 'Rôle assigné',
        assigneeValue: 'grp_directeurs_finance',
        slaLabel: 'Échéance SLA',
        slaValue: '24 heures · Escalade auto',
        escalationLabel: 'Cible d’escalade',
        escalationValue: 'DG / DAF Adjoint',
        outcomesLabel: 'Décisions',
        approveBtn: 'Approuver',
        rejectBtn: 'Rejeter',
      },
    },
  },
  trust: {
    title: 'Architecture d’entreprise et sécurité intégrées',
    items: [
      { id: 'onprem', label: 'On-Premise & Docker', detail: 'Hébergement 100 % local' },
      { id: 'sso', label: 'SSO OIDC & AD/LDAP', detail: 'Entra ID, Keycloak & MFA TOTP' },
      { id: 'audit', label: 'RBAC & Piste d’Audit', detail: 'Journaux immuables' },
      { id: 'encryption', label: 'Secrets Chiffrés', detail: 'DataProtection & Anti-SSRF' },
      { id: 'database', label: 'PostgreSQL & SQL Server', detail: 'Bi-SGBD, zéro verrouillage' },
    ],
  },
  features: {
    eyebrow: 'Cœur de Plateforme',
    title: 'Tout pour modéliser, exécuter et piloter vos processus',
    subtitle:
      'Quatre moteurs unifiés de bout en bout, de l’orchestration visuelle jusqu’au rendu dynamique des formulaires.',
    items: [
      {
        id: 'engine',
        tag: 'Orchestration',
        title: 'Moteur de Workflow Visuel',
        description:
          'Modélisez vos circuits de validation, actions automatiques et sous-processus sur un canevas interactif avec versionning immuable.',
        bullets: [
          'Déclencheurs : Manuel, Formulaire, CRON, Webhooks HMAC',
          'Branchements conditionnels (ET/OU) et parallélisme Fork/Join',
          'Timers, escalades SLA et sous-workflows hiérarchiques Stage',
          'Historique immuable et suivi temps réel ViewFlow',
        ],
      },
      {
        id: 'tasks',
        tag: 'Collaboration Humaine',
        title: 'Tâches & Pilotage SLA',
        description:
          'Offrez aux managers un centre de tâches unifié avec délégation, quorum d’approbation et suivi des échéances.',
        bullets: [
          'Assignation par utilisateur, rôle ou règle dynamique',
          'Délégation, réassignation, prise en charge et absence (OOO)',
          'Rappels automatiques et escalades SLA multi-niveaux',
          'Traçabilité complète et protection contre les conflits d’édition',
        ],
      },
      {
        id: 'formBuilder',
        tag: 'Interface No-Code',
        title: 'Form Builder Glisser-Déposer',
        description:
          'Créez des formulaires d’entreprise en quelques minutes avec composants réutilisables et règles conditionnelles JSONLogic.',
        bullets: [
          'Contrôles riches : Sélecteur annuaire, Signature, Lookup, Répéteur',
          'Visibilité conditionnelle, lecture seule et champs calculés',
          'Cycle de vie versionné (Brouillon, Publié, Archivé)',
          'Mise en page responsive avec miroir RTL/LTR natif',
        ],
      },
      {
        id: 'formEngine',
        tag: 'Exécution',
        title: 'Moteur de Formulaires Dynamique',
        description:
          'Affichez vos formulaires publiés dans le Portail de Services ou la boîte de tâches avec liaison de données et soumission atomique.',
        bullets: [
          'Liaison bidirectionnelle SmartObject et listes paginées',
          'Sauvegarde de brouillons et pièces jointes sécurisées',
          'Soumission atomique protégée par Idempotency-Key',
          'Validation côté serveur et masquage des données sensibles',
        ],
      },
    ],
  },
  howItWorks: {
    eyebrow: 'Méthodologie',
    title: 'Du goulot d’étranglement au processus automatisé en 4 étapes',
    subtitle:
      'Mettez en production vos premiers circuits métiers en quelques jours, sans armée de consultants.',
    steps: [
      {
        step: '01',
        title: 'Concevoir',
        description:
          'Assemblez votre formulaire par glisser-déposer et tracez les étapes, conditions et décisions du workflow.',
      },
      {
        step: '02',
        title: 'Connecter',
        description:
          'Reliez vos SmartObjects à vos bases SQL, APIs REST/SOAP, Active Directory ou ERP existants.',
      },
      {
        step: '03',
        title: 'Automatiser',
        description:
          'Publiez des versions immuables. Les demandes se déclenchent depuis le portail, par Webhook ou planification CRON.',
      },
      {
        step: '04',
        title: 'Piloter',
        description:
          'Suivez les instances en direct avec ViewFlow, contrôlez les SLA et promouvez vos packages entre environnements.',
      },
    ],
  },
  integrations: {
    eyebrow: 'Connectivité SI',
    title: 'Intégrez votre système d’information sans friction',
    subtitle:
      'Des connecteurs natifs et gouvernés protègent vos identifiants et sécurisent les échanges.',
    sharepointSpotlight: {
      eyebrow: 'Continuité SharePoint On-Premise',
      title: 'Le successeur moderne des workflows SharePoint retirés',
      summary:
        "Les workflows SharePoint On-Premise n'ont plus de support. Tamam prend le relais avec une suite complète de connecteurs natifs pour SharePoint 2016, 2019 et Subscription Edition (SE).",
      legacyLabel: 'Fin de support',
      legacyDetail:
        'Les moteurs de workflow SharePoint 2010 et 2013 ainsi que SharePoint Designer sont retirés et hors support, laissant les fermes On-Premise sans moteur de workflow moderne natif.',
      versions: [
        'SharePoint Server 2016',
        'SharePoint Server 2019',
        'SharePoint Server Subscription Edition (SE)',
      ],
      capabilities: [
        'CRUD complet sur les listes & opérations par lot',
        'Bibliothèques de documents, archivage & versions',
        'Gestion des permissions, groupes & héritage',
        'Métadonnées, taxonomie & types de contenu',
        'Déclencheurs événementiels sur création et mise à jour',
      ],
      noCloudBridgeNote:
        'Connexion directe sur réseau local (LAN/Intranet) — sans passerelle cloud hybride ni On-Premises Data Gateway.',
    },
    items: [
      {
        id: 'rest',
        name: 'REST & OpenAPI',
        category: 'APIs',
        description: 'Appelez vos APIs REST avec garde anti-SSRF, reprises automatiques et extraction JSONPath.',
      },
      {
        id: 'soap',
        name: 'Services SOAP / XML',
        category: 'SI Historique',
        description: 'Connectez les services web SOAP/XML bancaires, télécoms ou institutionnels existants.',
      },
      {
        id: 'webhooks',
        name: 'Webhooks HMAC',
        category: 'Événementiel',
        description: 'Déclenchez des workflows depuis vos applications tierces avec signature HMAC-SHA256.',
      },
      {
        id: 'sql',
        name: 'SQL Server & PostgreSQL',
        category: 'Bases de données',
        description: 'Brokers natifs avec découverte de schéma, garde d’écriture et mapping SmartObject.',
      },
      {
        id: 'directory',
        name: 'AD / LDAP & SSO OIDC',
        category: 'Identité',
        description: 'Authentification via Entra ID, Keycloak ou AD/LDAP avec échange de jeton OAuth2 OBO.',
      },
      {
        id: 'smtp',
        name: 'SMTP & Notifications',
        category: 'Messagerie',
        description: 'Envoyez des e-mails HTML personnalisés, rappels d’échéance et alertes d’escalade.',
      },
      {
        id: 'erp',
        name: 'ERP, CRM & SharePoint',
        category: 'Applications Métier',
        description: 'Synchronisez vos validations avec SAP, Odoo, Dynamics ou SharePoint de façon gouvernée.',
      },
      {
        id: 'packages',
        name: 'Packages d’Environnement',
        category: 'DevOps',
        description: 'Déployez de Dev vers Staging et Production via des manifestes portables signés SHA-256.',
      },
    ],
  },
  comparison: {
    eyebrow: 'Positionnement',
    title: 'Tamam Workflow Studio vs Microsoft Power Automate',
    subtitle:
      'Une comparaison factuelle centrée sur la dépendance au Cloud, la souveraineté des données en Algérie et la maîtrise des licences.',
    disclaimer:
      'Note : les fonctionnalités et tarifs de Microsoft Power Automate dépendent de votre offre Microsoft 365 / Power Platform. Vérifiez les conditions en vigueur auprès de votre revendeur.',
    columns: {
      criterion: 'Critère',
      tamam: 'Tamam Workflow Studio',
      competitor: 'Microsoft Power Automate',
    },
    rows: [
      {
        criterion: 'Déploiement & Souveraineté des données',
        tamam: '100 % On-Premise ou hébergé en Algérie (infrastructure souveraine, mode isolé possible, zéro dépendance Cloud)',
        competitor: 'Cloud uniquement (SaaS Microsoft, données hors d’Algérie, dépendant d’Internet)',
      },
      {
        criterion: 'Licences & Devise',
        tamam: 'Licence locale prévisible en DZD, tous connecteurs inclus',
        competitor: 'Abonnements Cloud en USD par utilisateur/flux avec frais de connecteurs Premium',
      },
      {
        criterion: 'Formulaires & Couche Données',
        tamam: 'Inclut nativement Tamam Forms et Tamam Objects dans une seule plateforme',
        competitor: 'Licences scindées entre Power Apps et Dataverse',
      },
      {
        criterion: 'Intégration On-Premise',
        tamam: 'Connexion directe sur le réseau local (REST, SQL Server, PostgreSQL, AD/LDAP, SMTP, SharePoint)',
        competitor: 'Nécessite des passerelles On-Premises Data Gateways pour joindre SQL, AD ou SharePoint locaux',
      },
      {
        criterion: 'Interface Arabe (RTL), Français & Anglais',
        tamam: 'Trilingue natif avec mise en page RTL complète d’origine',
        competitor: 'Interface multilingue ; les formulaires personnalisés demandent souvent des ajustements RTL',
      },
      {
        criterion: 'Déploiement, Import/Export & Audit',
        tamam: 'Déploiement Docker simple, import/export .tamam.json, piste d’audit immuable et base simple PostgreSQL / SQL Server',
        competitor: 'Administration tenant Cloud, solutions Dataverse ALM et options d’audit dédiées',
      },
      {
        criterion: 'Support & Contractualisation locale',
        tamam: 'Contractualisation en Algérie en DZD et support d’ingénierie régional',
        competitor: 'Facturation internationale en USD et niveaux de support Cloud globaux',
      },
    ],
  },
  pricing: {
    eyebrow: 'Tarifs Transparents en DZD',
    title: 'Une licence claire adaptée aux budgets locaux',
    subtitle:
      'Aucune facturation cachée par connecteur. Optez pour la souplesse mensuelle ou l’avantage annuel.',
    monthly: 'Mensuel',
    annual: 'Annuel',
    saveLabel: 'Économisez',
    perMonth: '/ mois',
    billedAnnually: 'Facturation annuelle',
    contactUs: 'Nous contacter',
    freePlaceholderNote: 'Tarif précisé lors du cadrage',
    plans: [
      {
        id: 'starter',
        name: 'Starter',
        description: 'Pour les directions souhaitant digitaliser leurs premiers circuits de validation.',
        cta: 'Choisir Starter',
        features: [
          'Workflow Designer visuel & SmartForms',
          'Centre de tâches avec délégation et rappels',
          'Connecteurs REST API, Webhooks & SMTP',
          'Déploiement PostgreSQL ou SQL Server',
          'Interface native FR / AR (RTL) / EN',
        ],
      },
      {
        id: 'pro',
        name: 'Professional',
        badge: 'Le plus choisi',
        highlighted: true,
        description: 'Pour les entreprises automatisant des processus transverses avec suivi SLA.',
        cta: 'Choisir Professional',
        features: [
          'Tout Starter, workflows illimités',
          'SmartObjects & brokers SQL / SharePoint / REST',
          'Escalades SLA, quorum et règles d’absence (OOO)',
          'Packages d’environnement (Dev → Staging → Prod)',
          'SSO OIDC & enforcement MFA TOTP',
        ],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        description: 'Pour banques, télécoms et secteur public exigeant souveraineté et SLA dédié.',
        cta: 'Demander un devis',
        features: [
          'Tout Professional, montée en charge illimitée',
          'Déploiement On-Premise isolé (air-gapped)',
          'Brokers ERP/SOAP sur mesure & marque blanche',
          'Support régional dédié & pack d’accompagnement',
          'SLA contractuel et dossier d’audit sécurité',
        ],
      },
    ],
    comparisonTitle: 'Comparatif détaillé des offres',
    comparisonHeaders: {
      feature: 'Capacité',
      starter: 'Starter',
      pro: 'Professional',
      enterprise: 'Enterprise',
    },
    comparisonRows: [
      { feature: 'Designers visuels Workflow & Form', starter: 'Inclus', pro: 'Inclus', enterprise: 'Inclus' },
      { feature: 'Trilingue FR / AR (RTL) / EN', starter: 'Inclus', pro: 'Inclus', enterprise: 'Inclus' },
      { feature: 'Support PostgreSQL & SQL Server', starter: '1 SGBD', pro: 'Complet', enterprise: 'Complet + HA' },
      { feature: 'Escalades SLA & Règles de délégation', starter: 'Essentiel', pro: 'Complet', enterprise: 'Complet' },
      { feature: 'SSO OIDC & OAuth2 OBO', starter: '—', pro: 'Inclus', enterprise: 'Inclus' },
      { feature: 'Déploiement isolé & SLA Support', starter: 'Standard', pro: 'Prioritaire', enterprise: 'Dédié' },
    ],
    pricingFaqTitle: 'Questions sur les tarifs',
    pricingFaqItems: [
      {
        question: 'Pouvons-nous héberger la plateforme dans notre propre datacenter en Algérie ?',
        answer:
          'Oui. Tamam Workflow Studio s’installe sur Docker, Linux ou Windows Server avec PostgreSQL ou SQL Server : 100 % de vos données restent chez vous.',
      },
      {
        question: 'Les connecteurs sont-ils facturés en supplément ?',
        answer:
          'Non. Les connecteurs REST, SOAP, Webhook, SMTP et bases de données sont inclus sans surcoût à l’exécution.',
      },
    ],
  },
  useCases: {
    eyebrow: 'Cas d’Usage Entreprise',
    title: 'Conçu pour les processus à fort impact opérationnel',
    subtitle:
      'Remplacez les validations par e-mail, parapheurs papier et fichiers Excel par des circuits traçables.',
    items: [
      {
        id: 'leave',
        sector: 'RH & Opérations',
        title: 'Congés & Notes de frais',
        description: 'Validation hiérarchique multi-niveaux, contrôle de solde, délégation en cas d’absence et export paie.',
      },
      {
        id: 'purchase',
        sector: 'Finance & Achats',
        title: 'Demandes d’achat (CAPEX/OPEX)',
        description: 'Routage selon seuils budgétaires, revues parallèles finance/technique et création de commande ERP.',
      },
      {
        id: 'onboarding',
        sector: 'RH & IT',
        title: 'Onboarding Collaborateurs & Prestataires',
        description: 'Coordination dossier RH, création de compte Active Directory, badge d’accès et dotation matériel.',
      },
      {
        id: 'incident',
        sector: 'IT & Qualité',
        title: 'Gestion des Incidents & Changements',
        description: 'Qualification structurée, chronomètres SLA, alertes d’escalade et journal d’audit complet.',
      },
      {
        id: 'documents',
        sector: 'Secteur Public & Juridique',
        title: 'Parapheur & Validation Documentaire',
        description: 'Pièces jointes versionnées, capture de signature et traçabilité réglementaire des approbations.',
      },
    ],
    testimonialsTitle: 'Retours pilotes & témoignages',
    testimonialsBadge: 'Exemples indicatifs — en attente de validation pilote',
    testimonials: [
      {
        quote:
          'Disposer d’une plateforme qui gère nativement le Français et l’Arabe RTL au sein de la même interface lève un frein majeur à l’adoption.',
        author: 'Responsable Transformation IT',
        role: 'Profil indicatif',
        organization: 'Secteur Public (Algérie)',
      },
      {
        quote:
          'Le déploiement sur PostgreSQL dans notre propre datacenter nous a permis de moderniser nos validations sans dépendance Cloud.',
        author: 'Architecte SI',
        role: 'Profil indicatif',
        organization: 'Services Financiers (MENA)',
      },
      {
        quote:
          'Le designer visuel et les SmartForms réutilisables ont réduit nos délais de mise en production de plusieurs semaines à quelques jours.',
        author: 'Directeur des Opérations',
        role: 'Profil indicatif',
        organization: 'Télécoms & Industrie',
      },
    ],
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Questions fréquentes',
    subtitle: 'Les réponses aux questions clés des équipes IT et métiers avant un pilote.',
    items: [
      {
        question: 'Comment Tamam se compare-t-il à Microsoft Power Platform ?',
        answer:
          'Tamam réunit workflows visuels, formulaires dynamiques, Tamam Objects et un Task Center convivial dans une plateforme auto-hébergée (.NET 10 + React) — avec déploiement facile, import/export de packages, audit complet, base PostgreSQL ou SQL Server simple et Arabe RTL natif sans dépendance Cloud.',
      },
      {
        question: 'Comment Tamam remplace-t-il les workflows SharePoint 2010/2013 et SharePoint Designer ?',
        answer:
          "Les workflows SharePoint On-Premise n'ont plus de support. Tamam prend le relais avec une suite complète de connecteurs natifs pour SharePoint 2016, 2019 et Subscription Edition (SE) : CRUD sur les listes, bibliothèques de documents, permissions, métadonnées, types de contenu et déclencheurs événementiels, directement sur votre réseau local sans passerelle cloud hybride.",
      },
      {
        question: 'Peut-on tester la plateforme sans installation ?',
        answer:
          'Oui. Cliquez sur « Tester la démo live » pour ouvrir le Workflow Designer et les SmartForms directement dans votre navigateur en mode Démo.',
      },
      {
        question: 'Quelles bases de données et annuaires sont supportés ?',
        answer:
          'PostgreSQL et Microsoft SQL Server en natif. L’authentification supporte le mode local avec MFA TOTP ainsi que OIDC (Entra ID, Keycloak, ADFS).',
      },
      {
        question: 'Comment fonctionne le support de l’Arabe (RTL) ?',
        answer:
          'Le passage en Arabe bascule automatiquement la direction du document en RTL, inverse les alignements et charge une typographie arabe adaptée (Cairo et Tajawal).',
      },
      {
        question: 'Comment promouvons-nous un workflow de Dev vers Production ?',
        answer:
          'Exportez un package portable .tamam.json signé SHA-256 (sans secrets) et exécutez une simulation à blanc (dry-run) avant import en Staging ou Production.',
      },
      {
        question: 'Proposez-vous un accompagnement pour migrer depuis un BPM existant ?',
        answer:
          'Oui. Nous proposons un cadrage et un programme pilote pour auditer vos processus critiques et accélérer leur migration.',
      },
    ],
  },
  footer: {
    ctaTitle: 'Prêt à moderniser vos processus d’entreprise ?',
    ctaSubtitle:
      'Explorez le studio interactif en quelques secondes ou connectez-vous à votre espace.',
    ctaDemo: 'Tester la démo live',
    ctaStart: 'Accéder à la plateforme',
    brandDesc:
      'Plateforme BPM, SmartForms et automatisation des processus — souveraine, trilingue et pensée pour les entreprises modernes.',
    columns: {
      product: {
        title: 'Plateforme',
        links: [
          { label: 'Moteur de Workflow', href: '#features' },
          { label: 'Form Builder', href: '#features' },
          { label: 'Intégrations', href: '#integrations' },
          { label: 'Tarifs (DZD)', href: '#pricing' },
        ],
      },
      resources: {
        title: 'Ressources',
        links: [
          { label: 'Démo interactive', href: '__DEMO_URL__' },
          { label: 'Documentation (Bientôt)', href: '__DOCS_URL__' },
          { label: 'FAQ', href: '#faq' },
          { label: 'Contacter l’équipe', href: '__CONTACT_URL__' },
        ],
      },
      legal: {
        title: 'Mentions légales',
        links: [
          { label: 'Conditions d’utilisation (À compléter)', href: '__TERMS_URL__' },
          { label: 'Politique de confidentialité (À compléter)', href: '__PRIVACY_URL__' },
        ],
      },
    },
    copyright: '© 2026 Tamam Workflow Studio. Tous droits réservés.',
  },
};
