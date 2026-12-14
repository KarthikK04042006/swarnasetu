import type { LanguageCode } from '../types/contract';

export interface KarigarTranslations {
  appName: string;
  simBanner: string;
  switchToJeweller: string;
  karigarSelectorLabel: string;
  navOrders: string;
  navVoice: string;
  navPending: string;
  navAccount: string;
  openOrdersTitle: string;
  openOrdersEmpty: string;
  dueLabel: string;
  dueToday: string;
  dueInDays: string;
  overdueDays: string;
  issuedGold: string;
  statusOpen: string;
  statusDelivered: string;
  statusLate: string;
  voiceTitle: string;
  voiceSubtitle: string;
  tapToSpeak: string;
  listeningNow: string;
  stopListening: string;
  speechUnsupported: string;
  demoPhrasesLabel: string;
  typeInsteadLabel: string;
  typePlaceholder: string;
  parseButton: string;
  parsingText: string;
  readbackTitle: string;
  readAloudBtn: string;
  draftTypeLabel: string;
  draftWeightLabel: string;
  draftOrderLabel: string;
  draftNoteLabel: string;
  confirmEntryBtn: string;
  sayAgainBtn: string;
  entrySavedTitle: string;
  entrySavedNote: string;
  confidenceLabel: string;
  pendingTitle: string;
  pendingSubtitle: string;
  pendingEmpty: string;
  confirmBtn: string;
  disputeBtn: string;
  disputePromptTitle: string;
  claimedWeightLabel: string;
  disputeReasonLabel: string;
  submitDisputeBtn: string;
  cancelBtn: string;
  accountTitle: string;
  trustCardTitle: string;
  ordersDelivered: string;
  onTimeRate: string;
  disputeRate: string;
  avgWastage: string;
  consentTitle: string;
  consentDescription: string;
  consentShared: string;
  consentPrivate: string;
  testSharedAccessBtn: string;
  sharedAccessAllowed: string;
  sharedAccessBlocked: string;
  myLedgerTitle: string;
  myLedgerEmpty: string;
  loading: string;
  errorTitle: string;
  retryBtn: string;
  entryTypeIssue: string;
  entryTypeReturn: string;
  entryTypeScrap: string;
  entryTypePayment: string;
  statusConfirmed: string;
  statusPending: string;
  statusDisputed: string;
  demoPhrases: Array<{ label: string; text: string }>;
}

export const TRANSLATIONS: Record<LanguageCode, KarigarTranslations> = {
  en: {
    appName: 'SwarnaSetu',
    simBanner: 'Simulated demo data • Prototype only',
    switchToJeweller: 'Jeweller Desk',
    karigarSelectorLabel: 'Karigar',
    navOrders: 'Orders',
    navVoice: 'Speak',
    navPending: 'Approve',
    navAccount: 'My Account',
    openOrdersTitle: 'My Open Orders',
    openOrdersEmpty: 'No open orders assigned right now.',
    dueLabel: 'Due',
    dueToday: 'Due today',
    dueInDays: 'days left',
    overdueDays: 'days overdue',
    issuedGold: 'Gold issued',
    statusOpen: 'Open',
    statusDelivered: 'Delivered',
    statusLate: 'Late',
    voiceTitle: 'Voice Entry',
    voiceSubtitle: 'Speak naturally — we read it back before saving.',
    tapToSpeak: 'Tap to Speak',
    listeningNow: 'Listening… Speak now',
    stopListening: 'Stop',
    speechUnsupported:
      'Browser voice mic unavailable here. Use Demo Phrases or type below.',
    demoPhrasesLabel: 'Demo phrases (tap to fill)',
    typeInsteadLabel: 'Or type / edit what you said',
    typePlaceholder: 'e.g. Received 25 grams for Sharma wedding necklace',
    parseButton: 'Check Entry',
    parsingText: 'Understanding…',
    readbackTitle: 'Please check & confirm',
    readAloudBtn: 'Audio',
    draftTypeLabel: 'Type',
    draftWeightLabel: 'Weight',
    draftOrderLabel: 'Order',
    draftNoteLabel: 'Note',
    confirmEntryBtn: 'Confirm',
    sayAgainBtn: 'Say again',
    entrySavedTitle: 'Entry logged as Pending',
    entrySavedNote: 'Sent to the jeweller for dual confirmation.',
    confidenceLabel: 'Match confidence',
    pendingTitle: 'Needs Your Approval',
    pendingSubtitle: 'Entries added by the jeweller wait for your sign-off.',
    pendingEmpty: 'All jeweller entries are confirmed. Nothing waiting.',
    confirmBtn: 'Confirm',
    disputeBtn: 'Dispute',
    disputePromptTitle: 'Report Weight Difference',
    claimedWeightLabel: 'Your weighed gold (grams)',
    disputeReasonLabel: 'Short reason',
    submitDisputeBtn: 'Send Dispute',
    cancelBtn: 'Cancel',
    accountTitle: 'My Account & Trust Record',
    trustCardTitle: 'Verified Portable Trust Record',
    ordersDelivered: 'Orders Delivered',
    onTimeRate: 'On-Time Rate',
    disputeRate: 'Dispute Rate',
    avgWastage: 'Avg Wastage',
    consentTitle: 'Share trust record with lenders or new jewellers',
    consentDescription: 'Only shared when you switch this ON. You stay in control.',
    consentShared: 'Sharing ON (with consent)',
    consentPrivate: 'Private (only you see)',
    testSharedAccessBtn: 'Test Lender Shared Link (?shared=true)',
    sharedAccessAllowed: 'HTTP 200 OK — Shared record is visible to lenders.',
    sharedAccessBlocked: 'HTTP 403 Blocked — Consent is OFF; sharing denied.',
    myLedgerTitle: 'My Full Ledger',
    myLedgerEmpty: 'No ledger entries recorded yet.',
    loading: 'Loading…',
    errorTitle: 'Could not load data',
    retryBtn: 'Try again',
    entryTypeIssue: 'Gold Issued',
    entryTypeReturn: 'Piece Returned',
    entryTypeScrap: 'Scrap / Dust',
    entryTypePayment: 'Payment',
    statusConfirmed: 'Confirmed by Both',
    statusPending: 'Waiting Confirmation',
    statusDisputed: 'Disputed',
    demoPhrases: [
      {
        label: 'Received 25g (ord-030)',
        text: 'Received 25 grams 22K gold for ord-030 Pendant',
      },
      {
        label: 'Returned 28.4g (ord-030)',
        text: 'Returned 28.4 grams 22K finished Pendant for ord-030',
      },
      {
        label: 'Scrap 0.35g (ord-030)',
        text: 'Returned 0.35 grams scrap dust for ord-030',
      },
    ],
  },
  hi: {
    appName: 'स्वर्णसेतु',
    simBanner: 'सिम्युलेटेड डेमो डेटा • केवल प्रोटोटाइप',
    switchToJeweller: 'जौहरी डेस्क',
    karigarSelectorLabel: 'कारीगर',
    navOrders: 'ऑर्डर',
    navVoice: 'बोलें',
    navPending: 'मंजूरी',
    navAccount: 'मेरा खाता',
    openOrdersTitle: 'मेरे खुले ऑर्डर',
    openOrdersEmpty: 'अभी कोई खुला ऑर्डर नहीं है।',
    dueLabel: 'तारीख',
    dueToday: 'आज देना है',
    dueInDays: 'दिन बाकी',
    overdueDays: 'दिन देरी',
    issuedGold: 'मिला सोना',
    statusOpen: 'चालू',
    statusDelivered: 'पूरा हुआ',
    statusLate: 'देरी',
    voiceTitle: 'आवाज़ से एंट्री',
    voiceSubtitle: 'आराम से बोलें — सेव करने से पहले हम पढ़कर सुनाएंगे।',
    tapToSpeak: 'बोलने के लिए दबाएं',
    listeningNow: 'सुन रहे हैं… अभी बोलें',
    stopListening: 'रोकें',
    speechUnsupported:
      'इस ब्राउज़र में माइक उपलब्ध नहीं है। नीचे डेमो वाक्य चुनें या लिखें।',
    demoPhrasesLabel: 'डेमो वाक्य (भरने के लिए दबाएं)',
    typeInsteadLabel: 'या यहाँ लिखें / बदलें',
    typePlaceholder: 'उदा: शर्मा शादी के हार के लिए 25 ग्राम सोना मिला',
    parseButton: 'एंट्री जांचें',
    parsingText: 'समझ रहे हैं…',
    readbackTitle: 'जांचें और पक्का करें',
    readAloudBtn: 'सुनें',
    draftTypeLabel: 'प्रकार',
    draftWeightLabel: 'वजन',
    draftOrderLabel: 'ऑर्डर',
    draftNoteLabel: 'नोट',
    confirmEntryBtn: 'पक्का करें',
    sayAgainBtn: 'फिर से बोलें',
    entrySavedTitle: 'एंट्री पेंडिंग में दर्ज हुई',
    entrySavedNote: 'जौहरी की मंजूरी के लिए भेज दिया गया है।',
    confidenceLabel: 'समझने का भरोसा',
    pendingTitle: 'आपकी मंजूरी बाकी है',
    pendingSubtitle: 'जौहरी द्वारा लिखी गई एंट्री आपकी पुष्टि का इंतजार कर रही है।',
    pendingEmpty: 'सभी एंट्री पक्की हो चुकी हैं। कोई बाकी नहीं।',
    confirmBtn: 'सही है',
    disputeBtn: 'फर्क है',
    disputePromptTitle: 'वजन में फर्क लिखें',
    claimedWeightLabel: 'आपके कांटे का वजन (ग्राम)',
    disputeReasonLabel: 'छोटा कारण',
    submitDisputeBtn: 'विवाद भेजें',
    cancelBtn: 'रद्द करें',
    accountTitle: 'मेरा खाता और भरोसा रिकॉर्ड',
    trustCardTitle: 'सत्यापित भरोसा रिकॉर्ड',
    ordersDelivered: 'पूरे ऑर्डर',
    onTimeRate: 'समय पर डिलीवरी',
    disputeRate: 'विवाद दर',
    avgWastage: 'औसत घट',
    consentTitle: 'नए जौहरी या बैंक के साथ रिकॉर्ड साझा करें',
    consentDescription: 'केवल आपकी मर्जी (ON) होने पर ही साझा होगा।',
    consentShared: 'साझा चालू (सहमति से)',
    consentPrivate: 'निजी (सिर्फ आप)',
    testSharedAccessBtn: 'लेंडर शेयर लिंक जांचें (?shared=true)',
    sharedAccessAllowed: 'HTTP 200 OK — सहमति चालू है, रिकॉर्ड साझा हो सकता है।',
    sharedAccessBlocked: 'HTTP 403 रोका गया — सहमति बंद है, साझा मना है।',
    myLedgerTitle: 'मेरा पूरा बहीखाता',
    myLedgerEmpty: 'अभी कोई एंट्री दर्ज नहीं है।',
    loading: 'लोड हो रहा है…',
    errorTitle: 'डेटा लोड नहीं हो सका',
    retryBtn: 'फिर कोशिश करें',
    entryTypeIssue: 'सोना मिला',
    entryTypeReturn: 'गहना वापस',
    entryTypeScrap: 'चूरा / स्क्रैप',
    entryTypePayment: 'मजदूरी भुगतान',
    statusConfirmed: 'दोनों से पक्का',
    statusPending: 'मंजूरी बाकी',
    statusDisputed: 'विवादित',
    demoPhrases: [
      {
        label: '25 ग्राम मिला (ord-012)',
        text: 'ord-012 के लिए 25 ग्राम 22K सोना मिला',
      },
      {
        label: '24.4 ग्राम वापस (ord-012)',
        text: 'ord-012 चेन 24.4 ग्राम 22K तैयार वापस किया',
      },
      {
        label: '0.35 ग्राम चूरा (ord-012)',
        text: 'ord-012 का 0.35 ग्राम चूरा स्क्रैप वापस',
      },
    ],
  },
  kn: {
    appName: 'ಸ್ವರ್ಣಸೇತು',
    simBanner: 'ಪ್ರಾಯೋಗಿಕ ಡೆಮೊ ಡೇಟಾ • ಪ್ರೋಟೋಟೈಪ್ ಮಾತ್ರ',
    switchToJeweller: 'ಜ್ಯುವೆಲ್ಲರ್ ಡೆಸ್ಕ್',
    karigarSelectorLabel: 'ಕುಶಲಕರ್ಮಿ',
    navOrders: 'ಆರ್ಡರ್',
    navVoice: 'ಮಾತನಾಡಿ',
    navPending: 'ಒಪ್ಪಿಗೆ',
    navAccount: 'ನನ್ನ ಖಾತೆ',
    openOrdersTitle: 'ನನ್ನ ಬಾಕಿ ಆರ್ಡರ್‌ಗಳು',
    openOrdersEmpty: 'ಸದ್ಯಕ್ಕೆ ಯಾವುದೇ ಬಾಕಿ ಆರ್ಡರ್ ಇಲ್ಲ.',
    dueLabel: 'ದಿನಾಂಕ',
    dueToday: 'ಇಂದೇ ಕೊಡಬೇಕು',
    dueInDays: 'ದಿನ ಬಾಕಿ',
    overdueDays: 'ದಿನ ತಡವಾಗಿದೆ',
    issuedGold: 'ನೀಡಿದ ಚಿನ್ನ',
    statusOpen: 'ಚಾಲ್ತಿ',
    statusDelivered: 'ಪೂರ್ಣ',
    statusLate: 'ತಡ',
    voiceTitle: 'ಧ್ವನಿ ದಾಖಲೆ',
    voiceSubtitle: 'ಸಹಜವಾಗಿ ಮಾತನಾಡಿ — ಉಳಿಸುವ ಮೊದಲು ಓದಿ ತೋರಿಸುತ್ತೇವೆ.',
    tapToSpeak: 'ಮಾತನಾಡಲು ಒತ್ತಿ',
    listeningNow: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ… ಈಗ ಮಾತನಾಡಿ',
    stopListening: 'ನಿಲ್ಲಿಸಿ',
    speechUnsupported:
      'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಮೈಕ್ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗಿನ ಡೆಮೊ ವಾಕ್ಯ ಒತ್ತಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    demoPhrasesLabel: 'ಡೆಮೊ ವಾಕ್ಯಗಳು (ತುಂಬಲು ಒತ್ತಿ)',
    typeInsteadLabel: 'ಅಥವಾ ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ',
    typePlaceholder: 'ಉದಾ: ಶರ್ಮಾ ಮದುವೆ ಹಾರಕ್ಕೆ 25 ಗ್ರಾಂ ಚಿನ್ನ ಸಿಕ್ಕಿದೆ',
    parseButton: 'ದಾಖಲೆ ಪರಿಶೀಲಿಸಿ',
    parsingText: 'ಅರ್ಥೈಸುತ್ತಿದೆ…',
    readbackTitle: 'ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ',
    readAloudBtn: 'ಕೇಳಿ',
    draftTypeLabel: 'ವಿಧ',
    draftWeightLabel: 'ತೂಕ',
    draftOrderLabel: 'ಆರ್ಡರ್',
    draftNoteLabel: 'ಟಿಪ್ಪಣಿ',
    confirmEntryBtn: 'ದೃಢೀಕರಿಸಿ',
    sayAgainBtn: 'ಮತ್ತೆ ಹೇಳಿ',
    entrySavedTitle: 'ದಾಖಲೆ ಬಾಕಿ ಪಟ್ಟಿಗೆ ಸೇರಿದೆ',
    entrySavedNote: 'ಜ್ಯುವೆಲ್ಲರ್ ಒಪ್ಪಿಗೆಗಾಗಿ ಕಳುಹಿಸಲಾಗಿದೆ.',
    confidenceLabel: 'ನಿಖರತೆ',
    pendingTitle: 'ನಿಮ್ಮ ಒಪ್ಪಿಗೆ ಬೇಕಿದೆ',
    pendingSubtitle: 'ಜ್ಯುವೆಲ್ಲರ್ ಸೇರಿಸಿದ ದಾಖಲೆಗೆ ನಿಮ್ಮ ದೃಢೀಕರಣ ಬಾಕಿ ಇದೆ.',
    pendingEmpty: 'ಎಲ್ಲಾ ದಾಖಲೆಗಳು ದೃಢೀಕೃತವಾಗಿವೆ.',
    confirmBtn: 'ಸರಿ ಇದೆ',
    disputeBtn: 'ವ್ಯತ್ಯಾಸ ಇದೆ',
    disputePromptTitle: 'ತೂಕದ ವ್ಯತ್ಯಾಸ ತಿಳಿಸಿ',
    claimedWeightLabel: 'ನಿಮ್ಮ ತೂಕದ ಪ್ರಕಾರ (ಗ್ರಾಂ)',
    disputeReasonLabel: 'ಸಂಕ್ಷಿಪ್ತ ಕಾರಣ',
    submitDisputeBtn: 'ವಿವಾದ ಕಳುಹಿಸಿ',
    cancelBtn: 'ರದ್ದು',
    accountTitle: 'ನನ್ನ ಖಾತೆ ಮತ್ತು ನಂಬಿಕೆ ದಾಖಲೆ',
    trustCardTitle: 'ಪರಿಶೀಲಿಸಿದ ನಂಬಿಕೆ ದಾಖಲೆ',
    ordersDelivered: 'ಪೂರ್ಣ ಆರ್ಡರ್‌ಗಳು',
    onTimeRate: 'ಸಮಯಕ್ಕೆ ವಿತರಣೆ',
    disputeRate: 'ವಿವಾದ ದರ',
    avgWastage: 'ಸರಾಸರಿ ವ್ಯರ್ಥ',
    consentTitle: 'ಹೊಸ ಜ್ಯುವೆಲ್ಲರ್ ಅಥವಾ ಸಾಲದಾತರಿಗೆ ದಾಖಲೆ ಹಂಚಿ',
    consentDescription: 'ನೀವು ON ಮಾಡಿದಾಗ ಮಾತ್ರ ಹಂಚಲಾಗುತ್ತದೆ.',
    consentShared: 'ಹಂಚಿಕೆ ON (ನಿಮ್ಮ ಸಮ್ಮತಿಯಿಂದ)',
    consentPrivate: 'ಖಾಸಗಿ (ನಿಮಗೆ ಮಾತ್ರ)',
    testSharedAccessBtn: 'ಸಾಲದಾತರ ಹಂಚಿಕೆ ಪರೀಕ್ಷಿಸಿ (?shared=true)',
    sharedAccessAllowed: 'HTTP 200 OK — ಸಮ್ಮತಿ ON ಇದೆ, ದಾಖಲೆ ಹಂಚಬಹುದು.',
    sharedAccessBlocked: 'HTTP 403 ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ — ಸಮ್ಮತಿ OFF ಇದೆ.',
    myLedgerTitle: 'ನನ್ನ ಸಂಪೂರ್ಣ ಲೆಡ್ಜರ್',
    myLedgerEmpty: 'ಇನ್ನೂ ಯಾವುದೇ ದಾಖಲೆ ಇಲ್ಲ.',
    loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ…',
    errorTitle: 'ಡೇಟಾ ಲೋಡ್ ಆಗಲಿಲ್ಲ',
    retryBtn: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    entryTypeIssue: 'ಚಿನ್ನ ಸ್ವೀಕಾರ',
    entryTypeReturn: 'ಆಭರಣ ವಾಪಸ್',
    entryTypeScrap: 'ಚಿನ್ನದ ಪುಡಿ',
    entryTypePayment: 'ಕೂಲಿ ಪಾವತಿ',
    statusConfirmed: 'ಇಬ್ಬರಿಂದ ದೃಢೀಕೃತ',
    statusPending: 'ಒಪ್ಪಿಗೆ ಬಾಕಿ',
    statusDisputed: 'ವಿವಾದಿತ',
    demoPhrases: [
      {
        label: '25 ಗ್ರಾಂ ಸ್ವೀಕಾರ (ord-006)',
        text: 'ord-006 ಬಳೆಗಳಿಗೆ 25 ಗ್ರಾಂ 22K ಚಿನ್ನ ಸಿಕ್ಕಿತು',
      },
      {
        label: '24.1 ಗ್ರಾಂ ವಾಪಸ್ (ord-006)',
        text: 'ord-006 ಬಳೆಗಳು 24.1 ಗ್ರಾಂ 22K ವಾಪಸ್ ಕೊಟ್ಟೆ',
      },
      {
        label: '0.45 ಗ್ರಾಂ ಪುಡಿ (ord-006)',
        text: 'ord-006 0.45 ಗ್ರಾಂ ಚಿನ್ನದ ಪುಡಿ ಸ್ಕ್ರ್ಯಾಪ್',
      },
    ],
  },
};
