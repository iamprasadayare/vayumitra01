import type { HouseholdProfile, Language } from '../types';

export const SAMPLE_PROFILES: HouseholdProfile[] = [
  {
    id: 'delhi-family',
    presetName: 'Delhi NCR Family',
    presetNameHi: 'दिल्ली एनसीआर परिवार',
    presetTagline: 'Child (6) & Senior (68) · 1 HEPA · Car commute',
    presetTaglineHi: 'बच्चा (6) व बुजुर्ग (68) · 1 HEPA · कार आवागमन',
    city: {
      name: 'New Delhi',
      state: 'Delhi',
      latitude: 28.6139,
      longitude: 77.209,
      country: 'India',
    },
    householdSummary: 'Family with 6-year-old child and 68-year-old senior parent',
    hasYoungChildren: true,
    hasSeniors: true,
    sensitivity: 'mild_respiratory',
    commuteMode: 'car_cab',
    commuteKmPerDay: 22,
    hasPurifier: true,
    cookingSetup: 'lpg_with_exhaust',
    outdoorRoutine: 'Evening outdoor park play for 6-year-old and school drop at 7:45 AM',
  },
  {
    id: 'mumbai-commuter',
    presetName: 'Mumbai Daily Commuter',
    presetNameHi: 'मुंबई दैनिक यात्री',
    presetTagline: '18 km car/cab commute · Morning jogger · No purifier',
    presetTaglineHi: '18 किमी कार/कैब · सुबह की जॉगिंग · प्यूरीफायर नहीं',
    city: {
      name: 'Mumbai',
      state: 'Maharashtra',
      latitude: 19.076,
      longitude: 72.8777,
      country: 'India',
    },
    householdSummary: 'Working professional living in an urban apartment',
    hasYoungChildren: false,
    hasSeniors: false,
    sensitivity: 'standard',
    commuteMode: 'car_cab',
    commuteKmPerDay: 18,
    hasPurifier: false,
    cookingSetup: 'lpg_with_exhaust',
    outdoorRoutine: '6:30 AM coastal jog and 18 km daily office commute by car/cab',
  },
  {
    id: 'kolkata-athlete',
    presetName: 'Kolkata Student Athlete',
    presetNameHi: 'कोलकाता छात्र खिलाड़ी',
    presetTagline: 'Outdoor cricket · Two-wheeler/transit · Shared flat',
    presetTaglineHi: 'बाहरी क्रिकेट अभ्यास · दोपहिया/पब्लिक ट्रांसिट · शेयर फ्लैट',
    city: {
      name: 'Kolkata',
      state: 'West Bengal',
      latitude: 22.5726,
      longitude: 88.3639,
      country: 'India',
    },
    householdSummary: 'College student sharing a hostel/flat with roommates',
    hasYoungChildren: false,
    hasSeniors: false,
    sensitivity: 'standard',
    commuteMode: 'two_wheeler',
    commuteKmPerDay: 14,
    hasPurifier: false,
    cookingSetup: 'lpg_no_exhaust',
    outdoorRoutine: 'Daily 4:30 PM outdoor cricket practice and two-wheeler/transit commute',
  },
  {
    id: 'bengaluru-seniors',
    presetName: 'Bengaluru Senior Household',
    presetNameHi: 'बेंगलुरु वरिष्ठ दंपति',
    presetTagline: 'Retired couple (65+) · Mild sensitivity · Park walk',
    presetTaglineHi: 'सेवानिवृत्त दंपति (65+) · हल्की संवेदनशीलता · सुबह की सैर',
    city: {
      name: 'Bengaluru',
      state: 'Karnataka',
      latitude: 12.9716,
      longitude: 77.5946,
      country: 'India',
    },
    householdSummary: 'Retired couple aged 65+ with mild respiratory sensitivity',
    hasYoungChildren: false,
    hasSeniors: true,
    sensitivity: 'mild_respiratory',
    commuteMode: 'walk_cycle',
    commuteKmPerDay: 4,
    hasPurifier: false,
    cookingSetup: 'lpg_with_exhaust',
    outdoorRoutine: 'Daily 7:00 AM neighborhood park walk and local market errands',
  },
];

export interface IndoorAuditItem {
  id: string;
  labelEn: string;
  labelHi: string;
  detailEn: string;
  detailHi: string;
  weight: number;
  purifierSpecific?: boolean;
}

export const INDOOR_AUDIT_ITEMS: IndoorAuditItem[] = [
  {
    id: 'kitchen_exhaust',
    labelEn: 'Kitchen exhaust on & lids used during tadka/frying',
    labelHi: 'तड़का/तलने के दौरान किचन एग्जॉस्ट चालू और ढक्कन का उपयोग',
    detailEn: 'Prevents indoor PM2.5 spikes of 150–400 µg/m³ during Indian cooking.',
    detailHi: 'भारतीय खाना पकाते समय घर में 150–400 µg/m³ PM2.5 बढ़ने से रोकता है।',
    weight: 20,
  },
  {
    id: 'wet_mopping',
    labelEn: 'Wet mopping instead of dry jhadu (sweeping)',
    labelHi: 'सूखी झाड़ू के बजाय गीला पोंछा (वेट मॉपिंग)',
    detailEn: 'Stops settled dust and heavy PM10/PM2.5 from resuspending into breathing height.',
    detailHi: 'जमी हुई धूल और PM10/PM2.5 को दोबारा हवा में उड़ने से रोकता है।',
    weight: 18,
  },
  {
    id: 'windows_sealed',
    labelEn: 'Windows & balcony doors sealed during peak smog window',
    labelHi: 'पीक स्मॉग के दौरान खिड़कियाँ और बालकनी के दरवाजे बंद',
    detailEn: 'Blocks peak outdoor particulate infiltration while keeping air exchange for cleanest hours.',
    detailHi: 'सबसे प्रदूषित घंटों में बाहरी धुंध को अंदर आने से रोकता है।',
    weight: 20,
  },
  {
    id: 'no_indoor_smoke',
    labelEn: 'No agarbatti, dhoop, mosquito coils, or candles indoors',
    labelHi: 'घर के अंदर अगरबत्ती, धूप, मच्छर कॉइल या मोमबत्ती नहीं',
    detailEn: 'Eliminates direct combustion smoke and ultrafine particles in closed winter rooms.',
    detailHi: 'बंद कमरों में सीधे धुएं और सूक्ष्म कणों के उत्सर्जन को समाप्त करता है।',
    weight: 17,
  },
  {
    id: 'bedroom_protection',
    labelEn: 'Bedroom air barrier ready (HEPA running or damp draft-stopper)',
    labelHi: 'बेडरूम सुरक्षा तैयार (HEPA चालू या दरवाजे पर गीला ड्राफ्ट-स्टॉपर)',
    detailEn: 'Protects 7–8 overnight recovery hours where cumulative lung dose is highest.',
    detailHi: 'रात के 7–8 घंटों की नींद के दौरान फेफड़ों को स्वच्छ हवा देता है।',
    weight: 15,
  },
  {
    id: 'doorway_n95',
    labelEn: 'Well-fitted N95/FFP2 masks kept at main door for errands',
    labelHi: 'बाहरी कामों के लिए मुख्य दरवाजे पर फिट N95/FFP2 मास्क उपलब्ध',
    detailEn: 'Ensures zero unprotected trips when CPCB NAQI crosses 200.',
    detailHi: 'CPCB NAQI 200 पार करने पर हर बाहरी यात्रा में सुरक्षा सुनिश्चित करता है।',
    weight: 10,
  },
];

export interface WhatIfSwitchOption {
  id: string;
  titleEn: string;
  titleHi: string;
  subtitleEn: string;
  subtitleHi: string;
  personalExposureReductionPct: number;
  dailyCo2SavedKg: number;
  dailyNoxPmSavedG: number;
  category: 'commute' | 'errands' | 'indoor' | 'protection';
}

export const WHAT_IF_SWITCHES: WhatIfSwitchOption[] = [
  {
    id: 'metro_carpool',
    titleEn: 'Switch solo car/cab commute to Metro, Bus, or Carpool',
    titleHi: 'अकेले कार/कैब के बजाय मेट्रो, बस या कारपूल अपनाएं',
    subtitleEn: 'Cuts tailpipe emissions along dense urban corridors and reduces cabin congestion time.',
    subtitleHi: 'शहरी सड़कों पर धुएं के उत्सर्जन को कम करता है और ट्रैफिक जाम में संपर्क घटाता है।',
    personalExposureReductionPct: 14,
    dailyCo2SavedKg: 2.6,
    dailyNoxPmSavedG: 9.4,
    category: 'commute',
  },
  {
    id: 'bundle_errands',
    titleEn: 'Bundle 2–3 neighborhood errands into 1 trip during cleanest window',
    titleHi: '2–3 पास के कामों को सबसे स्वच्छ समय में एक ही चक्कर में निपटाएं',
    subtitleEn: 'Avoids cold-start vehicle trips during peak evening inversion hours.',
    subtitleHi: 'शाम के पीक स्मॉग में बार-बार वाहन स्टार्ट करने से होने वाले प्रदूषण से बचाता है।',
    personalExposureReductionPct: 11,
    dailyCo2SavedKg: 1.1,
    dailyNoxPmSavedG: 4.2,
    category: 'errands',
  },
  {
    id: 'clean_indoor_evening',
    titleEn: 'Run kitchen exhaust + skip agarbatti/dhoop on high-AQI evenings',
    titleHi: 'उच्च AQI वाली शामों में किचन एग्जॉस्ट चलाएं और अगरबत्ती/धूप से बचें',
    subtitleEn: 'Prevents indoor combustion smoke from stacking on top of outdoor winter smog.',
    subtitleHi: 'बाहरी स्मॉग के साथ घर के अंदर का धुआं मिलने से रोकता है।',
    personalExposureReductionPct: 24,
    dailyCo2SavedKg: 0.4,
    dailyNoxPmSavedG: 2.8,
    category: 'indoor',
  },
  {
    id: 'indoor_play_n95',
    titleEn: 'Shift peak-hour outdoor play/jog indoors + wear N95 on transit',
    titleHi: 'पीक-स्मॉग में बाहरी खेल/जॉगिंग अंदर शिफ्ट करें + यात्रा में N95 पहनें',
    subtitleEn: 'Heavy breathing outdoors multiplies inhaled PM2.5 dose by 3–5×; N95 filters ≥95% fine particles.',
    subtitleHi: 'बाहर तेज सांस लेने से PM2.5 3–5 गुना अधिक अंदर जाता है; N95 ≥95% सूक्ष्म कण रोकता है।',
    personalExposureReductionPct: 33,
    dailyCo2SavedKg: 0.2,
    dailyNoxPmSavedG: 0.8,
    category: 'protection',
  },
];

export const UI_COPY: Record<
  Language,
  {
    navOverview: string;
    navRoutine: string;
    navIndoor: string;
    navImpact: string;
    askCta: string;
    presetsLabel: string;
    searchPlaceholder: string;
    useMyLocation: string;
    customizeProfile: string;
    hideProfile: string;
    refreshData: string;
    cpcbLabel: string;
    usAqiRef: string;
    prominentPollutant: string;
    cleanestWindow: string;
    peakSmogWindow: string;
    sourceLabel: string;
    updatedLabel: string;
    trendTitle: string;
    trendSubtitle: string;
    coachSummaryTitle: string;
    pillar1Title: string;
    pillar1Subtitle: string;
    pillar2Title: string;
    pillar2Subtitle: string;
    pillar3Title: string;
    pillar3Subtitle: string;
    readinessTitle: string;
    whatIfTitle: string;
    explainSwitchesBtn: string;
    askDrawerTitle: string;
    askDrawerSubtitle: string;
    askPlaceholder: string;
    send: string;
    retry: string;
    educationalEstimateNote: string;
  }
> = {
  en: {
    navOverview: 'Overview',
    navRoutine: 'Daily Routine',
    navIndoor: 'Indoor Coach',
    navImpact: 'Impact Simulator',
    askCta: 'Ask VayuMitra',
    presetsLabel: 'Sample Indian Households',
    searchPlaceholder: 'Search any Indian city or town...',
    useMyLocation: 'Use My Location',
    customizeProfile: 'Customize Household',
    hideProfile: 'Close Customizer',
    refreshData: 'Refresh',
    cpcbLabel: 'Indian CPCB NAQI',
    usAqiRef: 'US AQI Reference',
    prominentPollutant: 'Prominent Pollutant',
    cleanestWindow: 'Cleanest 2-Hr Window',
    peakSmogWindow: 'Peak Smog Window',
    sourceLabel: 'Source',
    updatedLabel: 'Measured',
    trendTitle: 'Next 24 Hours Forecast',
    trendSubtitle: 'Deterministic CPCB NAQI & PM2.5 curve from Open-Meteo hourly data (IST)',
    coachSummaryTitle: 'Personalized Household Briefing',
    pillar1Title: 'Low-Emission Daily Routine Planner',
    pillar1Subtitle: 'Time-blocked guidance adapted to your city’s live smog curve and household profile.',
    pillar2Title: 'Indoor Air Quality Coach & Readiness Audit',
    pillar2Subtitle: 'Actionable home air protection tailored to your purifier and kitchen setup.',
    pillar3Title: 'Sustainable Alternatives & Direct Choice Impact',
    pillar3Subtitle: 'Explore how realistic daily swaps reduce both personal PM2.5 exposure and neighborhood emissions.',
    readinessTitle: 'Indoor Readiness Score',
    whatIfTitle: 'What If I Switch?',
    explainSwitchesBtn: 'Explain My Selected Switches',
    askDrawerTitle: 'Ask VayuMitra',
    askDrawerSubtitle: 'Grounded exclusively in live Open-Meteo data and your household profile.',
    askPlaceholder: 'Ask about outdoor play, ventilation timing, masks, or indoor air...',
    send: 'Send',
    retry: 'Retry',
    educationalEstimateNote: 'Educational estimate scaled to live local PM2.5 and commute profile.',
  },
  hi: {
    navOverview: 'अवलोकन',
    navRoutine: 'दैनिक दिनचर्या',
    navIndoor: 'इनडोर कोच',
    navImpact: 'प्रभाव सिम्युलेटर',
    askCta: 'वायुमित्र से पूछें',
    presetsLabel: 'भारतीय परिवार प्रोफ़ाइल',
    searchPlaceholder: 'भारत का कोई भी शहर या कस्बा खोजें...',
    useMyLocation: 'मेरी लोकेशन',
    customizeProfile: 'प्रोफ़ाइल बदलें',
    hideProfile: 'बंद करें',
    refreshData: 'ताज़ा करें',
    cpcbLabel: 'भारतीय CPCB NAQI',
    usAqiRef: 'US AQI संदर्भ',
    prominentPollutant: 'प्रमुख प्रदूषक',
    cleanestWindow: 'सबसे स्वच्छ 2 घंटे',
    peakSmogWindow: 'पीक स्मॉग समय',
    sourceLabel: 'स्रोत',
    updatedLabel: 'मापन समय',
    trendTitle: 'अगले 24 घंटे का पूर्वानुमान',
    trendSubtitle: 'Open-Meteo प्रति घंटा डेटा (IST) से CPCB NAQI और PM2.5 रुझान',
    coachSummaryTitle: 'आपके परिवार के लिए व्यक्तिगत सारांश',
    pillar1Title: 'कम-उत्सर्जन दैनिक दिनचर्या योजना',
    pillar1Subtitle: 'आपके शहर के लाइव स्मॉग और परिवार की ज़रूरतों के अनुसार समय-वार मार्गदर्शन।',
    pillar2Title: 'इनडोर वायु गुणवत्ता कोच और तैयारी जांच',
    pillar2Subtitle: 'आपके एयर प्यूरीफायर और रसोई सेटअप के अनुसार घरेलू उपाय।',
    pillar3Title: 'टिकाऊ विकल्प और सीधा प्रभाव सिम्युलेटर',
    pillar3Subtitle: 'देखें कि दैनिक बदलाव आपके परिवार के PM2.5 संपर्क और स्थानीय उत्सर्जन को कैसे कम करते हैं।',
    readinessTitle: 'इनडोर तैयारी स्कोर',
    whatIfTitle: 'अगर मैं यह बदलाव करूँ?',
    explainSwitchesBtn: 'मेरे चुने बदलावों का प्रभाव समझाएं',
    askDrawerTitle: 'वायुमित्र से पूछें',
    askDrawerSubtitle: 'केवल लाइव Open-Meteo डेटा और आपकी पारिवारिक प्रोफ़ाइल पर आधारित।',
    askPlaceholder: 'बच्चों के खेलने, खिड़कियाँ खोलने, मास्क या इनडोर हवा के बारे में पूछें...',
    send: 'भेजें',
    retry: 'पुनः प्रयास करें',
    educationalEstimateNote: 'लाइव स्थानीय PM2.5 और आवागमन प्रोफ़ाइल पर आधारित शैक्षिक अनुमान।',
  },
};

export function getQuickChatPrompts(profile: HouseholdProfile, lang: Language): string[] {
  if (lang === 'hi') {
    const prompts = [
      'क्या अभी खिड़कियाँ खोलना सुरक्षित है?',
      'आज रात बेडरूम की हवा साफ रखने का सबसे किफायती तरीका क्या है?',
    ];
    if (profile.hasYoungChildren) {
      prompts.unshift('क्या मेरा बच्चा आज शाम 5 बजे बाहर खेल सकता है?');
    } else if (profile.hasSeniors) {
      prompts.unshift('क्या आज सुबह या शाम पार्क में टहलना सुरक्षित रहेगा?');
    } else {
      prompts.unshift('आज बाहर दौड़ने या व्यायाम करने का सबसे सुरक्षित समय कौन सा है?');
    }
    return prompts;
  }

  const prompts = [
    'Is it safe to open windows right now?',
    "What's the cheapest way to keep bedroom air clean tonight?",
  ];
  if (profile.hasYoungChildren) {
    prompts.unshift('Can my 6-year-old play outside at 5 PM today?');
  } else if (profile.hasSeniors) {
    prompts.unshift('Is it safe for seniors to go for a park walk today?');
  } else {
    prompts.unshift('What is the safest window for outdoor exercise or commute today?');
  }
  return prompts;
}
