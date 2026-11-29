import { CPCB_BAND_META } from './cpcbAqi.ts';
import type {
  GeminiGuidancePlan,
  HouseholdProfile,
  IndoorHack,
  Language,
  LiveAqiSnapshot,
  RoutineVerdict,
  SustainableAlternative,
} from '../types.ts';

function getMorningVerdict(naqi: number, vulnerable: boolean): RoutineVerdict {
  if (naqi > 300 || (naqi > 220 && vulnerable)) return 'Avoid Outdoors';
  if (naqi > 100 || (naqi > 80 && vulnerable)) return 'Caution';
  return 'Safe';
}

function getAfternoonVerdict(cleanNaqi: number, vulnerable: boolean): RoutineVerdict {
  if (cleanNaqi > 300) return 'Avoid Outdoors';
  if (cleanNaqi > 120 || (cleanNaqi > 90 && vulnerable)) return 'Caution';
  return 'Safe';
}

function getEveningVerdict(peakNaqi: number, vulnerable: boolean): RoutineVerdict {
  if (peakNaqi > 250 || (peakNaqi > 180 && vulnerable)) return 'Avoid Outdoors';
  if (peakNaqi > 100) return 'Caution';
  return 'Safe';
}

export function buildFallbackGuidance(
  snapshot: LiveAqiSnapshot,
  profile: HouseholdProfile,
  language: Language,
): GeminiGuidancePlan {
  const city = snapshot.location?.name || 'your city';
  const state = snapshot.location?.state || 'India';
  const naqi = snapshot.cpcbNaqi ?? 0;
  const pm25 = snapshot.pollutants?.pm2_5 ?? 0;
  const pm10 = snapshot.pollutants?.pm10 ?? 0;
  const prominent = snapshot.prominentPollutant || 'PM2.5';
  const bandMeta = CPCB_BAND_META[snapshot.band ?? 'moderate'];
  const cleanLabel = snapshot.cleanestWindow?.label || '2 PM – 4 PM IST';
  const cleanNaqi = snapshot.cleanestWindow?.avgNaqi ?? naqi;
  const peakLabel = snapshot.peakSmogWindow?.label || '8 PM – 10 PM IST';
  const peakNaqi = snapshot.peakSmogWindow?.avgNaqi ?? naqi;

  const isVulnerable =
    profile.hasYoungChildren ||
    profile.hasSeniors ||
    profile.sensitivity !== 'standard';
  const needsN95 = naqi > 200 || (naqi > 150 && isVulnerable);

  const morningVerdict = getMorningVerdict(naqi, isVulnerable);
  const afternoonVerdict = getAfternoonVerdict(cleanNaqi, isVulnerable);
  const eveningVerdict = getEveningVerdict(peakNaqi, isVulnerable);

  if (language === 'hi') {
    const bandLabel = bandMeta.labelHi;
    const groupText =
      profile.hasYoungChildren && profile.hasSeniors
        ? 'छोटे बच्चों और वरिष्ठ नागरिकों'
        : profile.hasYoungChildren
          ? 'छोटे बच्चों'
          : profile.hasSeniors
            ? 'वरिष्ठ नागरिकों'
            : 'दैनिक यात्रियों और सक्रिय वयस्कों';

    const summary = `${city}, ${state} में अभी भारतीय CPCB NAQI ${naqi} (${bandLabel}) है और प्रमुख प्रदूषक ${prominent} (PM2.5: ${pm25} µg/m³) है। आज ${groupText} वाले आपके परिवार के लिए पीक स्मॉग (${peakLabel}) में बाहर से बचना और सबसे स्वच्छ समय (${cleanLabel}) में आवश्यक काम निपटाना सबसे सुरक्षित रहेगा।`;

    const aqiInterpretation = `वर्तमान में ${prominent} का स्तर (PM2.5: ${pm25} µg/m³, PM10: ${pm10} µg/m³) हवा में सूक्ष्म कणों के जमाव को दर्शाता है जो फेफड़ों के गहरे हिस्सों तक पहुँच सकते हैं। ${
      profile.hasPurifier
        ? 'आपके पास HEPA प्यूरीफायर होने से रात में बेडरूम की हवा को सुरक्षित रखा जा सकता है, बस पीक घंटों में दरवाजे-खिड़कियाँ बंद रखें।'
        : 'प्यूरीफायर न होने की स्थिति में रसोई के धुएं को नियंत्रित करना, गीला पोंछा लगाना और पीक स्मॉग के समय खिड़कियाँ सील रखना सबसे प्रभावी सुरक्षा है।'
    }`;

    const morningAction =
      profile.commuteMode === 'car_cab'
        ? `सुबह के ${profile.commuteKmPerDay} किमी कार/कैब सफर के दौरान AC को रीसर्कुलेशन मोड पर रखें या संभव हो तो मेट्रो/कारपूल चुनें। ${
            needsN95
              ? 'बाहर निकलते समय अच्छी तरह फिट होने वाला N95/FFP2 मास्क पहनें।'
              : 'भारी बाहरी व्यायाम की तीव्रता कम रखें।'
          }`
        : profile.commuteMode === 'two_wheeler'
          ? `दोपहिया/ओपन ट्रांसिट पर सुबह ${profile.commuteKmPerDay} किमी की यात्रा में सीधे ट्रैफिक धुएं से बचने के लिए ${
              needsN95 ? 'कसा हुआ N95/FFP2 मास्क अनिवार्य रूप से पहनें' : 'मास्क पहनें'
            } और संभव हो तो मेट्रो या बस का विकल्प चुनें।`
          : `सुबह की सैर या बाहरी गतिविधि को हल्का रखें${
              needsN95 ? ' और बाहर निकलने पर N95/FFP2 मास्क का उपयोग करें' : ''
            }। पीक धुंध छंटने तक तीव्र दौड़ को घर के अंदर शिफ्ट करें।`;

    const afternoonAction =
      cleanNaqi <= 150
        ? `दोपहर के सबसे स्वच्छ 2 घंटे (${cleanLabel}, औसत NAQI ${cleanNaqi}) में 15–20 मिनट के लिए क्रॉस-वेंटिलेशन करें ताकि घर के अंदर जमा CO₂ और धुआं बाहर निकल सके। पास के 2–3 काम एक ही चक्कर में निपटाएं।`
        : `दोपहर के तुलनात्मक रूप से कम प्रदूषित समय (${cleanLabel}, औसत NAQI ${cleanNaqi}) में केवल 5–10 मिनट के लिए सीमित हवा बदलें और जरूरी बाहरी काम एक ही ट्रिप में समेटें।`;

    const eveningAction = `${peakLabel} (औसत NAQI ${peakNaqi}) आज का पीक स्मॉग समय है। ${
      profile.hasYoungChildren
        ? 'बच्चों का शाम का खेल घर के अंदर शिफ्ट करें और शाम 5 बजे से पहले खिड़कियाँ बंद कर दें।'
        : profile.hasSeniors
          ? 'शाम की सैर घर के अंदर हल्की स्ट्रेचिंग से बदलें और खिड़कियाँ बंद रखें।'
          : 'शाम का आउटडोर अभ्यास या जॉगिंग इनडोर वर्कआउट में बदलें।'
    } ${
      profile.hasPurifier
        ? 'सोने से 1 घंटा पहले बेडरूम में HEPA प्यूरीफायर को हाई स्पीड पर चलाकर रात में ऑटो/स्लीप मोड पर सेट करें।'
        : 'सोने से पहले बेडरूम के दरवाजे के नीचे गीला तौलिया/ड्राफ्ट-स्टॉपर लगाएं और कोई अगरबत्ती या मच्छर कॉइल न जलाएं।'
    }`;

    const indoorHacks: IndoorHack[] = profile.hasPurifier
      ? [
          {
            title: 'बेडरूम में HEPA प्यूरीफायर का सही स्थान और शेड्यूल',
            steps: `प्यूरीफायर को दीवार से कम से कम 1 फुट दूर बेडरूम में रखें। पीक स्मॉग (${peakLabel}) से 30 मिनट पहले दरवाजे-खिड़कियाँ बंद कर हाई मोड चलाएं और सोने के समय स्लीप मोड रखें।`,
            costTier: 'Purifier-Owner',
            directImpact: 'रात के 7–8 घंटों की नींद में PM2.5 संपर्क को 60–80% तक कम करता है।',
          },
          {
            title: 'प्री-फ़िल्टर की साप्ताहिक सफाई और HEPA जांच',
            steps: 'हर रविवार को प्यूरीफायर का बाहरी मेश प्री-फ़िल्टर सूखे ब्रश या वैक्यूम से साफ करें (HEPA फ़िल्टर को पानी से न धोएं)।',
            costTier: 'Purifier-Owner',
            directImpact: 'सर्दियों की भारी धूल में एयरफ्लो (CADR) बना रहता है और बिजली की खपत घटती है।',
          },
          {
            title: 'तड़का और तलने के दौरान किचन एग्जॉस्ट + ढक्कन',
            steps: 'खाना पकाते समय एग्जॉस्ट फैन या चिमनी चालू रखें, कड़ाही पर ढक्कन लगाएं और रसोई का दरवाजा लिविंग रूम की ओर से बंद रखें।',
            costTier: 'Free',
            directImpact: 'रसोई से निकलने वाले 200+ µg/m³ PM2.5 को पूरे घर में फैलने से रोकता है।',
          },
          {
            title: 'सूखी झाड़ू के बजाय गीला पोंछा (वेट मॉपिंग)',
            steps: 'सुबह फर्श पर सूखी झाड़ू लगाने के बजाय हल्के गीले कपड़े या मॉप से सफाई करें और बालकनी के जूतों को बाहर रखें।',
            costTier: 'Free',
            directImpact: 'जमी हुई धूल और PM10/PM2.5 को दोबारा सांस की ऊंचाई पर उड़ने से रोकता है।',
          },
        ]
      : [
          {
            title: 'सूखी झाड़ू बंद करें — केवल गीला पोंछा लगाएं',
            steps: 'फर्श और खिड़की की चौखटों को रोजाना गीले कपड़े से पोंछें ताकि रात भर जमी धूल फिर से हवा में न उड़े।',
            costTier: 'Free',
            directImpact: 'कमरे के अंदर उड़ने वाले PM10 और PM2.5 कणों में तुरंत भारी कमी लाता है।',
          },
          {
            title: 'तड़का व खाना पकाते समय एग्जॉस्ट और ढक्कन अनिवार्य',
            steps:
              profile.cookingSetup === 'lpg_no_exhaust'
                ? 'रसोई में एग्जॉस्ट फैन न होने पर खाना बनाते समय पास की खिड़की थोड़ी खोलें, बर्तन ढककर पकाएं और रसोई का दरवाजा बंद रखें।'
                : 'तड़का लगाने से 2 मिनट पहले किचन एग्जॉस्ट चालू करें, कड़ाही ढककर पकाएं और काम खत्म होने के 10 मिनट बाद तक एग्जॉस्ट चलने दें।',
            costTier: 'Free',
            directImpact: 'सर्दियों के बंद घरों में खाना पकाने से होने वाले भारी PM2.5 स्पाइक को रोकता है।',
          },
          {
            title: 'पीक स्मॉग में खिड़कियों व दरवाजों की गैप सीलिंग',
            steps: `${peakLabel} से पहले खिड़कियाँ बंद करें और दरवाजे के निचले गैप पर गीला सूती कपड़ा या सस्ता फोम ड्राफ्ट-स्टॉपर लगाएं।`,
            costTier: 'Low-Cost',
            directImpact: 'बाहर से अंदर आने वाले सूक्ष्म स्मॉग कणों के रिसाव को 30–40% तक घटाता है।',
          },
          {
            title: 'घर में धुआं-रहित शाम (अगरबत्ती, धूप और कॉइल से बचें)',
            steps: 'शाम के समय बंद कमरे में अगरबत्ती, धूप, मच्छर कॉइल या मोमबत्ती न जलाएं; मच्छरों के लिए जाली या लिक्विड वेपोराइज़र चुनें। इनडोर पौधे सजावट व आराम के लिए अच्छे हैं पर गंभीर स्मॉग में फ़िल्टर का विकल्प नहीं हैं।',
            costTier: 'Free',
            directImpact: 'बाहरी स्मॉग के ऊपर घर के भीतर अतिरिक्त दहन धुआं जुड़ने से बचाता है।',
          },
        ];

    const sustainableAlternatives: SustainableAlternative[] = [
      {
        currentHabit: `रोजाना ${profile.commuteKmPerDay} किमी निजी वाहन (${profile.commuteMode === 'two_wheeler' ? 'दोपहिया' : 'कार/कैब'}) से अकेले सफर`,
        sustainableSwap: 'सप्ताह में 3 दिन मेट्रो, एसी बस या ऑफिस कारपूल अपनाएं',
        personalBenefit: 'ट्रैफिक जाम में सीधे धुएं के संपर्क में कमी और कम मानसिक थकान',
        communityImpact: 'प्रति दिन लगभग 2.0–3.2 किग्रा CO₂ और स्थानीय टेलपाइप NOₓ/PM में कमी',
        explanation:
          'शहरी कॉरिडोर में एक निजी कार या दोपहिया की जगह साझा परिवहन अपनाने से सड़क स्तर पर सूक्ष्म कणों और नाइट्रोजन डाइऑक्साइड का उत्सर्जन सीधे घटता है।',
      },
      {
        currentHabit: 'शाम के पीक स्मॉग में बाजार और पास के कामों के लिए 2–3 अलग चक्कर',
        sustainableSwap: `सबसे स्वच्छ समय (${cleanLabel}) में सभी काम एक ही चक्कर में या पैदल निपटाएं`,
        personalBenefit: `पीक स्मॉग (${peakLabel}) की तुलना में सांस द्वारा कम PM2.5 प्रवेश`,
        communityImpact: 'कोल्ड-स्टार्ट वाहन उत्सर्जन में 1.1 किग्रा CO₂ प्रतिदिन की बचत',
        explanation:
          'छोटी दूरी की बार-बार ड्राइविंग में इंजन ठंडा रहने के कारण प्रति किमी अधिक प्रदूषण निकलता है; दोपहर के स्वच्छ समय में काम समेटने से परिवार और मोहल्ले दोनों को लाभ होता है।',
      },
      {
        currentHabit: 'बंद सर्दियों के कमरे में शाम को अगरबत्ती/धूप और बिना एग्जॉस्ट के तलना-भूनना',
        sustainableSwap: 'किचन एग्जॉस्ट + ढक्कन वाली कुकिंग और धुआं-रहित शाम की दिनचर्या',
        personalBenefit: 'घर के भीतर PM2.5 के अचानक उछाल में 25–40% तक की कमी',
        communityImpact: 'घरेलू दहन उत्सर्जन और पड़ोस के वेंटिलेशन धुएं में कमी',
        explanation:
          'जब बाहर का CPCB NAQI पहले से ऊंचा हो, तो घर के अंदर का थोड़ा भी धुआं कई घंटों तक फंसा रहता है और बच्चों व बुजुर्गों के फेफड़ों पर अतिरिक्त बोझ डालता है।',
      },
    ];

    return {
      summary,
      aqiInterpretation,
      routine: {
        morning: {
          verdict: morningVerdict,
          action: morningAction,
          whyItMatters: `सुबह की ठंडी हवा में थर्मल इन्वर्ज़न के कारण ${prominent} जमीन के करीब जमा रहता है; सही मास्क और परिवहन बदलाव से सांस द्वारा प्रवेश करने वाले कण काफी घटते हैं।`,
          tailoredFor: profile.hasYoungChildren
            ? 'बच्चों की सुरक्षा · सुबह का आवागमन'
            : 'सुबह का आवागमन · मास्क सुरक्षा',
        },
        afternoon: {
          verdict: afternoonVerdict,
          action: afternoonAction,
          whyItMatters: `दोपहर में धूप और हवा के फैलाव से ${cleanLabel} के दौरान प्रदूषण सबसे कम (औसत NAQI ${cleanNaqi}) रहता है, जो संक्षिप्त वेंटिलेशन का सबसे सुरक्षित समय है।`,
          tailoredFor: 'घर का वेंटिलेशन · कामों का संयोजन',
        },
        evening: {
          verdict: eveningVerdict,
          action: eveningAction,
          whyItMatters: `सूर्यास्त के बाद हवा की गति कम होने से ${peakLabel} में NAQI ${peakNaqi} तक पहुंच सकता है; शाम को घर के अंदर शिफ्ट होने से रात भर फेफड़ों को आराम मिलता है।`,
          tailoredFor: profile.hasSeniors
            ? 'वरिष्ठ नागरिक देखभाल · बेडरूम तैयारी'
            : profile.hasYoungChildren
              ? 'बच्चों का शाम का खेल · रात्रि सुरक्षा'
              : 'शाम की दिनचर्या · रात्रि रिकवरी',
        },
      },
      indoorHacks,
      sustainableAlternatives,
      disclaimer:
        'यह केवल सामान्य वायु-गुणवत्ता जानकारी और कल्याण मार्गदर्शन है; किसी भी श्वसन या चिकित्सकीय समस्या के लिए कृपया डॉक्टर से परामर्श लें।',
    };
  }

  // English deterministic grounded guidance
  const bandLabel = bandMeta.labelEn;
  const householdDescriptor =
    profile.hasYoungChildren && profile.hasSeniors
      ? 'young children and senior family members'
      : profile.hasYoungChildren
        ? 'young children'
        : profile.hasSeniors
          ? 'older adults'
          : 'daily urban commuters';

  const summary = `${city}, ${state} is currently recording an Indian CPCB NAQI of ${naqi} (${bandLabel}), driven primarily by ${prominent} (PM2.5 at ${pm25} µg/m³). For your household with ${householdDescriptor}, prioritize essential errands during the cleanest window (${cleanLabel}) and seal indoors ahead of the ${peakLabel} smog peak.`;

  const aqiInterpretation = `Today's dominant pollutant is ${prominent} (PM2.5: ${pm25} µg/m³, PM10: ${pm10} µg/m³), placing air quality in the ${bandLabel} band (${bandMeta.range}). ${
    profile.hasPurifier
      ? 'Because your home has a HEPA air purifier, creating a sealed clean-air zone in the bedroom overnight will dramatically lower cumulative lung exposure.'
      : 'Without a mechanical air purifier, preventing indoor smoke sources (cooking fumes, incense, dry sweeping) and sealing window gaps during peak smog delivers the highest immediate protection.'
  }`;

  const morningAction =
    profile.commuteMode === 'car_cab'
      ? `For your ${profile.commuteKmPerDay} km morning car/cab commute, keep cabin AC on recirculation mode rather than fresh-air intake, or switch to Metro/carpool where feasible. ${
          needsN95
            ? 'Wear a well-fitted N95/FFP2 mask for outdoor walks, parking, and school drop-offs.'
            : 'Keep outdoor exertion light until mid-day dispersion improves.'
        }`
      : profile.commuteMode === 'two_wheeler'
        ? `Riding ${profile.commuteKmPerDay} km in open morning traffic exposes you directly to tailpipe ${prominent}. ${
            needsN95
              ? 'Wear a snug N95/FFP2 respirator under your helmet and consider public transit if smog thickens.'
              : 'Use a protective mask along high-traffic stretches and avoid idling behind heavy diesel vehicles.'
          }`
        : `Keep morning outdoor routines (${profile.outdoorRoutine}) shorter and lower-intensity${
            needsN95 ? ', wearing a fitted N95/FFP2 mask whenever stepping outside' : ''
          }. Shift intense cardio indoors while morning inversion traps particulates near ground level.`;

  const afternoonAction =
    cleanNaqi <= 150
      ? `Use today's cleanest 2-hour window (${cleanLabel}, avg NAQI ${cleanNaqi}) for 15–20 minutes of cross-ventilation to flush stale indoor CO₂, and bundle 2–3 local errands into one trip.`
      : `Even during today's cleanest window (${cleanLabel}, avg NAQI ${cleanNaqi}), keep window opening brief (5–10 minutes) for fresh air exchange and combine any unavoidable neighborhood errands into a single trip.`;

  const eveningAction = `${peakLabel} is forecast as today's peak smog window (avg NAQI ${peakNaqi}). ${
    profile.hasYoungChildren
      ? "Shift children's evening play indoors before 5 PM and close balcony doors early."
      : profile.hasSeniors
        ? 'Replace the evening park walk with gentle indoor mobility exercises and keep windows sealed.'
        : 'Move evening outdoor workouts or sports practice indoors to avoid multiplying inhaled PM2.5 during heavy breathing.'
  } ${
    profile.hasPurifier
      ? 'Run your HEPA purifier on High in the bedroom 45 minutes before bedtime with doors closed, then switch to Auto/Sleep overnight.'
      : 'Prep the bedroom early by placing a damp cotton cloth or draft-stopper under the door gap and keeping the room strictly smoke-free overnight.'
  }`;

  const indoorHacks: IndoorHack[] = profile.hasPurifier
    ? [
        {
          title: 'Sync HEPA Purifier Speed to Peak Smog Hours',
          steps: `Place your HEPA purifier in the main bedroom at least 1 foot away from walls or curtains. Close windows before ${peakLabel}, run High speed for 45 minutes before sleep, then leave on Auto/Sleep overnight.`,
          costTier: 'Purifier-Owner',
          directImpact: 'Cuts overnight bedroom PM2.5 exposure by 60–80% during 7–8 recovery hours.',
        },
        {
          title: 'Weekly Pre-Filter Cleaning & Seal Check',
          steps: 'Vacuum or gently brush the washable outer mesh pre-filter every Sunday (never wash the paper HEPA cartridge) and confirm the unit seals well inside a single closed room.',
          costTier: 'Purifier-Owner',
          directImpact: 'Maintains rated Clean Air Delivery Rate (CADR) and extends HEPA filter life.',
        },
        {
          title: 'Exhaust Fan + Lid-Covered Cooking for Indian Tadka',
          steps: 'Switch on the kitchen chimney/exhaust 2 minutes before heating oil, keep lids on pans during tadka or frying, and close the kitchen door toward living spaces.',
          costTier: 'Free',
          directImpact: 'Stops indoor cooking PM2.5 spikes (150–400 µg/m³) from overwhelming your HEPA unit.',
        },
        {
          title: 'Wet Mopping Instead of Dry Sweeping (Jhadu)',
          steps: 'Use a damp mop or microfiber cloth daily instead of dry brooming, and leave outdoor footwear near the main entrance.',
          costTier: 'Free',
          directImpact: 'Prevents settled coarse dust (PM10) and fine soot (PM2.5) from resuspending into breathing air.',
        },
      ]
    : [
        {
          title: 'Wet Mopping Instead of Dry Sweeping (Jhadu)',
          steps: 'Switch morning floor cleaning from dry sweeping to damp mopping and wipe window sills with a wet cloth so settled winter dust is trapped instead of stirred back into the air.',
          costTier: 'Free',
          directImpact: 'Immediately lowers resuspended indoor PM10 and PM2.5 at child and seated breathing heights.',
        },
        {
          title: 'Control Kitchen Smoke During Tadka & Frying',
          steps:
            profile.cookingSetup === 'lpg_no_exhaust'
              ? 'Since your kitchen lacks an exhaust fan, crack the nearest kitchen window while cooking, keep lids on pans during tadka, and close the kitchen door so fumes do not drift into bedrooms.'
              : 'Turn on the kitchen exhaust fan before heating oil, keep lids over pans during tadka/frying, and leave the exhaust running for 10 minutes after turning off the stove.',
          costTier: 'Free',
          directImpact: 'Eliminates one of the largest indoor PM2.5 spikes inside closed winter Indian homes.',
        },
        {
          title: 'Seal Window & Door Gaps Ahead of Peak Smog',
          steps: `Close windows before ${peakLabel} and place rolled damp cotton towels or inexpensive foam draft-stoppers along balcony door gaps and loose window frames.`,
          costTier: 'Low-Cost',
          directImpact: 'Reduces outdoor winter smog infiltration into sleeping areas by roughly 30–40%.',
        },
        {
          title: 'Zero Indoor Combustion (Skip Agarbatti, Dhoop & Coils)',
          steps: 'Avoid burning incense sticks, dhoop, scented candles, or mosquito coils in closed rooms; use window nets or liquid vaporizers instead. Note: indoor plants add comfort but cannot replace filtration during severe smog.',
          costTier: 'Free',
          directImpact: 'Prevents concentrated ultrafine smoke from stacking on top of high outdoor AQI.',
        },
      ];

  const sustainableAlternatives: SustainableAlternative[] = [
    {
      currentHabit: `Solo ${profile.commuteKmPerDay} km daily commute via ${profile.commuteMode === 'two_wheeler' ? 'two-wheeler' : 'private car/cab'}`,
      sustainableSwap: 'Shift 3 days/week to Metro, AC Bus, or verified office carpool',
      personalBenefit: 'Lower cabin/roadside NO₂ and PM2.5 inhalation during congested peak hours',
      communityImpact: `Saves ~${(2.4 * Math.max(0.5, profile.commuteKmPerDay / 18)).toFixed(1)} kg CO₂ and tailpipe NOₓ/PM per commute day`,
      explanation:
        'Replacing solo motorized trips on busy Indian arterial roads directly reduces street-level exhaust concentrations where pedestrians, school buses, and cyclists breathe.',
    },
    {
      currentHabit: 'Multiple short evening drives for groceries and neighborhood errands',
      sustainableSwap: `Bundle 2–3 local errands into one trip during today's cleanest window (${cleanLabel})`,
      personalBenefit: `Avoids stepping out during the ${peakLabel} smog spike (avg NAQI ${peakNaqi})`,
      communityImpact: 'Avoids ~1.1 kg CO₂ and cold-start particulate emissions each day',
      explanation:
        'Cold vehicle engines emit disproportionately high unburnt hydrocarbons and particulates in the first 3 km; combining trips during afternoon dispersion lowers both exposure and neighborhood haze.',
    },
    {
      currentHabit: 'Evening incense/dhoop and uncovered high-heat cooking in closed winter rooms',
      sustainableSwap: 'Covered-pan cooking with exhaust + smoke-free evening indoor routine',
      personalBenefit: 'Cuts peak evening indoor PM2.5 buildup by an estimated 20–35%',
      communityImpact: 'Reduces local residential combustion plumes venting into adjacent flats',
      explanation:
        'When outdoor winter inversion already traps pollutants, indoor combustion has nowhere to disperse quickly, making source elimination the fastest way to protect family lungs.',
    },
  ];

  return {
    summary,
    aqiInterpretation,
    routine: {
      morning: {
        verdict: morningVerdict,
        action: morningAction,
        whyItMatters: `Cool morning temperatures trap ${prominent} close to ground level; adjusting commute mode and mask grade directly reduces peak morning lung dose.`,
        tailoredFor: profile.hasYoungChildren
          ? 'Child Safety · School Drop & Commute'
          : 'Commute · N95 Protection',
      },
      afternoon: {
        verdict: afternoonVerdict,
        action: afternoonAction,
        whyItMatters: `Afternoon solar warming improves vertical mixing, making ${cleanLabel} (avg NAQI ${cleanNaqi}) the safest window for brief cross-ventilation and errands.`,
        tailoredFor: 'Home Ventilation · Errand Bundling',
      },
      evening: {
        verdict: eveningVerdict,
        action: eveningAction,
        whyItMatters: `Evening wind drop drives smog toward ${peakNaqi} NAQI during ${peakLabel}; shifting exertion indoors prevents heavy breathing of concentrated particulates.`,
        tailoredFor: profile.hasSeniors
          ? 'Senior Care · Overnight Recovery'
          : profile.hasYoungChildren
            ? 'Kids Evening Play · Bedroom Prep'
            : 'Evening Activity · Clean Sleep Zone',
      },
    },
    indoorHacks,
    sustainableAlternatives,
    disclaimer:
      'Informational air-quality guidance only; consult a physician for medical or respiratory conditions.',
  };
}

export function buildFallbackImpactExplanation(params: {
  snapshot: LiveAqiSnapshot;
  profile: HouseholdProfile;
  selectedSwitches: string[];
  estimatedExposureReductionPct: number;
  dailyCo2SavedKg: number;
  dailyNoxPmSavedG: number;
  language: Language;
}): string {
  const {
    snapshot,
    profile,
    selectedSwitches,
    estimatedExposureReductionPct,
    dailyCo2SavedKg,
    dailyNoxPmSavedG,
    language,
  } = params;

  const city = snapshot.location?.name || 'your city';
  const naqi = snapshot.cpcbNaqi ?? 0;
  const pm25 = snapshot.pollutants?.pm2_5 ?? 0;
  const cleanWin = snapshot.cleanestWindow?.label || 'mid-afternoon';
  const peakWin = snapshot.peakSmogWindow?.label || 'late evening';
  const count = selectedSwitches.length;

  if (language === 'hi') {
    return `${city} में आज के लाइव CPCB NAQI ${naqi} (PM2.5: ${pm25} µg/m³) के दौरान आपके चुने हुए ${count} बदलाव दो तरफा लाभ देते हैं: पीक स्मॉग (${peakWin}) में बाहरी और घरेलू धुएं से बचकर तथा स्वच्छ समय (${cleanWin}) का उपयोग करके आपके परिवार के व्यक्तिगत PM2.5 संपर्क में लगभग ${estimatedExposureReductionPct}% की शैक्षिक अनुमानित कमी आती है। साथ ही कम वाहन और दहन उत्सर्जन से आपके मोहल्ले में प्रतिदिन लगभग ${dailyCo2SavedKg} किग्रा CO₂ और ${dailyNoxPmSavedG} ग्राम NOₓ/PM का भार कम होता है।`;
  }

  return `With ${city} currently at CPCB NAQI ${naqi} (PM2.5 ${pm25} µg/m³), combining your ${count} selected daily switches protects your household (${profile.householdSummary}) on two fronts: avoiding peak-hour breathing exposure during ${peakWin} while using ${cleanWin} for essential trips yields an educational estimate of ${estimatedExposureReductionPct}% less inhaled PM2.5. At the same time, cutting solo tailpipe and indoor combustion emissions avoids roughly ${dailyCo2SavedKg} kg of CO₂ and ${dailyNoxPmSavedG} g of local NOₓ/PM every day across your neighborhood.`;
}

export function buildFallbackChatReply(
  question: string,
  snapshot: LiveAqiSnapshot,
  profile: HouseholdProfile,
  language: Language,
): string {
  const q = question.toLowerCase();
  const city = snapshot.location?.name || 'your city';
  const naqi = snapshot.cpcbNaqi ?? 0;
  const pm25 = snapshot.pollutants?.pm2_5 ?? 0;
  const bandMeta = CPCB_BAND_META[snapshot.band ?? 'moderate'];
  const cleanWin = snapshot.cleanestWindow?.label || '2 PM – 4 PM IST';
  const cleanNaqi = snapshot.cleanestWindow?.avgNaqi ?? naqi;
  const peakWin = snapshot.peakSmogWindow?.label || '8 PM – 10 PM IST';
  const peakNaqi = snapshot.peakSmogWindow?.avgNaqi ?? naqi;

  const isWindowQ = /window|ventilat|open|खिड़की|खिड़कियाँ|हवा/.test(q);
  const isChildOrPlayQ = /child|kid|play|5 pm|school|park|बच्च|खेल|स्कूल/.test(q);
  const isBedroomOrCheapQ = /bedroom|cheap|clean|purifier|sleep|night|बेडरूम|किफायती|प्यूरीफायर|रात/.test(q);
  const isMaskOrCommuteQ = /mask|n95|commute|office|jog|run|walk|exercise|मास्क|यात्रा|टहल|दौड़|व्यायाम/.test(q);

  if (language === 'hi') {
    if (isWindowQ) {
      return `${city} में अभी CPCB NAQI ${naqi} (${bandMeta.labelHi}, PM2.5: ${pm25} µg/m³) है। ${
        naqi <= 100
          ? 'अभी हवा सुरक्षित स्तर पर है, इसलिए आप 20–30 मिनट के लिए क्रॉस-वेंटिलेशन हेतु खिड़कियाँ खोल सकते हैं।'
          : `अभी खिड़कियाँ बंद रखना बेहतर है। ताजी हवा के लिए आज के सबसे स्वच्छ समय (${cleanWin}, औसत NAQI ${cleanNaqi}) में केवल 10–15 मिनट खिड़कियाँ खोलें और पीक स्मॉग (${peakWin}) से पहले उन्हें फिर सील कर दें।`
      }`;
    }

    if (isChildOrPlayQ) {
      return `${city} में लाइव CPCB NAQI ${naqi} है और शाम के पीक स्मॉग (${peakWin}) में यह लगभग ${peakNaqi} तक जा सकता है। ${
        naqi > 150 || peakNaqi > 180
          ? 'शाम 5 बजे के बाद बच्चों के लिए बाहर सक्रिय खेलना सुरक्षित नहीं है क्योंकि दौड़ने से फेफड़ों में 3–5 गुना अधिक PM2.5 जाता है। आज खेल को घर के अंदर शिफ्ट करें और बाहरी काम केवल सबसे स्वच्छ समय (' +
            cleanWin +
            ') तक सीमित रखें।'
          : 'हल्की बाहरी गतिविधि कम समय के लिए की जा सकती है, लेकिन पीक स्मॉग (' +
            peakWin +
            ') शुरू होने से पहले घर के अंदर आ जाएं।'
      }`;
    }

    if (isBedroomOrCheapQ) {
      return profile.hasPurifier
        ? `आपके पास HEPA प्यूरीफायर है: आज रात पीक स्मॉग (${peakWin}, NAQI ${peakNaqi}) से पहले बेडरूम की खिड़कियाँ बंद करें, सोने से 45 मिनट पहले प्यूरीफायर हाई मोड पर चलाएं और दरवाजा बंद रखकर रात में स्लीप मोड रखें।`
        : `प्यूरीफायर के बिना आज रात ${city} (NAQI ${naqi}) में बेडरूम की हवा साफ रखने के सबसे किफायती तरीके:\n• सोने से पहले फर्श पर सूखी झाड़ू के बजाय गीला पोंछा लगाएं।\n• दरवाजे के नीचे के गैप पर गीला सूती तौलिया (ड्राफ्ट-स्टॉपर) रखें।\n• कमरे में अगरबत्ती, धूप या मच्छर कॉइल बिल्कुल न जलाएं और रसोई का धुआं बेडरूम में न आने दें।`;
    }

    if (isMaskOrCommuteQ) {
      return `${city} में वर्तमान CPCB NAQI ${naqi} (PM2.5: ${pm25} µg/m³) है। ${
        naqi > 200
          ? 'बाहर यात्रा या पैदल चलते समय अच्छी तरह फिट होने वाला N95/FFP2 मास्क अनिवार्य रूप से पहनें और भारी बाहरी दौड़/जॉगिंग को इनडोर शिफ्ट करें।'
          : naqi > 100
            ? 'संवेदनशील व्यक्तियों, बच्चों और बुजुर्गों को बाहर N95 मास्क पहनना चाहिए। बाहरी सैर के लिए सबसे स्वच्छ समय (' +
              cleanWin +
              ') चुनें।'
            : 'आज का स्तर अपेक्षाकृत सुरक्षित है, फिर भी मुख्य सड़कों के ट्रैफिक से दूर पार्क में हल्का व्यायाम करें।'
      }`;
    }

    return `${city} में अभी लाइव CPCB NAQI ${naqi} (${bandMeta.labelHi}) और PM2.5 ${pm25} µg/m³ है। आज का सबसे स्वच्छ समय ${cleanWin} (औसत NAQI ${cleanNaqi}) और पीक स्मॉग समय ${peakWin} (औसत NAQI ${peakNaqi}) है। ${
      naqi > 200
        ? 'पीक घंटों में बाहर से बचें, बाहर जाने पर N95 मास्क पहनें और घर के अंदर गीला पोंछा व किचन एग्जॉस्ट का उपयोग करें।'
        : 'जरूरी बाहरी काम सबसे स्वच्छ समय में समेटें और शाम को खिड़कियाँ बंद रखें।'
    } (यह केवल सामान्य वायु-गुणवत्ता मार्गदर्शन है; चिकित्सकीय सलाह के लिए डॉक्टर से मिलें।)`;
  }

  // English intent-aware grounded reply
  if (isWindowQ) {
    return `${city} is currently at CPCB NAQI ${naqi} (${bandMeta.labelEn}, PM2.5 ${pm25} µg/m³). ${
      naqi <= 100
        ? 'Air quality is favorable right now, so you can safely open opposite windows for 20–30 minutes of cross-ventilation.'
        : `It is best to keep windows closed right now. Save brief cross-ventilation (10–15 minutes) for today's cleanest 2-hour window (${cleanWin}, avg NAQI ${cleanNaqi}) and seal up well ahead of the ${peakWin} peak.`
    }`;
  }

  if (isChildOrPlayQ) {
    return `Live data for ${city} shows CPCB NAQI ${naqi} (PM2.5 ${pm25} µg/m³), rising toward ${peakNaqi} during the ${peakWin} peak smog window. ${
      naqi > 150 || peakNaqi > 180
        ? `It is safer to shift active outdoor play indoors at 5 PM today — active running increases a child's inhaled PM2.5 dose by 3–5×. If brief outdoor time is needed, stick strictly to the cleanest window (${cleanWin}).`
        : `Short, low-intensity outdoor play is reasonable right now, provided you wrap up before ${peakWin} when evening inversion builds.`
    }`;
  }

  if (isBedroomOrCheapQ) {
    return profile.hasPurifier
      ? `Since you have a HEPA air purifier in ${city} (live NAQI ${naqi}): close bedroom windows before ${peakWin}, run the purifier on High for 45 minutes prior to sleep with the door closed, and switch to Auto/Sleep overnight. Also keep cooking fumes and incense completely out of the sleeping zone.`
      : `Cheapest effective ways to clean bedroom air tonight in ${city} (NAQI ${naqi}, PM2.5 ${pm25} µg/m³) without a purifier:\n• Damp-mop the bedroom floor instead of dry sweeping so settled dust stays trapped.\n• Place a rolled damp cotton towel along the bottom door gap before ${peakWin}.\n• Avoid agarbatti, dhoop, candles, or mosquito coils indoors and keep the kitchen door closed while cooking.`;
  }

  if (isMaskOrCommuteQ) {
    return `With ${city} at live CPCB NAQI ${naqi} (PM2.5 ${pm25} µg/m³), ${
      naqi > 200
        ? `wear a well-fitted N95/FFP2 mask for all outdoor errands or transit, keep car AC on recirculation mode, and move vigorous outdoor workouts indoors until conditions drop below 150.`
        : naqi > 100
          ? `sensitive groups, children, and seniors should wear an N95 mask outdoors and schedule essential walks during today's cleanest window (${cleanWin}, avg NAQI ${cleanNaqi}).`
          : `outdoor walks and commutes are generally safe today — just avoid lingering beside idling traffic during ${peakWin}.`
    }`;
  }

  return `${city} currently reads CPCB NAQI ${naqi} (${bandMeta.labelEn}) with PM2.5 at ${pm25} µg/m³ and ${snapshot.prominentPollutant} as the prominent pollutant. Today's cleanest 2-hour window is ${cleanWin} (avg NAQI ${cleanNaqi}) and peak smog is forecast for ${peakWin} (avg NAQI ${peakNaqi}). ${
    naqi > 200
      ? 'Keep vulnerable family members indoors during peak hours, wear an N95 mask outdoors, and run kitchen exhaust with wet mopping indoors.'
      : 'Bundle outdoor errands into the cleanest window and seal windows before evening inversion sets in.'
  } (Informational guidance only; consult a physician for medical or respiratory symptoms.)`;
}
