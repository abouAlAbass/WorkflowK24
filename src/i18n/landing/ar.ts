import type { LandingTranslations } from './types';

export const landingAr: LandingTranslations = {
  seo: {
    title: 'Tamam Workflow Studio | منصة أتمتة سير العمل والعمليات المؤسسية',
    description:
      'محرك سير عمل مرئي ونماذج ذكية وتكامل مع الأنظمة المؤسسية. بديل سيادي ثلاثي اللغات (العربية RTL / الفرنسية / الإنجليزية) لمنصة Microsoft Power Platform: نشر سهل، واجهة استخدام ودية، استيراد وتصدير الحزم، سجل تدقيق شامل، وقاعدة بيانات بسيطة (PostgreSQL أو SQL Server).',
    ogTitle: 'Tamam Workflow Studio — أتمتة العمليات المؤسسية',
    ogDescription:
      'صمّم مسارات الموافقة والنماذج الديناميكية وأتمت المهام بدعم أصلي للغة العربية (RTL) والفرنسية والإنجليزية.',
  },
  header: {
    brandName: 'TAMAM',
    brandSub: 'WORKFLOW STUDIO',
    nav: {
      features: 'المزايا',
      howItWorks: 'كيف يعمل',
      integrations: 'التكاملات',
      pricing: 'الأسعار',
      faq: 'الأسئلة الشائعة',
    },
    viewDemo: 'معاينة العرض التفاعلي',
    getStarted: 'الدخول إلى المنصة',
    languageLabel: 'اختر اللغة',
    themeToggleLight: 'التبديل إلى الوضع الفاتح',
    themeToggleDark: 'التبديل إلى الوضع الداكن',
    openMenu: 'فتح قائمة التنقل',
    closeMenu: 'إغلاق قائمة التنقل',
  },
  hero: {
    eyebrow: 'أتمتة العمليات السيادية · الجزائر و MENA',
    // خيارات العنوان (AR):
    // 1. قلّص آجال الموافقات من أسابيع إلى ساعات، على خوادمك الخاصة.
    // 2. البديل السيادي لـ Power Platform: مسارات عمل ونماذج ذكية جاهزة في أيام.
    // 3. تحكّم كامل في إجراءات مؤسستك: استضافة محلية ودعم عربي أصلي وتسعير بالدينار.
    headline: 'قلّص آجال الموافقات من أسابيع إلى ساعات، على خوادمك الخاصة.',
    subheadline:
      'البديل السيادي المحلي لمنصة Microsoft Power Platform وأدوات الأتمتة السحابية في الجزائر ومنطقة MENA. نشر سهل عبر Docker، واجهة استخدام ودية وسلسة، استيراد وتصدير الحزم، سجل تدقيق كامل، وقاعدة بيانات بسيطة (PostgreSQL أو SQL Server) — بتسعير بالدينار الجزائري.',
    ctaDemo: 'تجربة العرض التفاعلي',
    ctaStart: 'ابدأ الآن',
    highlights: [
      'عربي (RTL) وفرنسي وإنجليزي أصلي',
      'نشر محلي On-Premise أو Docker',
      'تسعير واضح بالدينار الجزائري',
    ],
    canvas: {
      title: 'اعتماد_طلب_شراء_v2.4',
      statusRunning: 'قيد التنفيذ',
      statusApproved: 'معتمد',
      statusEscalated: 'مُصعَّد',
      slaTimerLabel: 'SLA',
      slaRemaining: 'متبقي 03 س 42 د',
      nodes: {
        trigger: 'إرسال النموذج',
        triggerSub: 'SmartForm · CAPEX',
        condition: 'المبلغ > 500 ألف د.ج',
        conditionSub: 'قاعدة شرطية (AND)',
        approval: 'الإدارة المالية',
        approvalSub: 'مهمة · نصاب 1/1',
        escalate: 'تصعيد المدير العام',
        escalateSub: 'تجاوز 24 ساعة',
      },
      inspector: {
        header: 'خصائص العقدة',
        nodeName: 'موافقة الإدارة المالية',
        assigneeLabel: 'الدور المعيّن',
        assigneeValue: 'grp_finance_directors',
        slaLabel: 'مهلة SLA',
        slaValue: '24 ساعة · تصعيد تلقائي',
        escalationLabel: 'مسار التصعيد',
        escalationValue: 'المدير المالي / المدير العام',
        outcomesLabel: 'القرارات',
        approveBtn: 'موافقة',
        rejectBtn: 'رفض',
      },
    },
  },
  trust: {
    title: 'بنية مؤسسية وأمان مدمج على مستوى النظام',
    items: [
      { id: 'onprem', label: 'نشر محلي و Docker', detail: 'سيادة كاملة على البيانات' },
      { id: 'sso', label: 'SSO OIDC و AD/LDAP', detail: 'Entra ID و Keycloak و MFA' },
      { id: 'audit', label: 'صلاحيات RBAC وتدقيق', detail: 'سجل أحداث غير قابل للتعديل' },
      { id: 'encryption', label: 'تشفير الأسرار', detail: 'DataProtection وحماية SSRF' },
      { id: 'database', label: 'PostgreSQL و SQL Server', detail: 'دعم ثنائي دون احتكار' },
    ],
  },
  features: {
    eyebrow: 'منصة أعمال متكاملة',
    title: 'ابنِ وشغّل أنظمة أعمال كاملة — وليس مجرد مسارات موافقات',
    subtitle:
      'اجمع بين كائنات تمام (Tamam Objects) ونماذج تمام (Tamam Forms) ومحرك سير العمل لتشغيل تطبيقات متكاملة من البداية إلى النهاية دون الحاجة إلى نظام ERP منفصل أو خادم برمجي مخصص.',
    standaloneMessage:
      'أكثر من مجرد محرك موافقات: شغّل نظام عمل متكاملاً من البداية إلى النهاية بفضل نماذج تمام (Tamam Forms) وكائنات تمام (Tamam Objects).',
    items: [
      {
        id: 'objects',
        tag: 'طبقة بيانات قابلة لإعادة الاستخدام',
        title: 'كائنات تمام (Tamam Objects)',
        description:
          'نمذج كيانات العمل والعلاقات ونماذج البيانات بإصدارات داخل تمام مباشرة — لبناء طبقة بيانات قابلة لإعادة الاستخدام دون برمجة خلفية مخصصة.',
        bullets: [
          'كيانات عمل بإصدارات (SmartObject@Version) وعلاقات بينية',
          'تخزين داخلي JSON/JSONB أو ربط مباشر مع SQL وREST وSharePoint',
          'قوائم بحث مرقمة، استكشاف المخططات، والتحقق من العقود',
          'لا حاجة لنظام ERP منفصل أو خادم خلفي مخصص لحفظ البيانات',
        ],
      },
      {
        id: 'forms',
        tag: 'الواجهات والقواعد والعروض',
        title: 'نماذج تمام (Tamam Forms)',
        description:
          'صمّم نماذج ديناميكية، وعروض رئيسي-تفصيلي (Master-Detail)، وقواعد تحقق، وقوائم ولوحات متابعة مرتبطة مباشرة بكائنات تمام.',
        bullets: [
          'منشئ بالسحب والإفلات: منتقي المستخدمين، التوقيع، القوائم، الجداول المتكررة',
          'قواعد تحقق JSONLogic، إظهار شرطي، وحقول محسوبة تلقائياً',
          'عروض رئيسي-تفصيلي، قوائم بوابة الخدمات، مسودات ومرفقات آمنة',
          'إرسال ذري (Idempotency-Key) وانعكاس أصلي RTL/LTR',
        ],
      },
      {
        id: 'engine',
        tag: 'التنسيق الآلي',
        title: 'محرك سير عمل مرئي',
        description:
          'أتمت منطق الأعمال من البداية إلى النهاية وانتقالات الحالة والعمليات الفرعية على لوحة تفاعلية بإصدارات غير قابلة للتعديل.',
        bullets: [
          'مشغلات متعددة: يدوي، نموذج تمام، جدولة CRON، وWebhooks',
          'شروط منطقية (AND/OR) وتفرعات متوازية Fork/Join',
          'مؤقتات وتعبيرات SetVariable وعمليات فرعية هرمية Stage',
          'سجل إصدارات ثابت وتتبع حي للتنفيذ عبر ViewFlow',
        ],
      },
      {
        id: 'tasks',
        tag: 'المهام البشرية ومستويات SLA',
        title: 'مركز المهام، SLA والتصعيدات',
        description:
          'وجّه الفرق عبر مركز مهام موحد يدعم التفويض، النصاب التعددي، التذكيرات التلقائية، والتصعيدات متعددة المستويات.',
        bullets: [
          'تعيين المهام حسب المستخدم أو الدور أو القواعد الديناميكية',
          'التفويض، إعادة التوجيه، الاستلام، وقواعد الغياب OOO',
          'تذكيرات تلقائية وتصعيدات SLA متعددة المستويات',
          'سجل تدقيق شامل وحماية ضد تعديلات التزامن',
        ],
      },
    ],
  },
  howItWorks: {
    eyebrow: 'منهجية العمل',
    title: 'من اختناق العمليات إلى أتمتة كاملة في 4 خطوات',
    subtitle:
      'أطلق عملياتك التشغيلية بسرعة دون الاعتماد على فرق استشارية ضخمة.',
    steps: [
      {
        step: '01',
        title: 'التصميم',
        description:
          'أنشئ النموذج بالسحب والإفلات وارسم مراحل سير العمل والشروط ومسارات الموافقة.',
      },
      {
        step: '02',
        title: 'الربط',
        description:
          'اربط SmartObjects بقواعد بيانات SQL أو واجهات REST/SOAP أو Active Directory أو أنظمة ERP.',
      },
      {
        step: '03',
        title: 'الأتمتة',
        description:
          'انشر إصدارات ثابتة. تبدأ الطلبات تلقائياً من البوابة أو Webhooks أو جدولة CRON.',
      },
      {
        step: '04',
        title: 'المتابعة',
        description:
          'راقب الحالات النشطة عبر ViewFlow واضبط التزامات SLA وانقل الحزم بين البيئات.',
      },
    ],
  },
  integrations: {
    eyebrow: 'التكامل والربط',
    title: 'تواصل بسلاسة مع بنيتك التحتية الحالية',
    subtitle:
      'موصلات أصلية محكومة تحافظ على تشفير بيانات الاعتماد وأمان تدفق المعلومات.',
    sharepointSpotlight: {
      eyebrow: 'استمرارية SharePoint المحلي',
      title: 'البديل الحديث لمحركات سير عمل SharePoint المتوقفة',
      summary:
        'انتهى الدعم الرسمي لمحركات سير عمل SharePoint المحلية. يوفّر تمام البديل الجاهز مع موصلات أصلية متكاملة لـ SharePoint 2016 و2019 وSubscription Edition (SE).',
      legacyLabel: 'انتهاء الدعم الرسمي',
      legacyDetail:
        'تم إيقاف دعم محركات سير عمل SharePoint 2010 و2013 وSharePoint Designer رسمياً، مما يترك المزارع المحلية دون محرك سير عمل حديث مدمج.',
      versions: [
        'SharePoint Server 2016',
        'SharePoint Server 2019',
        'SharePoint Server Subscription Edition (SE)',
      ],
      capabilities: [
        'عمليات القراءة والكتابة والتعديل الكاملة على عناصر القوائم',
        'مكتبات المستندات وإدارة النسخ والسحب والإيداع',
        'إدارة الصلاحيات والمجموعات وتوريث الأدوار',
        'البيانات الوصفية وأنواع المحتوى (Content Types)',
        'مشغّلات الأحداث الفورية عند إنشاء أو تعديل العناصر',
      ],
      noCloudBridgeNote:
        'اتصال مباشر عبر الشبكة المحلية — دون الحاجة إلى جسور سحابية هجينة أو بوابات بيانات خارجية.',
    },
    items: [
      {
        id: 'rest',
        name: 'REST و OpenAPI',
        category: 'واجهات برمجية',
        description: 'استدعاء نقاط REST مع حماية SSRF وإعادة المحاولة واستخلاص JSONPath.',
      },
      {
        id: 'soap',
        name: 'خدمات SOAP / XML',
        category: 'الأنظمة التقليدية',
        description: 'ربط مباشر مع خدمات SOAP/XML في البنوك والاتصالات والقطاع العام.',
      },
      {
        id: 'webhooks',
        name: 'Webhooks HMAC',
        category: 'الربط بالحدث',
        description: 'تشغيل المسارات من تطبيقات خارجية بتحقق توقيع HMAC-SHA256.',
      },
      {
        id: 'sql',
        name: 'SQL Server و PostgreSQL',
        category: 'قواعد البيانات',
        description: 'وسائط أصلية لاكتشاف الجداول وحماية الكتابة والربط مع SmartObjects.',
      },
      {
        id: 'directory',
        name: 'AD / LDAP و SSO OIDC',
        category: 'الهوية والصلاحيات',
        description: 'تسجيل دخول موحد عبر Entra ID أو Keycloak أو AD/LDAP مع دعم OAuth2 OBO.',
      },
      {
        id: 'smtp',
        name: 'SMTP والإشعارات',
        category: 'المراسلة',
        description: 'إرسال إشعارات بريدية منسقة وتذكيرات المواعيد وتنبيهات التصعيد.',
      },
      {
        id: 'erp',
        name: 'ERP و CRM و SharePoint',
        category: 'تطبيقات الأعمال',
        description: 'مزامنة الموافقات مع SAP أو Odoo أو Dynamics أو SharePoint بشكل محكوم.',
      },
      {
        id: 'packages',
        name: 'حزم البيئات',
        category: 'DevOps',
        description: 'ترحيل العمليات والنماذج بين التطوير والاختبار والإنتاج بحزم موقعة SHA-256.',
      },
    ],
  },
  comparison: {
    eyebrow: 'التموضع التنافسي',
    title: 'Tamam Workflow Studio مقابل Microsoft Power Automate',
    subtitle:
      'مقارنة موضوعية تركز على الارتباط بالسحابة مقابل الاستضافة السيادية والمحلية في الجزائر.',
    disclaimer:
      'ملاحظة: تعتمد مزايا وشروط ترخيص Microsoft Power Automate على خطة Microsoft 365 / Power Platform الخاصة بكم. يرجى التحقق من الشروط الحالية لدى الموزع.',
    columns: {
      criterion: 'المعيار',
      tamam: 'Tamam Workflow Studio',
      competitor: 'Microsoft Power Automate',
    },
    rows: [
      {
        criterion: 'النشر ومقر استضافة البيانات',
        tamam: 'نشر محلي 100% On-Premise أو استضافة داخل الجزائر (بنية سيادية، قابلية العمل معزولاً Air-gapped، دون أي اعتماد سحابي خارجي)',
        competitor: 'سحابي فقط (Microsoft SaaS، بيانات خارج الجزائر، يعتمد على الاتصال بالإنترنت)',
      },
      {
        criterion: 'التراخيص والعملة',
        tamam: 'ترخيص محلي واضح بالدينار الجزائري (DZD) مع شمول جميع الموصلات',
        competitor: 'اشتراكات سحابية بالدولار لكل مستخدم أو مسار مع رسوم إضافية للموصلات المميزة',
      },
      {
        criterion: 'النماذج وطبقة البيانات',
        tamam: 'يتضمن Tamam Forms و Tamam Objects أصلاً ضمن منصة واحدة موحدة',
        competitor: 'تجزئة التراخيص بين Power Apps و Dataverse',
      },
      {
        criterion: 'التكامل مع الأنظمة المحلية',
        tamam: 'اتصال مباشر عبر الشبكة المحلية (REST و SQL Server و PostgreSQL و AD/LDAP و SMTP و SharePoint)',
        competitor: 'يتطلب بوابات On-Premises Data Gateways للوصول إلى SQL أو AD أو SharePoint المحلي',
      },
      {
        criterion: 'واجهة عربية (RTL) وفرنسية وإنجليزية',
        tamam: 'دعم ثلاثي اللغات أصلي مع انعكاس RTL كامل',
        competitor: 'واجهة متعددة اللغات؛ تتطلب النماذج المخصصة غالباً تعديلات RTL يدوية',
      },
      {
        criterion: 'النشر، الاستيراد/التصدير والتدقيق',
        tamam: 'نشر سهل عبر Docker، استيراد وتصدير حزم .tamam.json، تدقيق شامل غير قابل للتعديل وقاعدة بيانات بسيطة (PostgreSQL/SQL Server)',
        competitor: 'تهيئة بيئات سحابية، إدارة حلول Dataverse وخطط منفصلة لسجلات التدقيق',
      },
      {
        criterion: 'الدعم والتعاقد المحلي',
        tamam: 'تعاقد محلي في الجزائر بالدينار ودعم هندسي إقليمي مباشر',
        competitor: 'فوترة دولية بالدولار ومستويات دعم سحابية عالمية',
      },
    ],
  },
  pricing: {
    eyebrow: 'تسعير شفاف بالدينار الجزائري',
    title: 'تراخيص بسيطة تناسب الميزانيات المحلية',
    subtitle:
      'لا رسوم خفية لكل موصل. اختر المرونة الشهرية أو وفّر مع الفوترة السنوية.',
    monthly: 'شهري',
    annual: 'سنوي',
    saveLabel: 'وفّر',
    perMonth: '/ شهر',
    billedAnnually: 'فوترة سنوية',
    contactUs: 'اتصل بنا',
    freePlaceholderNote: 'يُحدد السعر النهائي عند دراسة المشروع',
    plans: [
      {
        id: 'starter',
        name: 'Starter',
        description: 'للإدارات والفرق التي تبدأ رقمنة أولى مسارات الموافقة الأساسية.',
        cta: 'ابدأ مع Starter',
        features: [
          'مصمم سير العمل المرئي والنماذج الذكية',
          'مركز مهام مع التفويض والتذكيرات',
          'موصلات REST API و Webhooks و SMTP',
          'نشر على PostgreSQL أو SQL Server',
          'واجهة أصلية عربية (RTL) وفرنسية وإنجليزية',
        ],
      },
      {
        id: 'pro',
        name: 'Professional',
        badge: 'الأكثر اختياراً',
        highlighted: true,
        description: 'للمؤسسات المتوسطة والكبيرة التي تؤتمت عمليات مشتركة بمؤشرات SLA.',
        cta: 'اختر Professional',
        features: [
          'كل مزايا Starter مع مسارات عمل غير محدودة',
          'SmartObjects ووسائط SQL و SharePoint و REST',
          'تصعيدات SLA والنصاب التعددي وقواعد الغياب',
          'حزم البيئات (Dev → Staging → Prod)',
          'تسجيل دخول موحد OIDC ومصادقة ثنائية MFA',
        ],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        description: 'للبنوك والاتصالات والهيئات العمومية التي تشترط السيادة واتفاقية SLA مخصصة.',
        cta: 'اطلب عرض سعر مخصص',
        features: [
          'كل مزايا Professional بسعة غير محدودة',
          'نشر محلي معزول بالكامل (Air-gapped)',
          'موصلات ERP/SOAP مخصصة وهوية بصرية خاصة',
          'دعم إقليمي مخصص ومرافقة تقنية',
          'اتفاقية SLA تعاقدية ووثائق التدقيق الأمني',
        ],
      },
    ],
    comparisonTitle: 'مقارنة ميزات الخطط',
    comparisonHeaders: {
      feature: 'الميزة',
      starter: 'Starter',
      pro: 'Professional',
      enterprise: 'Enterprise',
    },
    comparisonRows: [
      { feature: 'مصمم سير العمل والنماذج المرئي', starter: 'مشمول', pro: 'مشمول', enterprise: 'مشمول' },
      { feature: 'ثلاثية اللغات AR (RTL) / FR / EN', starter: 'مشمول', pro: 'مشمول', enterprise: 'مشمول' },
      { feature: 'دعم PostgreSQL و SQL Server', starter: 'قاعدة واحدة', pro: 'كامل', enterprise: 'كامل + HA' },
      { feature: 'تصعيدات SLA وقواعد التفويض', starter: 'أساسي', pro: 'كامل', enterprise: 'كامل' },
      { feature: 'SSO OIDC و OAuth2 OBO', starter: '—', pro: 'مشمول', enterprise: 'مشمول' },
      { feature: 'النشر المعزول ومستوى الدعم', starter: 'قياسي', pro: 'أولوية', enterprise: 'مخصص' },
    ],
    pricingFaqTitle: 'أسئلة حول الأسعار',
    pricingFaqItems: [
      {
        question: 'هل يمكننا استضافة المنصة في مركز بياناتنا داخل الجزائر؟',
        answer:
          'نعم. تعمل المنصة على Docker أو Linux أو Windows Server مع PostgreSQL أو SQL Server، مما يبقي 100% من بياناتك داخل بنيتك التحتية.',
      },
      {
        question: 'هل تُحتسب رسوم إضافية على الموصلات؟',
        answer:
          'لا. الموصلات المدمجة (REST و SOAP و Webhook و SMTP وقواعد البيانات) مشمولة دون رسوم لكل عملية تنفيذ.',
      },
    ],
  },
  useCases: {
    eyebrow: 'تطبيقات أعمال مستقلة',
    title: 'شغّل أنظمة عمل كاملة من البداية إلى النهاية على تمام',
    subtitle:
      'تجاوز مجرد توجيه الموافقات: نمذج الكيانات في Tamam Objects، وابنِ شاشات رئيسي-تفصيلي وقوائم في Tamam Forms، وأدر المهام ومستويات SLA في منصة واحدة مستقلة.',
    items: [
      {
        id: 'leave',
        sector: 'الموارد البشرية والعمليات',
        title: 'بوابة متكاملة للإجازات والمصاريف والموظفين',
        description:
          'كيانات الموظفين والأرصدة في Tamam Objects، ولوحات الخدمة الذاتية وطلبات رئيسي-تفصيلي في Tamam Forms مع موافقات SLA متعددة المستويات.',
      },
      {
        id: 'purchase',
        sector: 'المشتريات والمالية',
        title: 'نظام مشتريات وموردين من البداية إلى النهاية',
        description:
          'سجل الموردين وطلبات الشراء (CAPEX/OPEX) وجداول البنود المتكررة تُدار بشكل مستقل في Tamam Objects وForms مع توجيه الميزانية.',
      },
      {
        id: 'onboarding',
        sector: 'الموارد البشرية وتقنية المعلومات',
        title: 'دورة حياة الموظف وتتبع العُهد والأصول',
        description:
          'متابعة ملفات الموظفين، جرد المعدات، طلبات الصلاحيات، وقوائم المهام المتوازية في تطبيق واحد متكامل.',
      },
      {
        id: 'incident',
        sector: 'إدارة خدمات تقنية المعلومات والجودة',
        title: 'نظام الحوادث والتغييرات وعدم المطابقة',
        description:
          'كيانات بلاغات مهيكلة، قوائم بحث سريعة، عروض رئيسي-تفصيلي لتحليل الأسباب، مؤقتات SLA، وتصعيدات آلية.',
      },
      {
        id: 'documents',
        sector: 'القطاع العام والشؤون القانونية',
        title: 'إدارة الملفات والعقود والمصادقة الرقمية',
        description:
          'ملفات قضايا كاملة بمرفقات ذات إصدارات، توقيع إلكتروني، بيانات وصفية علائقية في Tamam Objects، وسجل تدقيق موثق.',
      },
      {
        id: 'operations',
        sector: 'تطبيقات الأقسام المتخصصة',
        title: 'أنظمة ERP مصغرة حسب الطلب للأقسام',
        description:
          'استبدل ملفات Excel الهشة وتطبيقات Access وSharePoint القديمة بتطبيق أعمال مستقل مستضاف ذاتياً دون كتابة كود خلفي.',
      },
    ],
    testimonialsTitle: 'آراء المشاريع التجريبية',
    testimonialsBadge: 'نصوص توضيحية — بانتظار التحقق الميداني',
    testimonials: [
      {
        quote:
          'امتلاك منصة تدعم العربية RTL والفرنسية بشكل أصلي في نفس الواجهة يزيل عائقاً كبيراً أمام تبني الفرق للتحول الرقمي.',
        author: 'مسؤول التحول الرقمي',
        role: 'ملف توضيحي',
        organization: 'القطاع العام (الجزائر)',
      },
      {
        quote:
          'النشر على PostgreSQL داخل مركز بياناتنا مع بساطة تكامل REST أتاح لنا تحديث الموافقات دون ارتهان سحابي.',
        author: 'مهندس معماري للأنظمة',
        role: 'ملف توضيحي',
        organization: 'الخدمات المالية (MENA)',
      },
      {
        quote:
          'المصمم المرئي والنماذج القابلة لإعادة الاستخدام قلصا مدة إطلاق العمليات من أسابيع إلى أيام معدودة.',
        author: 'مدير العمليات',
        role: 'ملف توضيحي',
        organization: 'الاتصالات والصناعة',
      },
    ],
  },
  faq: {
    eyebrow: 'الأسئلة الشائعة',
    title: 'أسئلة يتكرر طرحها',
    subtitle: 'إجابات واضحة لفرق تقنية المعلومات والعمليات قبل إطلاق المشروع التجريبي.',
    items: [
      {
        question: 'كيف تقارن Tamam بمنصة Microsoft Power Platform؟',
        answer:
          'تجمع Tamam مسارات العمل المرئية، النماذج الذكية، Tamam Objects ومركز مهام سهل الاستخدام في منصة واحدة مستضافة ذاتياً (.NET 10 و React) — مع نشر سهل، استيراد وتصدير الحزم، تدقيق شامل، قاعدة بيانات PostgreSQL أو SQL Server بسيطة ودعم عربي RTL أصلي دون ارتهان سحابي.',
      },
      {
        question: 'كيف يعوّض تمام محركات سير عمل SharePoint 2010/2013 وSharePoint Designer المتوقفة؟',
        answer:
          'انتهى الدعم الرسمي لمحركات سير عمل SharePoint المحلية. يوفّر تمام البديل الجاهز مع موصلات أصلية متكاملة لـ SharePoint 2016 و2019 وSubscription Edition (SE) تشمل إدارة عناصر القوائم ومكتبات المستندات والصلاحيات والبيانات الوصفية وأنواع المحتوى ومشغّلات الأحداث مباشرةً داخل شبكتك المحلية دون جسور سحابية.',
      },
      {
        question: 'هل يمكن تجربة المنصة دون تثبيت؟',
        answer:
          'نعم. اضغط على «تجربة العرض التفاعلي» لفتح مصمم سير العمل والنماذج مباشرة في المتصفح عبر الوضع التجريبي.',
      },
      {
        question: 'ما قواعد البيانات ومزودو الهوية المدعومون؟',
        answer:
          'تدعم المنصة PostgreSQL و Microsoft SQL Server أصلاً، مع مصادقة محلية MFA TOTP أو عبر OIDC (Entra ID و Keycloak و ADFS).',
      },
      {
        question: 'كيف يعمل دعم اللغة العربية RTL؟',
        answer:
          'عند اختيار العربية يتحول اتجاه الصفحة تلقائياً إلى RTL، وتنعكس المحاذاة والأيقونات الاتجاهية وتُحمّل خطوط عربية مخصصة (Cairo و Tajawal).',
      },
      {
        question: 'كيف يتم ترحيل العمليات من التطوير إلى الإنتاج؟',
        answer:
          'عبر تصدير حزم .tamam.json محمولة وموقعة بـ SHA-256 (دون أسرار) مع إمكانية اختبار الاستيراد المسبق (Dry-Run) قبل التفعيل.',
      },
      {
        question: 'هل توفرون مرافقة للانتقال من أنظمة BPM قديمة؟',
        answer:
          'نعم. نوفر برنامجاً منظماً لدراسة العمليات الحالية وتنفيذ مشروع تجريبي سريع للعمليات ذات الأولوية.',
      },
    ],
  },
  footer: {
    ctaTitle: 'هل أنت مستعد لتحديث مسارات العمل في مؤسستك؟',
    ctaSubtitle:
      'استكشف الاستوديو التفاعلي خلال ثوانٍ أو ادخل مباشرة إلى مساحة العمل.',
    ctaDemo: 'تجربة العرض التفاعلي',
    ctaStart: 'الدخول إلى المنصة',
    brandDesc:
      'منصة أتمتة العمليات والنماذج الذكية للمؤسسات — سيادية، ثلاثية اللغات، ومصممة لمتطلبات العصر.',
    brandSignature:
      'تمام — من تمام الأمر وإحكامه: اليقين الهادئ بأنّ كل مسارٍ يبلغ غايته دون نقصان أو تعليق.',
    columns: {
      product: {
        title: 'المنصة',
        links: [
          { label: 'محرك سير العمل', href: '#features' },
          { label: 'منشئ النماذج', href: '#features' },
          { label: 'التكاملات', href: '#integrations' },
          { label: 'الأسعار (د.ج)', href: '#pricing' },
        ],
      },
      resources: {
        title: 'الموارد',
        links: [
          { label: 'العرض التفاعلي', href: '__DEMO_URL__' },
          { label: 'التوثيق (قريباً)', href: '__DOCS_URL__' },
          { label: 'الأسئلة الشائعة', href: '#faq' },
          { label: 'تواصل مع المبيعات', href: '__CONTACT_URL__' },
        ],
      },
      legal: {
        title: 'الجوانب القانونية',
        links: [
          { label: 'شروط الاستخدام (قيد الاستكمال)', href: '__TERMS_URL__' },
          { label: 'سياسة الخصوصية (قيد الاستكمال)', href: '__PRIVACY_URL__' },
        ],
      },
    },
    copyright: '© 2026 Tamam Workflow Studio. جميع الحقوق محفوظة.',
  },
};
