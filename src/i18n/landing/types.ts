export interface LandingFeatureItem {
  id: 'objects' | 'forms' | 'engine' | 'tasks';
  tag: string;
  title: string;
  description: string;
  bullets: string[];
}

export interface LandingStepItem {
  step: string;
  title: string;
  description: string;
}

export interface LandingIntegrationItem {
  id: string;
  name: string;
  category: string;
  description: string;
}

export interface LandingSharePointSpotlight {
  eyebrow: string;
  title: string;
  summary: string;
  legacyLabel: string;
  legacyDetail: string;
  versions: string[];
  capabilities: string[];
  noCloudBridgeNote: string;
}

export interface LandingComparisonRow {
  criterion: string;
  tamam: string;
  competitor: string;
  needsValidation?: boolean;
}

export interface LandingPricingPlan {
  id: 'starter' | 'pro' | 'enterprise';
  name: string;
  badge?: string;
  description: string;
  cta: string;
  features: string[];
  highlighted?: boolean;
}

export interface LandingPricingComparisonRow {
  feature: string;
  starter: string;
  pro: string;
  enterprise: string;
}

export interface LandingUseCaseItem {
  id: string;
  sector: string;
  title: string;
  description: string;
}

export interface LandingTestimonialItem {
  quote: string;
  author: string;
  role: string;
  organization: string;
}

export interface LandingFaqItem {
  question: string;
  answer: string;
}

export interface LandingTranslations {
  seo: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
  };
  header: {
    brandName: string;
    brandSub: string;
    nav: {
      features: string;
      howItWorks: string;
      integrations: string;
      pricing: string;
      faq: string;
    };
    viewDemo: string;
    getStarted: string;
    languageLabel: string;
    themeToggleLight: string;
    themeToggleDark: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    ctaDemo: string;
    ctaStart: string;
    highlights: string[];
    canvas: {
      title: string;
      statusRunning: string;
      statusApproved: string;
      statusEscalated: string;
      slaTimerLabel: string;
      slaRemaining: string;
      nodes: {
        trigger: string;
        triggerSub: string;
        condition: string;
        conditionSub: string;
        approval: string;
        approvalSub: string;
        escalate: string;
        escalateSub: string;
      };
      inspector: {
        header: string;
        nodeName: string;
        assigneeLabel: string;
        assigneeValue: string;
        slaLabel: string;
        slaValue: string;
        escalationLabel: string;
        escalationValue: string;
        outcomesLabel: string;
        approveBtn: string;
        rejectBtn: string;
      };
    };
  };
  trust: {
    title: string;
    items: {
      id: 'onprem' | 'sso' | 'audit' | 'encryption' | 'database';
      label: string;
      detail: string;
    }[];
  };
  features: {
    eyebrow: string;
    title: string;
    subtitle: string;
    standaloneMessage: string;
    items: LandingFeatureItem[];
  };
  howItWorks: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: LandingStepItem[];
  };
  integrations: {
    eyebrow: string;
    title: string;
    subtitle: string;
    sharepointSpotlight: LandingSharePointSpotlight;
    items: LandingIntegrationItem[];
  };
  comparison: {
    eyebrow: string;
    title: string;
    subtitle: string;
    disclaimer: string;
    columns: {
      criterion: string;
      tamam: string;
      competitor: string;
    };
    rows: LandingComparisonRow[];
  };
  pricing: {
    eyebrow: string;
    title: string;
    subtitle: string;
    monthly: string;
    annual: string;
    saveLabel: string;
    perMonth: string;
    billedAnnually: string;
    contactUs: string;
    freePlaceholderNote: string;
    plans: LandingPricingPlan[];
    comparisonTitle: string;
    comparisonHeaders: {
      feature: string;
      starter: string;
      pro: string;
      enterprise: string;
    };
    comparisonRows: LandingPricingComparisonRow[];
    pricingFaqTitle: string;
    pricingFaqItems: LandingFaqItem[];
  };
  useCases: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: LandingUseCaseItem[];
    testimonialsTitle: string;
    testimonialsBadge: string;
    testimonials: LandingTestimonialItem[];
  };
  faq: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: LandingFaqItem[];
  };
  footer: {
    ctaTitle: string;
    ctaSubtitle: string;
    ctaDemo: string;
    ctaStart: string;
    brandDesc: string;
    brandSignature: string;
    columns: {
      product: { title: string; links: { label: string; href: string }[] };
      resources: { title: string; links: { label: string; href: string }[] };
      legal: { title: string; links: { label: string; href: string }[] };
    };
    copyright: string;
  };
}
