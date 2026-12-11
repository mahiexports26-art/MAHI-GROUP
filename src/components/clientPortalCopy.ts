import type { Language } from '../i18n/LanguageContext';

export interface ClientPortalCopy {
  triggerLabel: string;
  triggerShort: string;
  signedInHint: string;
  modalTitle: string;
  brandSubtitle: string;
  closeLabel: string;
  editorialHeadline: string;
  editorialLead: string;
  pillars: {
    index: string;
    title: string;
    detail: string;
  }[];
  complianceLine: string;
  setupKicker: string;
  setupTitle: string;
  setupSubtitle: string;
  setupButton: string;
  setupWorking: string;
  setupNotice: string;
  tabSignIn: string;
  tabRequestAccess: string;
  signInTitle: string;
  signInSubtitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  fullNameLabel: string;
  orgLabel: string;
  passcodeLabel: string;
  passcodePlaceholder: string;
  confirmPasscodeLabel: string;
  showPasscode: string;
  hidePasscode: string;
  signInButton: string;
  signingIn: string;
  supportNote: string;
  requestTitle: string;
  requestSubtitle: string;
  companyLabel: string;
  contactNameLabel: string;
  phoneLabel: string;
  contractRefLabel: string;
  contractRefOptional: string;
  modulesLabel: string;
  submitRequest: string;
  submittingRequest: string;
  requestSuccessTitle: string;
  requestSuccessBody: string;
  requestRefLabel: string;
  backToSignIn: string;
  navOverview: string;
  navManpower: string;
  navShipping: string;
  navEscrow: string;
  navPartners: string;
  syncNow: string;
  syncing: string;
  autoSyncOn: string;
  autoSyncOff: string;
  signOut: string;
  lastSynced: string;
  sessionMemoryNote: string;
  kpiDeployed: string;
  kpiTransit: string;
  kpiEscrow: string;
  kpiActions: string;
  searchPlaceholder: string;
  filterAll: string;
  resetFilters: string;
  emptyResults: string;
  retry: string;
  stageTrade: string;
  stageMedical: string;
  stageVisa: string;
  stageFlight: string;
  stageDeployed: string;
  shipInspection: string;
  shipGateIn: string;
  shipAtSea: string;
  shipCustoms: string;
  shipDelivered: string;
  escrowVerified: string;
  escrowPending: string;
  escrowReleased: string;
  addDispatchNote: string;
  notePlaceholder: string;
  sendNote: string;
  acknowledgeUpdate: string;
  acknowledged: string;
  ackPlaceholder: string;
  downloadVerifiedPdf: string;
  generatingPdf: string;
  approveCountersign: string;
  auditTrailHeading: string;
  tranchesHeading: string;
  signatoriesHeading: string;
  partnerHeading: string;
  partnerSubtitle: string;
  createPartnerTitle: string;
  createPartnerButton: string;
  roleClient: string;
  rolePartner: string;
  roleAdmin: string;
  scopeManpower: string;
  scopeShipping: string;
  scopeEscrow: string;
  dossierOrgLabel: string;
  noScopeTitle: string;
  noScopeBody: string;
  envManagedTag: string;
}

const EN_COPY: ClientPortalCopy = {
  triggerLabel: 'Client Portal',
  triggerShort: 'Portal',
  signedInHint: 'Session active',
  modalTitle: 'Mahi Group Client & Partner Portal',
  brandSubtitle: 'Verified Executive Workspace · India & UAE',
  closeLabel: 'Close client portal',
  editorialHeadline: 'Real-time operational visibility across your engagements.',
  editorialLead:
    'Access live manpower mobilization pipelines, ocean and air vehicle consignments, and audited real estate escrow vaults through a server-verified session.',
  pillars: [
    {
      index: '01.',
      title: 'Manpower Mobilization Pipeline',
      detail: 'Live headcount tracking from trade testing and GAMCA medicals through E-Visa stamping and site arrival.',
    },
    {
      index: '02.',
      title: 'Vehicle Shipping & Customs Tracking',
      detail: 'Container, RoRo, and air-cargo milestones across Jebel Ali, Nhava Sheva, Southampton, and Nagoya.',
    },
    {
      index: '03.',
      title: 'Real Estate Escrow Document Vault',
      detail: 'DLD and TS-RERA tranche schedules, SPAs, title audits, and watermarked PDF verification receipts.',
    },
  ],
  complianceLine: 'ISO 9001:2015 Certified · Server-verified credentials · In-memory session token',
  setupKicker: 'First-Run Security Setup',
  setupTitle: 'Initialize Portal Administrator Passcode',
  setupSubtitle:
    'No environment passcode is currently configured on this server. Claim the primary administrator account once to secure the portal.',
  setupButton: 'Claim Admin Access & Enter Portal',
  setupWorking: 'Securing account…',
  setupNotice:
    'Your passcode is hashed on the server with scrypt and never stored in browser storage. Configuring PORTAL_ADMIN_PASSCODE in server secrets overrides this claim.',
  tabSignIn: 'Partner Sign In',
  tabRequestAccess: 'Request Access',
  signInTitle: 'Sign in to your account',
  signInSubtitle: 'Use your verified corporate email and issued portal passcode.',
  emailLabel: 'Work Email',
  emailPlaceholder: 'name@company.com',
  fullNameLabel: 'Administrator Full Name',
  orgLabel: 'Organization',
  passcodeLabel: 'Portal Passcode',
  passcodePlaceholder: 'Enter passcode',
  confirmPasscodeLabel: 'Confirm Passcode',
  showPasscode: 'Show passcode',
  hidePasscode: 'Hide passcode',
  signInButton: 'Verify & Enter Portal',
  signingIn: 'Verifying credentials…',
  supportNote: 'Need credential reset or onboarding assistance? Contact our executive desk at',
  requestTitle: 'Request verified partner access',
  requestSubtitle:
    'Active Mahi Group and Najmat Group LLC clients can request scoped portal credentials for their contracts.',
  companyLabel: 'Company / Organization',
  contactNameLabel: 'Authorized Contact Name',
  phoneLabel: 'Direct Phone / WhatsApp',
  contractRefLabel: 'Contract / Invoice Ref',
  contractRefOptional: 'Optional',
  modulesLabel: 'Requested Portal Modules',
  submitRequest: 'Submit Verification Request',
  submittingRequest: 'Submitting request…',
  requestSuccessTitle: 'Verification request received',
  requestSuccessBody:
    'Our compliance desk will confirm your contract details and issue scoped portal credentials by email within one business day.',
  requestRefLabel: 'Tracking Reference',
  backToSignIn: 'Return to Sign In',
  navOverview: 'Overview',
  navManpower: 'Manpower Mobilization',
  navShipping: 'Vehicle Shipping',
  navEscrow: 'Escrow Documents',
  navPartners: 'Partner Access',
  syncNow: 'Sync Now',
  syncing: 'Syncing…',
  autoSyncOn: 'Live sync: 15s',
  autoSyncOff: 'Live sync: Paused',
  signOut: 'Sign Out',
  lastSynced: 'Synced',
  sessionMemoryNote: 'Session held in memory only',
  kpiDeployed: 'Personnel Deployed',
  kpiTransit: 'Vehicles in Transit',
  kpiEscrow: 'Verified Escrow Files',
  kpiActions: 'Pending Confirmations',
  searchPlaceholder: 'Search by reference, project, vessel, or property…',
  filterAll: 'All',
  resetFilters: 'Reset filters',
  emptyResults: 'No records match the current search or status filter.',
  retry: 'Retry',
  stageTrade: 'Trade Testing',
  stageMedical: 'GAMCA Medical',
  stageVisa: 'Visa Processing',
  stageFlight: 'Flight Issued',
  stageDeployed: 'Deployed',
  shipInspection: 'Inspection',
  shipGateIn: 'Port Gate-In',
  shipAtSea: 'At Sea',
  shipCustoms: 'Customs Clearance',
  shipDelivered: 'Delivered',
  escrowVerified: 'Verified',
  escrowPending: 'Pending Counter-Sign',
  escrowReleased: 'Released',
  addDispatchNote: 'Post Dispatch Instruction',
  notePlaceholder: 'Add arrival transport detail, camp note, or gate clearance remark…',
  sendNote: 'Post Note',
  acknowledgeUpdate: 'Confirm ETA & Customs Notice',
  acknowledged: 'Confirmed by Client',
  ackPlaceholder: 'Optional receiver remark or port broker instruction…',
  downloadVerifiedPdf: 'Download Verified PDF',
  generatingPdf: 'Stamping PDF…',
  approveCountersign: 'Record Partner Verification',
  auditTrailHeading: 'Access Audit Trail',
  tranchesHeading: 'Milestone Tranche Breakdown',
  signatoriesHeading: 'Authorized Signatories',
  partnerHeading: 'Verified Partner Accounts',
  partnerSubtitle: 'Provision scoped credentials for client directors, brokers, or site leads.',
  createPartnerTitle: 'Provision New Partner Account',
  createPartnerButton: 'Create Verified Account',
  roleClient: 'Client',
  rolePartner: 'Partner',
  roleAdmin: 'Admin',
  scopeManpower: 'Manpower',
  scopeShipping: 'Vehicle Shipping',
  scopeEscrow: 'Escrow Vault',
  dossierOrgLabel: 'Assigned Client Dossier',
  noScopeTitle: 'Module access not assigned',
  noScopeBody: 'Contact your Mahi Group account director to enable this division for your profile.',
  envManagedTag: 'Env secret managed',
};

const HI_COPY: ClientPortalCopy = {
  ...EN_COPY,
  triggerLabel: 'क्लाइंट पोर्टल',
  triggerShort: 'पोर्टल',
  signedInHint: 'सत्र सक्रिय',
  modalTitle: 'माही ग्रुप क्लाइंट और पार्टनर पोर्टल',
  brandSubtitle: 'सत्यापित कार्यकारी कार्यक्षेत्र · भारत और UAE',
  closeLabel: 'क्लाइंट पोर्टल बंद करें',
  editorialHeadline: 'आपकी सभी परियोजनाओं की रियल-टाइम पारदर्शी निगरानी।',
  editorialLead:
    'सर्वर-सत्यापित सत्र के माध्यम से मैनपावर मोबिलाइज़ेशन, वाहन शिपिंग ट्रैकिंग और रियल एस्टेट एस्क्रो दस्तावेज़ देखें।',
  setupKicker: 'प्रथम-बार सुरक्षा सेटअप',
  setupTitle: 'पोर्टल एडमिनिस्ट्रेटर पासकोड सेट करें',
  setupSubtitle:
    'इस सर्वर पर अभी कोई पर्यावरण पासकोड कॉन्फ़िगर नहीं है। पोर्टल सुरक्षित करने के लिए प्राथमिक एडमिन खाता सेट करें।',
  setupButton: 'एडमिन एक्सेस सेट करें और प्रवेश करें',
  setupWorking: 'खाता सुरक्षित हो रहा है…',
  tabSignIn: 'पार्टनर साइन इन',
  tabRequestAccess: 'एक्सेस अनुरोध',
  signInTitle: 'अपने खाते में साइन इन करें',
  signInSubtitle: 'अपना सत्यापित कॉर्पोरेट ईमेल और पोर्टल पासकोड दर्ज करें।',
  emailLabel: 'कार्य ईमेल',
  fullNameLabel: 'पूरा नाम',
  orgLabel: 'संगठन / कंपनी',
  passcodeLabel: 'पोर्टल पासकोड',
  confirmPasscodeLabel: 'पासकोड की पुष्टि करें',
  signInButton: 'सत्यापित करें और प्रवेश करें',
  signingIn: 'सत्यापन हो रहा है…',
  requestTitle: 'सत्यापित पार्टनर एक्सेस का अनुरोध करें',
  submitRequest: 'अनुरोध सबमिट करें',
  backToSignIn: 'साइन इन पर लौटें',
  navOverview: 'अवलोकन',
  navManpower: 'मैनपावर मोबिलाइज़ेशन',
  navShipping: 'वाहन शिपिंग',
  navEscrow: 'एस्क्रो दस्तावेज़',
  navPartners: 'पार्टनर एक्सेस',
  syncNow: 'अभी सिंक करें',
  syncing: 'सिंक हो रहा है…',
  autoSyncOn: 'लाइव सिंक: 15s',
  autoSyncOff: 'लाइव सिंक: रुका',
  signOut: 'साइन आउट',
  kpiDeployed: 'तैनात कार्मिक',
  kpiTransit: 'पारगमन में वाहन',
  kpiEscrow: 'सत्यापित एस्क्रो फ़ाइलें',
  kpiActions: 'लंबित पुष्टि',
  searchPlaceholder: 'संदर्भ, प्रोजेक्ट, जहाज़ या संपत्ति खोजें…',
  filterAll: 'सभी',
  resetFilters: 'फ़िल्टर रीसेट करें',
  downloadVerifiedPdf: 'सत्यापित PDF डाउनलोड करें',
  generatingPdf: 'PDF तैयार हो रहा है…',
  approveCountersign: 'पार्टनर सत्यापन दर्ज करें',
};

const AR_COPY: ClientPortalCopy = {
  ...EN_COPY,
  triggerLabel: 'بوابة العملاء',
  triggerShort: 'البوابة',
  signedInHint: 'الجلسة نشطة',
  modalTitle: 'بوابة عملاء وشركاء مجموعة ماهي',
  brandSubtitle: 'مساحة عمل تنفيذية موثّقة · الهند والإمارات',
  closeLabel: 'إغلاق بوابة العملاء',
  editorialHeadline: 'متابعة فورية وشفافة لجميع عملياتك ومشاريعك.',
  editorialLead:
    'اطّلع على حالة استقدام القوى العاملة، وتتبع شحن السيارات البحري والجوي، ومستندات الضمان العقاري عبر جلسة موثّقة من الخادم.',
  setupKicker: 'إعداد الأمان لأول مرة',
  setupTitle: 'إنشاء رمز مرور مسؤول البوابة',
  setupSubtitle:
    'لم يتم تكوين رمز مرور بيئي على هذا الخادم بعد. قم بتأمين حساب المسؤول الرئيسي مرة واحدة للدخول.',
  setupButton: 'تفعيل حساب المسؤول والدخول',
  setupWorking: 'جارٍ تأمين الحساب…',
  tabSignIn: 'تسجيل الدخول',
  tabRequestAccess: 'طلب صلاحية',
  signInTitle: 'تسجيل الدخول إلى حسابك',
  signInSubtitle: 'استخدم بريدك المؤسسي الموثّق ورمز المرور المخصص.',
  emailLabel: 'البريد الإلكتروني للعمل',
  fullNameLabel: 'الاسم الكامل',
  orgLabel: 'الشركة / المؤسسة',
  passcodeLabel: 'رمز مرور البوابة',
  confirmPasscodeLabel: 'تأكيد رمز المرور',
  signInButton: 'تحقق وادخل إلى البوابة',
  signingIn: 'جارٍ التحقق…',
  requestTitle: 'طلب وصول شريك موثّق',
  submitRequest: 'إرسال طلب التحقق',
  backToSignIn: 'العودة لتسجيل الدخول',
  navOverview: 'نظرة عامة',
  navManpower: 'تعبئة القوى العاملة',
  navShipping: 'شحن المركبات',
  navEscrow: 'مستندات الضمان العقاري',
  navPartners: 'إدارة الشركاء',
  syncNow: 'تحديث الآن',
  syncing: 'جارٍ التحديث…',
  autoSyncOn: 'تزامن مباشر: 15ث',
  autoSyncOff: 'التزامن متوقف',
  signOut: 'تسجيل الخروج',
  kpiDeployed: 'الكوادر المنتشرة',
  kpiTransit: 'المركبات قيد الشحن',
  kpiEscrow: 'ملفات الضمان الموثّقة',
  kpiActions: 'تأكيدات معلّقة',
  searchPlaceholder: 'ابحث بالمرجع أو المشروع أو السفينة أو العقار…',
  filterAll: 'الكل',
  resetFilters: 'إعادة ضبط الفلاتر',
  downloadVerifiedPdf: 'تنزيل PDF موثّق',
  generatingPdf: 'جارٍ ختم الملف…',
  approveCountersign: 'تسجيل موافقة الشريك',
};

export function getClientPortalCopy(language: Language): ClientPortalCopy {
  if (language === 'hi') return HI_COPY;
  if (language === 'ar') return AR_COPY;
  return EN_COPY;
}
