import type { LandingTranslations } from './types';

export const landingEn: LandingTranslations = {
  seo: {
    title: 'Tamam Workflow Studio | Enterprise BPM & Process Automation Platform',
    description:
      'Modern enterprise workflow engine, SmartForms, and system integrations. Sovereign, trilingual (EN/FR/AR RTL) alternative to Microsoft Power Platform and cloud automation—easy to deploy with a friendly UI, package import/export, full audit trail, and a simple PostgreSQL/SQL Server database.',
    ogTitle: 'Tamam Workflow Studio — Enterprise Process Automation',
    ogDescription:
      'Design workflows, build dynamic forms, and automate approvals with native Arabic RTL, French, and English support.',
  },
  header: {
    brandName: 'TAMAM',
    brandSub: 'WORKFLOW STUDIO',
    nav: {
      features: 'Features',
      howItWorks: 'How it works',
      integrations: 'Integrations',
      pricing: 'Pricing',
      faq: 'FAQ',
    },
    viewDemo: 'View demo',
    getStarted: 'Get started',
    languageLabel: 'Select language',
    themeToggleLight: 'Switch to light mode',
    themeToggleDark: 'Switch to dark mode',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu',
  },
  hero: {
    eyebrow: 'Sovereign Enterprise BPM · Algeria & MENA',
    // Headline options (EN):
    // 1. Cut approval cycles from weeks to hours—deployed on your own servers.
    // 2. Replace costly cloud BPM with a sovereign workflow engine built for MENA.
    // 3. Ship auditable approvals and smart forms in days, with 100% local data control.
    headline: 'Cut approval cycles from weeks to hours—deployed on your own servers.',
    subheadline:
      'The sovereign on-premise alternative to Microsoft Power Platform and cloud-only automation for Algeria and MENA. Easy Docker deployment, a friendly trilingual UI, SHA-256 package import/export, full audit trails, and a simple PostgreSQL or SQL Server database—billed in DZD.',
    ctaDemo: 'View live demo',
    ctaStart: 'Get started',
    highlights: [
      'Native Arabic (RTL), French & English',
      'On-premise, Docker & Sovereign Cloud',
      'Predictable DZD licensing',
    ],
    canvas: {
      title: 'Purchase_Approval_v2.4',
      statusRunning: 'Running',
      statusApproved: 'Approved',
      statusEscalated: 'Escalated',
      slaTimerLabel: 'SLA',
      slaRemaining: '03h 42m left',
      nodes: {
        trigger: 'Form Submitted',
        triggerSub: 'SmartForm · CAPEX',
        condition: 'Amount > 500k DA',
        conditionSub: 'Decision Rule (AND)',
        approval: 'Finance Director',
        approvalSub: 'Task · Quorum 1/1',
        escalate: 'CFO Escalation',
        escalateSub: 'SLA > 24h',
      },
      inspector: {
        header: 'Node Properties',
        nodeName: 'Finance Director Approval',
        assigneeLabel: 'Assignee Role',
        assigneeValue: 'grp_finance_directors',
        slaLabel: 'SLA Deadline',
        slaValue: '24 hours · Auto-escalate',
        escalationLabel: 'Escalation Path',
        escalationValue: 'CFO / Deputy GM',
        outcomesLabel: 'Outcomes',
        approveBtn: 'Approve',
        rejectBtn: 'Reject',
      },
    },
  },
  trust: {
    title: 'Enterprise architecture & security built-in',
    items: [
      { id: 'onprem', label: 'On-Premise & Docker', detail: '100% local data residency' },
      { id: 'sso', label: 'OIDC SSO & AD/LDAP', detail: 'Entra ID, Keycloak & MFA TOTP' },
      { id: 'audit', label: 'RBAC & Audit Trail', detail: 'Immutable event & command logs' },
      { id: 'encryption', label: 'Encrypted Secrets', detail: 'DataProtection & Anti-SSRF' },
      { id: 'database', label: 'PostgreSQL & SQL Server', detail: 'Dual-DB, zero lock-in' },
    ],
  },
  features: {
    eyebrow: 'Standalone Business Platform',
    title: 'Build and run complete business systems—not just approval routing',
    subtitle:
      'Combine Tamam Objects, Tamam Forms, and the Workflow Engine to run full end-to-end applications without a separate ERP or custom backend.',
    standaloneMessage:
      'More than an approval engine: build and run complete business systems end-to-end with Tamam Forms and Tamam Objects.',
    items: [
      {
        id: 'objects',
        tag: 'Reusable Data Layer',
        title: 'Tamam Objects (Entities & Data Models)',
        description:
          'Model your business entities, relationships, and versioned schemas directly in Tamam—creating a reusable data layer without writing custom backend APIs.',
        bullets: [
          'Versioned business entities (SmartObject@Version) & relationships',
          'Internal JSON/JSONB storage or live SQL, REST, and SharePoint bindings',
          'Paginated lookups, schema discovery, and contract validation',
          'Zero separate ERP or custom backend required to persist business data',
        ],
      },
      {
        id: 'forms',
        tag: 'UI, Rules & Views',
        title: 'Tamam Forms (Dynamic Forms & Views)',
        description:
          'Design dynamic forms, master-detail views, validation rules, and operational lists/dashboards bound directly to Tamam Objects.',
        bullets: [
          'Drag-and-drop builder: People Picker, Signature, Lookup, Repeater',
          'JSONLogic validation, conditional visibility & calculated fields',
          'Master-detail views, Service Portal lists, drafts & attachments',
          'Atomic submission (Idempotency-Key) & native RTL/LTR mirroring',
        ],
      },
      {
        id: 'engine',
        tag: 'Orchestration',
        title: 'Visual Workflow Engine',
        description:
          'Automate end-to-end business logic, state transitions, and sub-processes on an interactive canvas with immutable versioning.',
        bullets: [
          'Triggers: Manual, Tamam Form, CRON schedule, HMAC Webhooks',
          'Conditional branching (AND/OR), parallel split & join',
          'Timers, SetVariable expressions & hierarchical Stage sub-workflows',
          'Immutable version history & real-time ViewFlow execution trace',
        ],
      },
      {
        id: 'tasks',
        tag: 'Human Tasks & SLA',
        title: 'Task Center, SLAs & Escalations',
        description:
          'Coordinate teams inside a unified Task Center with delegation, quorum slots, automated reminders, and multi-level escalations.',
        bullets: [
          'Role, group, or dynamic user task assignments',
          'Delegation, reassignment, claim/release & Out-of-Office rules',
          'Automated SLA timers, reminders, and escalation paths',
          'Full audit trail and optimistic concurrency protection',
        ],
      },
    ],
  },
  howItWorks: {
    eyebrow: 'Methodology',
    title: 'From process bottleneck to automated workflow in 4 steps',
    subtitle:
      'Deliver production processes rapidly without armies of specialized consultants.',
    steps: [
      {
        step: '01',
        title: 'Design',
        description:
          'Build your form with drag-and-drop fields and draw your workflow stages, conditions, and approval outcomes.',
      },
      {
        step: '02',
        title: 'Connect',
        description:
          'Bind SmartObjects to your existing SQL databases, REST/SOAP APIs, Active Directory, or ERP endpoints.',
      },
      {
        step: '03',
        title: 'Automate',
        description:
          'Publish immutable versions. Requests trigger automatically from the portal, webhooks, or CRON schedules.',
      },
      {
        step: '04',
        title: 'Monitor',
        description:
          'Track live instances with ViewFlow, enforce SLAs, spot bottlenecks, and export portable environment packages.',
      },
    ],
  },
  integrations: {
    eyebrow: 'Connectivity',
    title: 'Connect seamlessly to your existing IT landscape',
    subtitle:
      'Native service brokers and governed connections keep credentials encrypted and data flowing securely.',
    sharepointSpotlight: {
      eyebrow: 'SharePoint On-Premise Continuity',
      title: 'The modern successor to retired SharePoint Workflows',
      summary:
        'SharePoint On-Premise Workflows are out of support. Tamam takes over with rich native connectors for SharePoint 2016, 2019, and Subscription Edition (SE).',
      legacyLabel: 'End of Support',
      legacyDetail:
        'SharePoint 2010 & 2013 workflow engines and SharePoint Designer are retired and out of support, leaving on-premise farms without a native modern workflow engine.',
      versions: [
        'SharePoint Server 2016',
        'SharePoint Server 2019',
        'SharePoint Server Subscription Edition (SE)',
      ],
      capabilities: [
        'List items CRUD & batch operations',
        'Document libraries, check-in/out & versioning',
        'Permissions, groups & role inheritance',
        'Metadata, managed terms & content types',
        'Event triggers on item creation & updates',
      ],
      noCloudBridgeNote:
        'Direct LAN / intranet connectivity — zero hybrid cloud bridges or On-Premises Data Gateways required.',
    },
    items: [
      {
        id: 'rest',
        name: 'REST & OpenAPI',
        category: 'APIs',
        description: 'Invoke external REST endpoints with SSRF protection, retries, and JSONPath extraction.',
      },
      {
        id: 'soap',
        name: 'SOAP / XML Services',
        category: 'Legacy & Enterprise',
        description: 'Integrate with legacy banking, telecom, and government SOAP/XML web services.',
      },
      {
        id: 'webhooks',
        name: 'HMAC Webhooks',
        category: 'Event-Driven',
        description: 'Trigger workflows from external apps with HMAC-SHA256 signature verification & anti-replay.',
      },
      {
        id: 'sql',
        name: 'SQL Server & PostgreSQL',
        category: 'Databases',
        description: 'Native database brokers with schema discovery, read/write guards, and SmartObject mapping.',
      },
      {
        id: 'directory',
        name: 'AD / LDAP & OIDC SSO',
        category: 'Identity',
        description: 'Authenticate via Entra ID, Keycloak, or AD/LDAP with OAuth2 On-Behalf-Of token exchange.',
      },
      {
        id: 'smtp',
        name: 'SMTP & Notifications',
        category: 'Messaging',
        description: 'Send templated HTML email notifications, reminders, and SLA escalation alerts.',
      },
      {
        id: 'erp',
        name: 'ERP, CRM & SharePoint',
        category: 'Business Apps',
        description: 'Sync approvals with SAP, Odoo, Dynamics, or SharePoint lists via governed connectors.',
      },
      {
        id: 'packages',
        name: 'Environment Packages',
        category: 'DevOps',
        description: 'Promote workflows, forms, and SmartObjects across Dev, Staging, and Prod with SHA-256 manifests.',
      },
    ],
  },
  comparison: {
    eyebrow: 'Positioning',
    title: 'Tamam Workflow Studio vs. Microsoft Power Automate',
    subtitle:
      'A factual comparison focused on cloud dependency, data sovereignty in Algeria, and total licensing predictability.',
    disclaimer:
      'Note: Microsoft Power Automate capabilities and licensing terms depend on your Microsoft 365 / Power Platform plan. Verify current Microsoft licensing with your vendor.',
    columns: {
      criterion: 'Criterion',
      tamam: 'Tamam Workflow Studio',
      competitor: 'Microsoft Power Automate',
    },
    rows: [
      {
        criterion: 'Deployment & Data Residency',
        tamam: '100% On-Premise or hosted in Algeria (sovereign infrastructure, air-gapped capable, zero external cloud dependency)',
        competitor: 'Cloud-only (Microsoft SaaS, data hosted outside Algeria, internet-dependent)',
      },
      {
        criterion: 'Licensing & Currency',
        tamam: 'Predictable local licensing in DZD with all connectors included',
        competitor: 'Per-user / per-flow USD cloud subscriptions with premium connector fees',
      },
      {
        criterion: 'Forms & Data Layer',
        tamam: 'Includes Tamam Forms and Tamam Objects natively in one platform',
        competitor: 'Splits licensing across Power Apps + Dataverse',
      },
      {
        criterion: 'On-Premise Integration',
        tamam: 'Connects directly on the local network (REST, SQL Server, PostgreSQL, AD/LDAP, SMTP, SharePoint)',
        competitor: 'Requires On-Premises Data Gateways to reach local SQL, AD, or SharePoint',
      },
      {
        criterion: 'Arabic (RTL), French & English UI',
        tamam: 'Native trilingual UI with full RTL mirroring out of the box',
        competitor: 'Multilingual UI; custom forms often require manual RTL layout adjustments',
      },
      {
        criterion: 'Deployment, Import/Export & Audit',
        tamam: 'Easy Docker/on-prem deploy, portable .tamam.json import/export, full immutable audit & simple PostgreSQL/SQL Server DB',
        competitor: 'Cloud tenant setup, Dataverse solutions ALM, and separate audit log tiers',
      },
      {
        criterion: 'Local Support & Contracting',
        tamam: 'Direct Algerian contracting in DZD & regional engineering support',
        competitor: 'International USD cloud billing & global partner support tiers',
      },
    ],
  },
  pricing: {
    eyebrow: 'Transparent Pricing in DZD',
    title: 'Simple licensing built for local budgets',
    subtitle:
      'No hidden per-connector surcharges. Choose monthly flexibility or save with annual billing.',
    monthly: 'Monthly',
    annual: 'Annual',
    saveLabel: 'Save',
    perMonth: '/ month',
    billedAnnually: 'Billed annually',
    contactUs: 'Contact us',
    freePlaceholderNote: 'Pricing finalized during scoping',
    plans: [
      {
        id: 'starter',
        name: 'Starter',
        description: 'For departments & growing teams digitizing their first core approval workflows.',
        cta: 'Start with Starter',
        features: [
          'Visual Workflow Designer & SmartForms',
          'Task Center with delegation & reminders',
          'REST API, Webhooks & SMTP connectors',
          'PostgreSQL or SQL Server deployment',
          'Native EN / FR / AR (RTL) interface',
        ],
      },
      {
        id: 'pro',
        name: 'Professional',
        badge: 'Most Popular',
        highlighted: true,
        description: 'For mid-to-large organizations automating cross-department processes with SLAs.',
        cta: 'Get Professional',
        features: [
          'Everything in Starter, unlimited workflows',
          'SmartObjects & SQL/SharePoint/REST brokers',
          'SLA escalations, quorum slots & OOO rules',
          'Environment packages (Dev → Staging → Prod)',
          'OIDC SSO & MFA TOTP enforcement',
        ],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        description: 'For banks, telecoms, and public sector entities requiring sovereignty & dedicated SLAs.',
        cta: 'Request custom quote',
        features: [
          'Everything in Professional, unlimited scale',
          'On-premise / air-gapped sovereign deployment',
          'Custom ERP/SOAP brokers & white-label themes',
          'Dedicated regional support & migration pack',
          'Custom SLA & security audit documentation',
        ],
      },
    ],
    comparisonTitle: 'Plan feature comparison',
    comparisonHeaders: {
      feature: 'Capability',
      starter: 'Starter',
      pro: 'Professional',
      enterprise: 'Enterprise',
    },
    comparisonRows: [
      { feature: 'Visual Workflow & Form Designers', starter: 'Included', pro: 'Included', enterprise: 'Included' },
      { feature: 'Trilingual EN / FR / AR (RTL)', starter: 'Included', pro: 'Included', enterprise: 'Included' },
      { feature: 'PostgreSQL & SQL Server Support', starter: 'Single DB', pro: 'Full', enterprise: 'Full + HA' },
      { feature: 'SLA Escalations & Delegation Rules', starter: 'Basic', pro: 'Full', enterprise: 'Full' },
      { feature: 'OIDC SSO & OAuth2 OBO', starter: '—', pro: 'Included', enterprise: 'Included' },
      { feature: 'On-Premise Air-Gapped & Support SLA', starter: 'Standard', pro: 'Priority', enterprise: 'Dedicated' },
    ],
    pricingFaqTitle: 'Pricing questions',
    pricingFaqItems: [
      {
        question: 'Can we deploy on-premise in our own datacenter in Algeria?',
        answer:
          'Yes. Tamam Workflow Studio runs on Docker, Linux, or Windows Server with PostgreSQL or SQL Server, keeping 100% of your process data inside your infrastructure.',
      },
      {
        question: 'Are connectors billed separately?',
        answer:
          'No. Built-in REST, SOAP, Webhook, SMTP, and database brokers are included in your plan without per-execution surcharges.',
      },
    ],
  },
  useCases: {
    eyebrow: 'Standalone Business Applications',
    title: 'Run complete business systems end-to-end on Tamam',
    subtitle:
      'Go beyond simple approval routing: model entities in Tamam Objects, build master-detail screens and lists in Tamam Forms, and automate tasks & SLAs in one standalone platform.',
    items: [
      {
        id: 'leave',
        sector: 'HRIS & Operations',
        title: 'Full Leave, Expense & Employee Portal',
        description:
          'Employee entities & balances in Tamam Objects, self-service dashboards and master-detail claims in Tamam Forms, plus multi-level SLA approvals.',
      },
      {
        id: 'purchase',
        sector: 'Procurement & Finance',
        title: 'End-to-End Procurement & Vendor System',
        description:
          'Vendor catalogs, purchase orders, and line-item repeaters managed standalone in Tamam Objects & Forms—with budget routing and ERP sync when needed.',
      },
      {
        id: 'onboarding',
        sector: 'HR & IT Service Desk',
        title: 'Employee Lifecycle & Asset Tracking',
        description:
          'Track personnel records, IT equipment inventories, access requests, and parallel provisioning checklists in one unified application.',
      },
      {
        id: 'incident',
        sector: 'ITSM & Quality',
        title: 'Incident, Change & Non-Conformity System',
        description:
          'Structured ticket entities, searchable lists, root-cause master-detail views, SLA countdowns, and automated escalation workflows.',
      },
      {
        id: 'documents',
        sector: 'Public Sector & Legal',
        title: 'Case, Contract & Registry Management',
        description:
          'Full case dossiers with versioned attachments, electronic signatures, relational metadata in Tamam Objects, and auditable decision trails.',
      },
      {
        id: 'operations',
        sector: 'Custom Line-of-Business',
        title: 'Bespoke Departmental Mini-ERPs',
        description:
          'Replace fragile spreadsheets and legacy Access/SharePoint apps with a complete, self-hosted business application—zero custom backend code.',
      },
    ],
    testimonialsTitle: 'Customer stories & pilot feedback',
    testimonialsBadge: 'Placeholder quotes — pending pilot validation',
    testimonials: [
      {
        quote:
          'Having a workflow platform that natively supports both French and Arabic RTL in the same organization removes a major adoption barrier for our regional teams.',
        author: 'IT Transformation Lead',
        role: 'Placeholder Profile',
        organization: 'Public Administration Sector (Algeria)',
      },
      {
        quote:
          'Deploying on PostgreSQL inside our own datacenter while keeping REST integration simple allowed us to modernize approvals without cloud lock-in.',
        author: 'Enterprise Architect',
        role: 'Placeholder Profile',
        organization: 'Financial Services (MENA)',
      },
      {
        quote:
          'The visual designer and reusable SmartForms cut our process delivery time from weeks of custom code to a few days.',
        author: 'Operations Director',
        role: 'Placeholder Profile',
        organization: 'Telecom & Industry',
      },
    ],
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Frequently asked questions',
    subtitle: 'Everything IT and operations teams ask before starting a pilot.',
    items: [
      {
        question: 'How does Tamam compare to Microsoft Power Platform for enterprise teams?',
        answer:
          'Tamam delivers visual workflows, dynamic SmartForms, Tamam Objects, and a friendly Task Center in one self-hosted .NET 10 + React platform—with easy deployment, package import/export, full audit trails, a simple PostgreSQL or SQL Server database, and native Arabic RTL without cloud lock-in.',
      },
      {
        question: 'How does Tamam replace retired SharePoint 2010/2013 workflows and SharePoint Designer?',
        answer:
          'SharePoint On-Premise Workflows are out of support. Tamam takes over with rich native connectors for SharePoint 2016, 2019, and Subscription Edition (SE)—covering list items CRUD, document libraries, permissions, metadata, content types, and event triggers directly on your LAN without hybrid cloud bridges.',
      },
      {
        question: 'Can we try the platform without installing anything?',
        answer:
          'Yes. Click "View live demo" to launch the interactive Workflow Designer and SmartForms directly in your browser using Demo mode.',
      },
      {
        question: 'What databases and identity providers are supported?',
        answer:
          'Tamam runs natively on PostgreSQL and Microsoft SQL Server. Authentication supports local PBKDF2 + TOTP MFA as well as external OIDC providers (Microsoft Entra ID, Keycloak, ADFS).',
      },
      {
        question: 'How does Arabic RTL work?',
        answer:
          'Switching to Arabic automatically updates the document direction to RTL, mirrors layouts and navigation, loads optimized Arabic typography (Cairo & Tajawal), and adapts form rendering.',
      },
      {
        question: 'How are workflows promoted from Development to Production?',
        answer:
          'You can export portable .tamam.json environment packages signed with SHA-256 (excluding secrets) and run a dry-run validation before importing into Staging or Production.',
      },
      {
        question: 'Do you offer migration assistance from legacy BPM tools?',
        answer:
          'Yes. We provide structured scoping and pilot programs to audit your existing approval workflows and migrate priority processes.',
      },
    ],
  },
  footer: {
    ctaTitle: 'Ready to modernize your enterprise workflows?',
    ctaSubtitle:
      'Explore the interactive studio in seconds or sign in to your workspace.',
    ctaDemo: 'View live demo',
    ctaStart: 'Access platform',
    brandDesc:
      'Enterprise BPM, SmartForms, and process automation platform—sovereign, trilingual, and built for modern organizations.',
    brandSignature:
      'Tamam (تمام) — From the Arabic for seamless fulfilment: the quiet certainty that every workflow runs its full course, with nothing left hanging.',
    columns: {
      product: {
        title: 'Platform',
        links: [
          { label: 'Workflow Engine', href: '#features' },
          { label: 'Form Builder', href: '#features' },
          { label: 'Integrations', href: '#integrations' },
          { label: 'Pricing (DZD)', href: '#pricing' },
        ],
      },
      resources: {
        title: 'Resources',
        links: [
          { label: 'Live Demo', href: '__DEMO_URL__' },
          { label: 'Documentation (Soon)', href: '__DOCS_URL__' },
          { label: 'FAQ', href: '#faq' },
          { label: 'Contact Sales', href: '__CONTACT_URL__' },
        ],
      },
      legal: {
        title: 'Legal',
        links: [
          { label: 'Terms of Service (Placeholder)', href: '__TERMS_URL__' },
          { label: 'Privacy Policy (Placeholder)', href: '__PRIVACY_URL__' },
        ],
      },
    },
    copyright: '© 2026 Tamam Workflow Studio. All rights reserved.',
  },
};
