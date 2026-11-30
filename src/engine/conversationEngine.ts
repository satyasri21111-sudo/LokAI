import type {
  AnnualIncomeBracket,
  ChatTurnRequest,
  ChatTurnResponse,
  CitizenProfile,
  ConversationSession,
  PendingQuestionKey,
  QuickReply,
  SchemeCategory,
  SpokenLanguageCode,
  UiActionTrigger,
} from '../types/lokai';
import {
  ALL_SCHEMES,
  getRelevantMatches,
  matchSchemesForProfile,
} from './eligibilityEngine';
import {
  getSpokenAskCorrection,
  getSpokenCorrectionUpdated,
  getSpokenFollowUpQuestion,
  getSpokenMatchesSummary,
  getSpokenOpenChecklistAnnouncement,
  getSpokenOpenGuideAnnouncement,
  getSpokenPrivacyWarning,
  getSpokenProfileConfirmation,
  getSpokenUnclearInput,
} from '../utils/spokenTranslations';

const INDIAN_STATES: { canonical: string; aliases: string[] }[] = [
  {
    canonical: 'Andhra Pradesh',
    aliases: [
      'andhra pradesh',
      'andhra',
      'ap ',
      ' ap',
      'vijayawada',
      'visakhapatnam',
      'vizag',
      'guntur',
      'tirupati',
      'kurnool',
      'nellore',
      'kakinada',
      'kadapa',
      'anantapur',
      'ఆంధ్రప్రదేశ్',
      'आंध्र प्रदेश',
    ],
  },
  {
    canonical: 'Telangana',
    aliases: [
      'telangana',
      'hyderabad',
      'warangal',
      'nizamabad',
      'karimnagar',
      'తెలంగాణ',
    ],
  },
  {
    canonical: 'Tamil Nadu',
    aliases: [
      'tamil nadu',
      'tamilnadu',
      'chennai',
      'madurai',
      'coimbatore',
      'salem',
      'தமிழ்நாடு',
    ],
  },
  {
    canonical: 'Maharashtra',
    aliases: [
      'maharashtra',
      'mumbai',
      'pune',
      'nagpur',
      'nashik',
      'aurangabad',
      'महाराष्ट्र',
    ],
  },
  {
    canonical: 'Karnataka',
    aliases: ['karnataka', 'bengaluru', 'bangalore', 'mysuru', 'hubli'],
  },
  {
    canonical: 'Kerala',
    aliases: ['kerala', 'kochi', 'thiruvananthapuram', 'kozhikode'],
  },
  {
    canonical: 'Uttar Pradesh',
    aliases: [
      'uttar pradesh',
      'lucknow',
      'varanasi',
      'kanpur',
      'agra',
      'prayagraj',
      'उत्तर प्रदेश',
    ],
  },
  {
    canonical: 'Bihar',
    aliases: ['bihar', 'patna', 'gaya', 'muzaffarpur', 'बिहार'],
  },
  {
    canonical: 'Rajasthan',
    aliases: ['rajasthan', 'jaipur', 'jodhpur', 'udaipur'],
  },
  { canonical: 'Madhya Pradesh', aliases: ['madhya pradesh', 'bhopal', 'indore'] },
  { canonical: 'West Bengal', aliases: ['west bengal', 'kolkata', 'howrah'] },
  { canonical: 'Gujarat', aliases: ['gujarat', 'ahmedabad', 'surat', 'vadodara'] },
  { canonical: 'Odisha', aliases: ['odisha', 'orissa', 'bhubaneswar', 'cuttack'] },
  { canonical: 'Punjab', aliases: ['punjab', 'amritsar', 'ludhiana'] },
  { canonical: 'Haryana', aliases: ['haryana', 'gurugram', 'faridabad'] },
  { canonical: 'Delhi', aliases: ['delhi', 'new delhi'] },
  { canonical: 'Assam', aliases: ['assam', 'guwahati'] },
  { canonical: 'Jharkhand', aliases: ['jharkhand', 'ranchi'] },
  { canonical: 'Chhattisgarh', aliases: ['chhattisgarh', 'raipur'] },
];

export function createInitialSession(
  language: SpokenLanguageCode = 'en-IN'
): ConversationSession {
  return {
    profile: {
      requestedCategories: [],
      mentionedSchemeIds: [],
    },
    profileConfirmed: false,
    awaitingQuestion: 'none',
    askedQuestions: [],
    selectedLanguage: language,
  };
}

/**
 * Checks whether the user accidentally typed sensitive credentials like a 12-digit
 * Aadhaar number, OTP, password, or bank account number.
 */
function containsSensitiveCredentials(text: string): boolean {
  if (/(?:^|\D)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:\D|$)/.test(text)) return true;
  if (/(?:^|\D)\d{11,16}(?:\D|$)/.test(text)) return true;
  if (
    /\b(otp|password|passcode|pin number|cvv|atm pin)\s*(is|:|=)?\s*\d{4,8}\b/i.test(
      text
    )
  ) {
    return true;
  }
  return false;
}

function parseYesNo(text: string): 'yes' | 'no' | null {
  const lower = text.trim().toLowerCase();
  if (
    /^(yes|yeah|yep|correct|right|true|ok|okay|sure|haan|han|ji|avunu|aama|aam|ho|hoy|undi|hai|irukku|ahe|i have|i do)\b/.test(
      lower
    ) ||
    /(అవును|हाँ|हां|ஆம்|हो|होय)/.test(text) ||
    /\b(yes i have|yes it is|that is correct|correct|avunu|haan hai|aama irukku|ho ahe)\b/.test(
      lower
    )
  ) {
    return 'yes';
  }
  if (
    /^(no|nope|nah|wrong|false|incorrect|nahi|nahin|ledu|kadhu|illai|illa|nahi ahe|i don't|i do not|not)\b/.test(
      lower
    ) ||
    /(కాదు|లేదు|नहीं|இல்லை|नाही)/.test(text) ||
    /\b(no i don't|do not have|don't have|not receiving|nahi hai|ledu|illai)\b/.test(
      lower
    )
  ) {
    return 'no';
  }
  return null;
}

function parseIncomeBracket(text: string): AnnualIncomeBracket | undefined {
  const lower = text.toLowerCase().replace(/,/g, '');

  if (
    /\b(below 1|under 1|less than 1|bpl|very low|no income|zero)\b/.test(lower)
  ) {
    return 'below_1_lakh';
  }
  if (
    /\b(1 to 2\.5|1-2\.5|1 lakh to 2\.5|below 2\.5|under 2\.5|2 lakh|2\.5 lakh)\b/.test(
      lower
    )
  ) {
    return '1_to_2_5_lakh';
  }
  if (
    /\b(2\.5 to 5|2\.5-5|3 lakh|4 lakh|5 lakh|below 5|under 5)\b/.test(lower)
  ) {
    return '2_5_to_5_lakh';
  }
  if (/\b(5 to 8|5-8|6 lakh|7 lakh|8 lakh)\b/.test(lower)) {
    return '5_to_8_lakh';
  }
  if (
    /\b(above 8|over 8|more than 8|9 lakh|10 lakh|12 lakh|15 lakh)\b/.test(lower)
  ) {
    return 'above_8_lakh';
  }
  if (/\b(above 5|over 5|more than 5)\b/.test(lower)) {
    return '5_to_8_lakh';
  }

  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs)\b/);
  if (lakhMatch) {
    const val = parseFloat(lakhMatch[1]);
    if (val < 1) return 'below_1_lakh';
    if (val <= 2.5) return '1_to_2_5_lakh';
    if (val <= 5) return '2_5_to_5_lakh';
    if (val <= 8) return '5_to_8_lakh';
    return 'above_8_lakh';
  }

  const rupeeMatch = lower.match(/(?:rs\.?|₹|inr)?\s*(\d{4,7})\b/);
  if (rupeeMatch) {
    const amount = parseInt(rupeeMatch[1], 10);
    if (amount >= 5000 && amount < 100000) return 'below_1_lakh';
    if (amount >= 100000 && amount <= 250000) return '1_to_2_5_lakh';
    if (amount > 250000 && amount <= 500000) return '2_5_to_5_lakh';
    if (amount > 500000 && amount <= 800000) return '5_to_8_lakh';
    if (amount > 800000) return 'above_8_lakh';
  }

  return undefined;
}

export function formatIncomeLabel(bracket?: AnnualIncomeBracket): string {
  switch (bracket) {
    case 'below_1_lakh':
      return 'Below Rs. 1 lakh/year';
    case '1_to_2_5_lakh':
      return 'Rs. 1 - 2.5 lakh/year';
    case '2_5_to_5_lakh':
      return 'Rs. 2.5 - 5 lakh/year';
    case '5_to_8_lakh':
      return 'Rs. 5 - 8 lakh/year';
    case 'above_8_lakh':
      return 'Above Rs. 8 lakh/year';
    default:
      return 'Not provided';
  }
}

interface ExtractionDelta {
  updatedFields: string[];
  isCorrection: boolean;
  wantsGuide: boolean;
  wantsChecklist: boolean;
  wantsWhatsApp: boolean;
  wantsNextStepOnly: boolean;
}

function extractEntitiesFromMessage(
  text: string,
  profile: CitizenProfile,
  awaitingQuestion: PendingQuestionKey
): ExtractionDelta {
  const lower = text.toLowerCase();
  const padded = ` ${lower} `;
  const updatedFields: string[] = [];

  const isCorrection =
    /\b(change|update|correct|actually|not \d+|instead|wrong|edit)\b/.test(lower) ||
    (lower.startsWith('no,') && /\d+/.test(lower));

  // Extract State
  for (const st of INDIAN_STATES) {
    if (st.aliases.some((alias) => padded.includes(alias) || text.includes(alias))) {
      if (profile.state !== st.canonical) {
        profile.state = st.canonical;
        updatedFields.push(`state (${st.canonical})`);
      }
      break;
    }
  }

  // Extract Age across English, Telglish, Hinglish, Tanglish, Marathi-English & Indic scripts
  const agePatterns = [
    /(?:change|update|correct)\s+(?:my\s+)?age\s+to\s+(\d{1,3})/i,
    /(?:my|mera|meri|en|majhe|mazhe|naa)\s+age\s+(?:is\s+)?(\d{1,3})/i,
    /\bage\s*(?:is|:)?\s*(\d{1,3})\b/i,
    /(\d{1,3})\s*(?:years?|yrs?|yr|saal|vayasu|vaya|varsh|varsha|సంవత్సరాలు|साल|வயது|वर्षे)\b/i,
    /\b(?:i\s+am|nenu|naan|main|mi)\s+(\d{1,3})\b/i,
    /\baged\s+(\d{1,3})\b/i,
  ];
  for (const pattern of agePatterns) {
    const match = text.match(pattern);
    if (match) {
      const parsedAge = parseInt(match[1], 10);
      if (parsedAge >= 1 && parsedAge <= 115) {
        if (profile.age !== parsedAge) {
          profile.age = parsedAge;
          updatedFields.push(`age (${parsedAge})`);
        }
        break;
      }
    }
  }

  // Extract Family Situation & Gender (voluntarily stated)
  if (/(widow|widowed|vidhava|vidhwa|vidhavai|వితంతువు|विधवा|விதவை)/i.test(text)) {
    if (profile.familySituation !== 'widow') {
      profile.familySituation = 'widow';
      profile.gender = 'female';
      updatedFields.push('widow status');
    }
  } else if (
    /(pregnant|pregnancy|maternity|lactating|expectant|newborn|delivery|garbhavati|గర్భిణి|गर्भवती|கர்ப்பிணி)/i.test(
      text
    )
  ) {
    if (profile.familySituation !== 'pregnant_or_lactating') {
      profile.familySituation = 'pregnant_or_lactating';
      profile.gender = 'female';
      updatedFields.push('maternity / pregnant status');
    }
  } else if (
    /(girl child|daughter.*savings|sukanya|beti|adapilla|ఆడపిల్ల|बेटी)/i.test(text)
  ) {
    if (profile.familySituation !== 'girl_child_parent') {
      profile.familySituation = 'girl_child_parent';
      updatedFields.push('girl child parent');
    }
  } else if (
    /(disabled|disability|handicapped|pwd|divyang|bedridden|దివ్యాంగ|दिव्यांग|மாற்றுத்திறனாளி)/i.test(
      text
    )
  ) {
    if (profile.familySituation !== 'pwd') {
      profile.familySituation = 'pwd';
      updatedFields.push('disability category');
    }
  } else if (/\b(single woman|single mother)\b/.test(lower)) {
    if (profile.familySituation !== 'single_woman') {
      profile.familySituation = 'single_woman';
      profile.gender = 'female';
      updatedFields.push('single woman status');
    }
  } else if (
    /\b(senior citizen|elderly|old age|vruddh|vridh|mudhiyor)\b/.test(lower) &&
    !profile.familySituation
  ) {
    profile.familySituation = 'senior_citizen';
    updatedFields.push('senior citizen');
  }

  if (/\b(woman|female|mother|wife|lady|daughter|amma)\b/.test(lower) && !profile.gender) {
    profile.gender = 'female';
  } else if (/\b(man|male|father|husband|son)\b/.test(lower) && !profile.gender) {
    profile.gender = 'male';
  }

  // Extract Occupation across all 5 languages + code-switching
  if (
    /(farmer|farming|agriculture|kisan|raithu|rythu|vivasayi|shetkari|crop|cultivat|రైతు|किसान|விவசாயி|शेतकरी)/i.test(
      text
    )
  ) {
    if (profile.occupation !== 'farmer') {
      profile.occupation = 'farmer';
      updatedFields.push('occupation (farmer)');
    }
  } else if (
    /(student|college|school|university|studying|degree|btech|graduation|intermediate|education|chaduvu|kalvi|shishyavritti|scholarship|విద్యార్థి|छात्र|மாணவர்|विद्यार्थी)/i.test(
      text
    )
  ) {
    if (profile.occupation !== 'student') {
      profile.occupation = 'student';
      updatedFields.push('occupation (student)');
    }
  } else if (
    /(street vendor|hawker|thela|pushcart|roadside shop|svanidhi|వ్యాపారి|ठेले|रेहड़ी)/i.test(
      text
    )
  ) {
    if (profile.occupation !== 'street_vendor') {
      profile.occupation = 'street_vendor';
      updatedFields.push('occupation (street vendor)');
    }
  } else if (
    /(artisan|carpenter|tailor|blacksmith|goldsmith|potter|barber|mason|cobbler|weaver|craftsman|vishwakarma|వడ్రంగి|कारीगर|தச்சர்|कारागीर)/i.test(
      text
    )
  ) {
    if (profile.occupation !== 'artisan') {
      profile.occupation = 'artisan';
      updatedFields.push('occupation (artisan)');
    }
  } else if (
    /\b(daily wage|labour|labor|worker|coolie|construction worker|mazdoor)\b/.test(
      lower
    )
  ) {
    if (profile.occupation !== 'daily_wage') {
      profile.occupation = 'daily_wage';
      updatedFields.push('occupation (daily-wage worker)');
    }
  }

  // Extract Requested Benefit Categories (all 6 categories across 5 languages & mixtures)
  const categoryKeywords: { category: SchemeCategory; regex: RegExp }[] = [
    {
      category: 'pension',
      regex:
        /(pension|old age|widow|bharosa|nsap|atal pension|apy|nivruttivetan|pinchan|పింఛను|पेंशन|ஓய்வூதியம்|पेन्शन)/i,
    },
    {
      category: 'healthcare',
      regex:
        /(health|hospital|medical|doctor|surgery|ayushman|pm-?jay|aarogyasri|arogyasri|vaidya seva|maternity|pregnant|matru vandana|talli bidda|treatment|illness|ఆరోగ్య|स्वास्थ्य|மருத்துவ|आरोग्य)/i,
    },
    {
      category: 'farming',
      regex:
        /(farm|farmer|kisan|pm-?kisan|annadata|sukhibhava|fasal bima|pmfby|crop|agriculture|raithu|rythu|shetkari|vivasayi|వ్యవసాయ|రైతు|खेती|किसान|விவசாய|शेती|शेतकरी)/i,
    },
    {
      category: 'housing',
      regex:
        /(house|housing|home|awas|pmay|kutcha|pucca|illu|ghar|veedu|gharkul|shelter|ఇల్లు|आवास|வீடு|घरकुल)/i,
    },
    {
      category: 'education',
      regex:
        /(scholarship|education|college|school|study|student|nsp|post-?matric|vidya deevena|vasathi deevena|thalliki vandanam|sukanya|tuition|fee|hostel|chaduvu|shishyavritti|chhatravritti|kalvi|స్కాలర్|छात्रवृत्ति|உதவித்தொகை|शिष्यवृत्ती)/i,
    },
    {
      category: 'livelihood',
      regex:
        /(livelihood|gas cylinder|lpg|ujjwala|deepam|vishwakarma|artisan|toolkit|svanidhi|street vendor|hawker|small business|loan|self-?employed|gas|सिलेंडर|उज्ज्वला|विश्वकर्मा|స్వనిధి|దీపం)/i,
    },
  ];

  for (const item of categoryKeywords) {
    if (item.regex.test(text) && !profile.requestedCategories.includes(item.category)) {
      profile.requestedCategories.push(item.category);
      updatedFields.push(`${item.category} schemes`);
    }
  }

  // Extract Specific Mentioned Schemes (all 22 schemes)
  const schemeMentions: { id: string; regex: RegExp; category: SchemeCategory }[] = [
    { id: 'pm-kisan', regex: /\b(pm[\s-]?kisan|kisan samman)\b/i, category: 'farming' },
    { id: 'pmfby', regex: /\b(pmfby|fasal bima|crop insurance)\b/i, category: 'farming' },
    { id: 'ap-annadata-sukhibhava', regex: /\b(annadata|sukhibhava)\b/i, category: 'farming' },
    { id: 'ab-pmjay', regex: /\b(ayushman|pm[\s-]?jay|vaya vandana)\b/i, category: 'healthcare' },
    { id: 'ap-aarogyasri', regex: /\b(aarogyasri|arogyasri|vaidya seva)\b/i, category: 'healthcare' },
    { id: 'pmmvy', regex: /\b(pmmvy|matru vandana)\b/i, category: 'healthcare' },
    { id: 'ap-talli-bidda-express', regex: /\b(talli bidda|thalli bidda)\b/i, category: 'healthcare' },
    { id: 'pmay', regex: /\b(pmay|awas yojana|pm awas)\b/i, category: 'housing' },
    { id: 'ap-ntr-housing', regex: /\b(ntr housing|ap housing|apshcl|pedalandariki illu)\b/i, category: 'housing' },
    { id: 'nsap', regex: /\b(nsap|ignoaps|ignwps|national social assistance)\b/i, category: 'pension' },
    { id: 'apy', regex: /\b(atal pension|apy)\b/i, category: 'pension' },
    { id: 'ap-ntr-bharosa', regex: /\b(ntr bharosa|bharosa pension)\b/i, category: 'pension' },
    { id: 'nsp-scholarships', regex: /\b(nsp|national scholarship)\b/i, category: 'education' },
    { id: 'post-matric-scholarship', regex: /\b(post[\s-]?matric)\b/i, category: 'education' },
    { id: 'ssy', regex: /\b(sukanya|samriddhi|ssy)\b/i, category: 'education' },
    { id: 'ap-vidya-deevena', regex: /\b(vidya deevena|jnanabhumi|fee reimbursement)\b/i, category: 'education' },
    { id: 'ap-vasathi-deevena', regex: /\b(vasathi deevena|hostel fee|mess fee)\b/i, category: 'education' },
    { id: 'ap-thalliki-vandanam', regex: /\b(thalliki vandanam|talliki vandanam|amma vodi)\b/i, category: 'education' },
    { id: 'pmuy', regex: /\b(ujjwala|pmuy)\b/i, category: 'livelihood' },
    { id: 'ap-deepam-2', regex: /\b(deepam|free cylinder|3 cylinders)\b/i, category: 'livelihood' },
    { id: 'pm-vishwakarma', regex: /\b(vishwakarma)\b/i, category: 'livelihood' },
    { id: 'pm-svanidhi', regex: /\b(svanidhi|swanidhi)\b/i, category: 'livelihood' },
  ];

  for (const sm of schemeMentions) {
    if (sm.regex.test(text)) {
      if (!profile.mentionedSchemeIds.includes(sm.id)) {
        profile.mentionedSchemeIds.push(sm.id);
      }
      if (!profile.requestedCategories.includes(sm.category)) {
        profile.requestedCategories.push(sm.category);
      }
    }
  }

  // Extract Income Bracket
  const income = parseIncomeBracket(text);
  if (income) {
    profile.annualIncomeBracket = income;
    updatedFields.push(`income (${formatIncomeLabel(income)})`);
  }

  // Context-aware Yes/No answers to pending questions
  const yn = parseYesNo(text);
  if (awaitingQuestion === 'ask_ration_card' && yn) {
    profile.hasRationCard = yn === 'yes';
    updatedFields.push(`ration card (${yn})`);
  } else if (awaitingQuestion === 'ask_existing_pension' && yn) {
    profile.alreadyReceivingPension = yn === 'yes';
    updatedFields.push(`existing pension (${yn})`);
  } else if (awaitingQuestion === 'ask_land_ownership' && yn) {
    profile.ownsCultivableLand = yn === 'yes';
    updatedFields.push(`land ownership (${yn})`);
  } else if (awaitingQuestion === 'ask_tax_payer' && yn) {
    profile.isIncomeTaxPayer = yn === 'yes';
    updatedFields.push(`income tax status (${yn})`);
  } else if (awaitingQuestion === 'ask_pucca_house' && yn) {
    profile.ownsPuccaHouse = yn === 'yes';
    updatedFields.push(`pucca house (${yn})`);
  } else if (awaitingQuestion === 'ask_aadhaar' && yn) {
    profile.hasAadhaar = yn === 'yes';
    updatedFields.push(`Aadhaar (${yn})`);
  }

  // Explicit inline regional statements about ration card, Aadhaar, land, tax, house
  if (
    /\b(have|got|hold)\s+(a\s+)?(ration|rice)\s+card\b/.test(lower) ||
    /\b(ration|rice)\s+card\s+(undi|hai|irukku|iruku|ahe|aahe)\b/.test(lower)
  ) {
    if (profile.hasRationCard !== true) {
      profile.hasRationCard = true;
      updatedFields.push('ration card (yes)');
    }
  } else if (
    /\b(no|don't have|do not have)\s+(a\s+)?(ration|rice)\s+card\b/.test(lower) ||
    /\b(ration|rice)\s+card\s+(ledu|nahi|nahin|illai|illa)\b/.test(lower)
  ) {
    if (profile.hasRationCard !== false) {
      profile.hasRationCard = false;
      updatedFields.push('ration card (no)');
    }
  }

  if (
    /\b(have|got)\s+(an?\s+)?aadhaar\b/.test(lower) ||
    /\baadhaar\s+(card\s+)?(undi|hai|irukku|ahe)\b/.test(lower)
  ) {
    profile.hasAadhaar = true;
  } else if (
    /\b(no|don't have|do not have)\s+(an?\s+)?aadhaar\b/.test(lower) ||
    /\baadhaar\s+(card\s+)?(ledu|nahi|illai)\b/.test(lower)
  ) {
    profile.hasAadhaar = false;
  }

  if (
    /\b(own|have)\s+(\d+\s*(acres?|hectares?)\s+of\s+)?(cultivable\s+)?(farm\s*)?land\b/.test(
      lower
    ) ||
    /\b(bhoomi|zameen|nilam|jamin)\s+(undi|hai|irukku|ahe)\b/.test(lower)
  ) {
    profile.ownsCultivableLand = true;
  } else if (/\b(no land|landless|tenant farmer|don't own land)\b/.test(lower)) {
    profile.ownsCultivableLand = false;
  }

  if (/\b(don't pay|do not pay|not an?)\s+income\s*tax\b/.test(lower)) {
    profile.isIncomeTaxPayer = false;
  } else if (/\b(i pay|am an?)\s+income\s*tax\b/.test(lower)) {
    profile.isIncomeTaxPayer = true;
  }

  if (/\b(kutcha|no pucca|rented|houseless|homeless)\b/.test(lower)) {
    profile.ownsPuccaHouse = false;
  } else if (/\b(own a pucca house|already have a pucca house)\b/.test(lower)) {
    profile.ownsPuccaHouse = true;
  }

  // Multilingual "how to apply" / "application steps" triggers
  const explicitHowToApply =
    /\b(how (do|can|to) (i )?apply|application (steps?|guide|process)|guide me|walkthrough|open guide|ela apply|apply ela|kaise apply|apply kaise|eppadi (submit|apply)|apply eppadi|kasa karaycha|kase apply|arj kasa)\b/.test(
      lower
    );

  const wantsWhatsApp =
    /\b(whatsapp|send.*checklist|share.*checklist|document checklist|checklist)\b/.test(
      lower
    );
  const wantsChecklist =
    wantsWhatsApp ||
    /\b(what documents|required documents|documents needed|kagazat|patralu|avanangal|kagadpatre)\b/.test(
      lower
    );

  const wantsNextStepOnly = /\b(next enti|next step|aage kya|adutha enna|pudhe kay)\b/.test(
    lower
  );

  return {
    updatedFields,
    isCorrection,
    wantsGuide: explicitHowToApply,
    wantsChecklist,
    wantsWhatsApp,
    wantsNextStepOnly,
  };
}

function summarizeProfileInEnglish(profile: CitizenProfile): string {
  const parts: string[] = [];
  if (typeof profile.age === 'number') parts.push(`are ${profile.age} years old`);
  if (profile.state) parts.push(`live in ${profile.state}`);
  if (profile.familySituation === 'widow')
    parts.push('are applying under the widow category');
  else if (profile.familySituation === 'pregnant_or_lactating')
    parts.push('are asking about maternity and mother-child benefits');
  else if (profile.familySituation === 'pwd')
    parts.push('are applying under disability support');
  else if (profile.occupation === 'farmer') parts.push('are a farmer');
  else if (profile.occupation === 'student') parts.push('are a student');
  else if (profile.occupation === 'artisan') parts.push('work as a traditional artisan');
  else if (profile.occupation === 'street_vendor')
    parts.push('work as a street vendor');
  else if (profile.occupation === 'daily_wage')
    parts.push('work as a daily-wage worker');

  if (profile.requestedCategories.length > 0) {
    const catLabels = profile.requestedCategories.map((c) => {
      if (c === 'healthcare') return 'healthcare';
      if (c === 'farming') return 'farmer';
      if (c === 'education') return 'scholarship and education';
      if (c === 'livelihood') return 'livelihood and family support';
      return c;
    });
    parts.push(`are asking about ${catLabels.join(' and ')} benefits`);
  }

  if (parts.length === 0) return '';
  if (parts.length === 1) return `I understood that you ${parts[0]}.`;
  const last = parts.pop();
  return `I understood that you ${parts.join(', ')}, and ${last}.`;
}

function getNextQuestion(
  profile: CitizenProfile,
  asked: PendingQuestionKey[]
): {
  key: PendingQuestionKey;
  prompt: string;
  quickReplies: QuickReply[];
} | null {
  const cats = profile.requestedCategories;
  const primaryCat = cats[0];

  if (!profile.state && !asked.includes('ask_state')) {
    return {
      key: 'ask_state',
      prompt:
        'Which state do you live in? This helps me check both Central and State schemes for you.',
      quickReplies: [
        { label: 'Andhra Pradesh', value: 'I live in Andhra Pradesh' },
        { label: 'Telangana', value: 'I live in Telangana' },
        { label: 'Tamil Nadu', value: 'I live in Tamil Nadu' },
        { label: 'Maharashtra', value: 'I live in Maharashtra' },
      ],
    };
  }

  if (primaryCat === 'farming' || profile.occupation === 'farmer') {
    if (
      profile.ownsCultivableLand === undefined &&
      !asked.includes('ask_land_ownership')
    ) {
      return {
        key: 'ask_land_ownership',
        prompt:
          'Does your farmer family own cultivable land in official state land records?',
        quickReplies: [
          { label: 'Yes, we own land', value: 'Yes', variant: 'yes' },
          { label: 'No / Tenant farmer', value: 'No', variant: 'no' },
        ],
      };
    }
    if (profile.isIncomeTaxPayer === undefined && !asked.includes('ask_tax_payer')) {
      return {
        key: 'ask_tax_payer',
        prompt:
          'Did any member of your farmer family pay income tax in the last assessment year?',
        quickReplies: [
          { label: 'No', value: 'No', variant: 'yes' },
          { label: 'Yes', value: 'Yes', variant: 'no' },
        ],
      };
    }
    return null;
  }

  if (primaryCat === 'education' || profile.occupation === 'student') {
    if (!profile.annualIncomeBracket && !asked.includes('ask_income')) {
      return {
        key: 'ask_income',
        prompt:
          'What is your approximate annual family income? This helps check Central NSP, Post-Matric, and State scholarship limits.',
        quickReplies: [
          { label: 'Below Rs. 1 lakh', value: 'Below 1 lakh' },
          { label: 'Rs. 1 - 2.5 lakh', value: '1 to 2.5 lakh' },
          { label: 'Rs. 2.5 - 5 lakh', value: '2.5 to 5 lakh' },
          { label: 'Rs. 5 - 8 lakh', value: '5 to 8 lakh' },
        ],
      };
    }
    if (profile.hasAadhaar === undefined && !asked.includes('ask_aadhaar')) {
      return {
        key: 'ask_aadhaar',
        prompt:
          'Do you have a student Aadhaar card for scholarship registration? Please answer Yes or No only.',
        quickReplies: [
          { label: 'Yes', value: 'Yes', variant: 'yes' },
          { label: 'No', value: 'No', variant: 'no' },
        ],
      };
    }
    return null;
  }

  if (primaryCat === 'housing') {
    if (profile.ownsPuccaHouse === undefined && !asked.includes('ask_pucca_house')) {
      return {
        key: 'ask_pucca_house',
        prompt: 'Does your family already own a pucca house anywhere in India?',
        quickReplies: [
          { label: 'No pucca house', value: 'No', variant: 'yes' },
          { label: 'Yes, we own one', value: 'Yes', variant: 'no' },
        ],
      };
    }
    if (!profile.annualIncomeBracket && !asked.includes('ask_income')) {
      return {
        key: 'ask_income',
        prompt: 'What is your approximate annual family income?',
        quickReplies: [
          { label: 'Below Rs. 1 lakh', value: 'Below 1 lakh' },
          { label: 'Rs. 1 - 2.5 lakh', value: '1 to 2.5 lakh' },
          { label: 'Rs. 2.5 - 5 lakh', value: '2.5 to 5 lakh' },
          { label: 'Above Rs. 5 lakh', value: 'Above 5 lakh' },
        ],
      };
    }
    return null;
  }

  if (profile.hasRationCard === undefined && !asked.includes('ask_ration_card')) {
    const cardName =
      profile.state === 'Andhra Pradesh'
        ? 'ration card (AP Rice Card)'
        : 'ration card';
    return {
      key: 'ask_ration_card',
      prompt: `Do you have a ${cardName}?`,
      quickReplies: [
        { label: 'Yes', value: 'Yes', variant: 'yes' },
        { label: 'No', value: 'No', variant: 'no' },
      ],
    };
  }

  if (!profile.annualIncomeBracket && !asked.includes('ask_income')) {
    return {
      key: 'ask_income',
      prompt: 'What is your approximate annual family income?',
      quickReplies: [
        { label: 'Below Rs. 1 lakh', value: 'Below 1 lakh' },
        { label: 'Rs. 1 - 2.5 lakh', value: '1 to 2.5 lakh' },
        { label: 'Rs. 2.5 - 5 lakh', value: '2.5 to 5 lakh' },
        { label: 'Above Rs. 5 lakh', value: 'Above 5 lakh' },
      ],
    };
  }

  if (
    cats.includes('pension') &&
    profile.alreadyReceivingPension === undefined &&
    !asked.includes('ask_existing_pension')
  ) {
    return {
      key: 'ask_existing_pension',
      prompt: 'Do you already receive any government pension?',
      quickReplies: [
        { label: 'No', value: 'No', variant: 'yes' },
        { label: 'Yes', value: 'Yes', variant: 'no' },
      ],
    };
  }

  return null;
}

export function runDeterministicConversationTurn(
  request: ChatTurnRequest
): ChatTurnResponse {
  const rawMessage = request.message.trim();
  const lang: SpokenLanguageCode = request.language;

  const session: ConversationSession = {
    ...request.session,
    selectedLanguage: lang, // Never unexpectedly switch the user's selected language
    profile: {
      ...request.session.profile,
      requestedCategories: [...request.session.profile.requestedCategories],
      mentionedSchemeIds: [...request.session.profile.mentionedSchemeIds],
    },
    askedQuestions: [...request.session.askedQuestions],
  };

  // 1. Privacy Guardrail: block accidental sensitive numbers
  if (containsSensitiveCredentials(rawMessage)) {
    const matches = getRelevantMatches(session.profile);
    return {
      reply:
        'For your safety, please do not share full Aadhaar numbers, OTPs, passwords, or bank account numbers here. LokAI never needs private identity numbers to check eligibility. Tell me your age, state, or what scheme you need instead.',
      spokenReply: getSpokenPrivacyWarning(lang),
      session,
      matches,
      quickReplies: [
        { label: 'I need a pension', value: 'I need a pension.' },
        { label: 'Farmer schemes', value: 'I want to know about farmer schemes.' },
      ],
      requiresConfirmation: false,
      privacyWarning: true,
      selectedLanguage: lang,
      mode: 'demo',
    };
  }

  const yn = parseYesNo(rawMessage);
  const previousAwaiting = session.awaitingQuestion;

  // 2. If user clicked/said NO to profile confirmation without giving new numbers
  if (
    previousAwaiting === 'confirm_profile' &&
    yn === 'no' &&
    !/\d+/.test(rawMessage)
  ) {
    session.awaitingQuestion = 'ask_correction_field';
    const matches = getRelevantMatches(session.profile);
    return {
      reply:
        'No problem. Which detail would you like me to correct? For example, you can say "Change my age to 60" or "I live in Telangana".',
      spokenReply: getSpokenAskCorrection(lang),
      session,
      matches,
      quickReplies: [
        { label: 'Change my age to 60', value: 'No, my age is 60.' },
        { label: 'Change state to Telangana', value: 'I live in Telangana.' },
      ],
      requiresConfirmation: false,
      selectedLanguage: lang,
      mode: 'demo',
    };
  }

  // 3. Extract entities & intents across English, Telglish, Hinglish, Tanglish, Marathi-English
  const delta = extractEntitiesFromMessage(
    rawMessage,
    session.profile,
    previousAwaiting
  );

  const currentMatches = getRelevantMatches(session.profile);
  const topMatch = currentMatches[0] ?? matchSchemesForProfile(session.profile)[0];
  if (topMatch) {
    session.activeSchemeId =
      session.profile.mentionedSchemeIds[0] ??
      session.activeSchemeId ??
      topMatch.scheme.id;
  }

  if (
    topMatch &&
    session.profile.requestedCategories.length > 0 &&
    !session.profile.requestedCategories.includes(
      ALL_SCHEMES.find((s) => s.id === session.activeSchemeId)?.category ?? 'pension'
    )
  ) {
    session.activeSchemeId = topMatch.scheme.id;
  }

  // 4. Direct Action Trigger: How to Apply / Application Steps
  if (delta.wantsGuide) {
    const targetId = session.activeSchemeId ?? topMatch?.scheme.id ?? 'ap-ntr-bharosa';
    const targetScheme =
      ALL_SCHEMES.find((s) => s.id === targetId) ?? ALL_SCHEMES[0];
    const uiAction: UiActionTrigger = { type: 'open_guide', schemeId: targetScheme.id };
    return {
      reply: `Opening the step-by-step application guide for ${targetScheme.shortName}. One clear step is shown at a time with audio controls in your selected language.`,
      spokenReply: getSpokenOpenGuideAnnouncement(targetScheme, lang),
      session,
      matches: currentMatches,
      quickReplies: [
        { label: 'Send my document checklist', value: 'Send my document checklist.' },
      ],
      requiresConfirmation: false,
      uiAction,
      selectedLanguage: lang,
      mode: 'demo',
    };
  }

  // 5. Direct Action Trigger: Document Checklist & WhatsApp
  if (delta.wantsChecklist) {
    const targetId = session.activeSchemeId ?? topMatch?.scheme.id ?? 'ap-ntr-bharosa';
    const targetScheme =
      ALL_SCHEMES.find((s) => s.id === targetId) ?? ALL_SCHEMES[0];
    const uiAction: UiActionTrigger = {
      type: 'open_checklist',
      schemeId: targetScheme.id,
      highlightWhatsApp: delta.wantsWhatsApp,
    };
    return {
      reply: `I have prepared the document checklist for ${targetScheme.shortName} (${targetScheme.requiredDocuments.length} items). You can tick off documents you already have and send the checklist to WhatsApp.`,
      spokenReply: getSpokenOpenChecklistAnnouncement(targetScheme, lang),
      session,
      matches: currentMatches,
      quickReplies: [{ label: 'How do I apply?', value: 'How do I apply?' }],
      requiresConfirmation: false,
      uiAction,
      selectedLanguage: lang,
      mode: 'demo',
    };
  }

  // 6. Explicit In-Place Correction
  if (
    (delta.isCorrection || previousAwaiting === 'ask_correction_field') &&
    delta.updatedFields.length > 0
  ) {
    session.profileConfirmed = true;
    session.awaitingQuestion = 'none';
    const refreshedMatches = getRelevantMatches(session.profile);
    const nextQ = getNextQuestion(session.profile, session.askedQuestions);

    let reply = `Updated! I saved your corrected ${delta.updatedFields.join(', ')} and refreshed your eligibility results without restarting.`;
    let nextSpoken = '';
    const quickReplies: QuickReply[] = [];

    if (nextQ) {
      session.awaitingQuestion = nextQ.key;
      session.askedQuestions.push(nextQ.key);
      reply += ` ${nextQ.prompt}`;
      nextSpoken = getSpokenFollowUpQuestion(
        nextQ.key,
        session.profile,
        lang,
        nextQ.prompt
      );
      quickReplies.push(...nextQ.quickReplies);
    } else if (refreshedMatches[0]) {
      reply += ` Your top match right now is ${refreshedMatches[0].scheme.shortName} (${refreshedMatches[0].statusLabel}). Would you like the step-by-step application guide or document checklist?`;
      quickReplies.push(
        { label: 'How do I apply?', value: 'How do I apply?' },
        { label: 'Send my document checklist', value: 'Send my document checklist.' }
      );
    }

    return {
      reply,
      spokenReply: getSpokenCorrectionUpdated(
        session.profile,
        lang,
        nextSpoken,
        refreshedMatches[0]?.scheme.shortName
      ),
      session,
      matches: refreshedMatches,
      quickReplies,
      requiresConfirmation: false,
      selectedLanguage: lang,
      mode: 'demo',
    };
  }

  // 7. User confirmed profile details
  if (previousAwaiting === 'confirm_profile' && yn === 'yes') {
    session.profileConfirmed = true;
    session.awaitingQuestion = 'none';
  }

  // 8. If rich initial profile details were provided (2+ details), confirm first
  const detailCount =
    (typeof session.profile.age === 'number' ? 1 : 0) +
    (session.profile.state ? 1 : 0) +
    (session.profile.familySituation ? 1 : 0) +
    (session.profile.occupation ? 1 : 0) +
    (session.profile.requestedCategories.length > 0 ? 1 : 0);

  if (
    !session.profileConfirmed &&
    detailCount >= 2 &&
    (typeof session.profile.age === 'number' ||
      Boolean(session.profile.state) ||
      Boolean(session.profile.familySituation)) &&
    previousAwaiting !== 'confirm_profile'
  ) {
    session.awaitingQuestion = 'confirm_profile';
    const summary = summarizeProfileInEnglish(session.profile);
    const englishConfirm = `${summary} Is that correct?`;
    return {
      reply: englishConfirm,
      spokenReply: getSpokenProfileConfirmation(
        session.profile,
        lang,
        englishConfirm
      ),
      session,
      matches: currentMatches,
      quickReplies: [
        { label: 'YES, that is correct', value: 'Yes', variant: 'yes' },
        { label: 'NO, let me correct', value: 'No', variant: 'no' },
      ],
      requiresConfirmation: true,
      selectedLanguage: lang,
      mode: 'demo',
    };
  }

  // 9. Helpful short English intro when a scheme or category starts
  let introEnglish = '';
  if (
    session.profile.mentionedSchemeIds.length > 0 &&
    session.askedQuestions.length === 0
  ) {
    const mentioned = ALL_SCHEMES.find(
      (s) => s.id === session.profile.mentionedSchemeIds[0]
    );
    if (mentioned) {
      introEnglish = `${mentioned.shortName} offers ${mentioned.benefitsSummary} Let me ask a couple of short questions to check your preliminary eligibility. `;
      session.profileConfirmed = true;
    }
  } else if (
    session.profile.requestedCategories.length === 1 &&
    session.askedQuestions.length === 0
  ) {
    const cat = session.profile.requestedCategories[0];
    if (cat === 'pension') {
      introEnglish =
        'I can help you check Central pensions (NSAP, Atal Pension Yojana) and State pensions such as NTR Bharosa. ';
    } else if (cat === 'farming') {
      introEnglish =
        'I can help you check PM-KISAN, PM Fasal Bima Yojana crop insurance, and AP Annadata Sukhibhava. ';
    } else if (cat === 'education') {
      introEnglish =
        'I can help you check National Scholarship Portal schemes, Post-Matric Scholarships, Sukanya Samriddhi, and AP Vidya/Vasathi Deevena & Thalliki Vandanam. ';
    } else if (cat === 'healthcare') {
      introEnglish =
        'I can help you check Ayushman Bharat PM-JAY, Dr. NTR Vaidya Seva, PM Matru Vandana Yojana, and Talli Bidda Express. ';
    } else if (cat === 'housing') {
      introEnglish =
        'I can help you check PM Awas Yojana (Rural & Urban) and AP State Housing schemes. ';
    } else if (cat === 'livelihood') {
      introEnglish =
        'I can help you check PM Vishwakarma for artisans, PM SVANidhi for street vendors, PM Ujjwala Yojana, and AP Deepam 2.0. ';
    }
    session.profileConfirmed = true;
  }

  // 10. Ask one short follow-up question at a time
  if (session.profile.requestedCategories.length > 0 || delta.wantsNextStepOnly) {
    const nextQ = getNextQuestion(session.profile, session.askedQuestions);
    if (nextQ) {
      session.awaitingQuestion = nextQ.key;
      session.askedQuestions.push(nextQ.key);
      const englishReply = `${introEnglish}${nextQ.prompt}`;
      const spokenQ = getSpokenFollowUpQuestion(
        nextQ.key,
        session.profile,
        lang,
        englishReply
      );
      return {
        reply: englishReply,
        spokenReply: spokenQ,
        session,
        matches: currentMatches,
        quickReplies: nextQ.quickReplies,
        requiresConfirmation: nextQ.quickReplies.some((q) => q.variant === 'yes'),
        selectedLanguage: lang,
        mode: 'demo',
      };
    }
  }

  // 11. All relevant follow-ups answered — summarize matching schemes!
  session.awaitingQuestion = 'none';
  const finalMatches = getRelevantMatches(session.profile);
  const strongMatches = finalMatches.filter(
    (m) =>
      m.status === 'potentially_eligible' ||
      m.status === 'requires_official_verification'
  );

  if (strongMatches.length > 0 && session.profile.requestedCategories.length > 0) {
    const topNames = strongMatches
      .slice(0, 3)
      .map((m) => `${m.scheme.shortName} (${m.statusLabel})`)
      .join(', ');
    session.activeSchemeId = strongMatches[0].scheme.id;

    const englishSummary = `Thank you! Based on your details, I found ${strongMatches.length} relevant scheme${strongMatches.length > 1 ? 's' : ''}: ${topNames}. Review the scheme cards for eligibility reasons and required documents. Would you like the step-by-step application guide for ${strongMatches[0].scheme.shortName}, or your document checklist?`;

    return {
      reply: englishSummary,
      spokenReply: getSpokenMatchesSummary(finalMatches, lang, englishSummary),
      session,
      matches: finalMatches,
      quickReplies: [
        { label: 'How do I apply?', value: 'How do I apply?' },
        { label: 'Send my document checklist', value: 'Send my document checklist.' },
      ],
      requiresConfirmation: false,
      selectedLanguage: lang,
      mode: 'demo',
    };
  }

  if (finalMatches.length > 0 && session.profile.requestedCategories.length > 0) {
    const primary = finalMatches[0];
    const englishNote = `Based on the details shared so far, ${primary.scheme.shortName} is marked as "${primary.statusLabel}". Check the eligibility conditions in the results panel, update any detail, or explore other categories.`;
    return {
      reply: englishNote,
      spokenReply: getSpokenMatchesSummary(finalMatches, lang, englishNote),
      session,
      matches: finalMatches,
      quickReplies: [
        { label: 'How do I apply?', value: 'How do I apply?' },
        {
          label: 'Explore livelihood schemes',
          value: 'I want to know about livelihood and gas cylinder schemes.',
        },
      ],
      requiresConfirmation: false,
      selectedLanguage: lang,
      mode: 'demo',
    };
  }

  // 12. Uncertain / unrecognized input — ask politely without inventing details
  return {
    reply:
      'I could not quite understand which benefit you need. Please repeat or tap one of the options below — pension, healthcare, farming, housing, education, or livelihood support.',
    spokenReply: getSpokenUnclearInput(lang),
    session,
    matches: currentMatches,
    quickReplies: [
      { label: 'I need a pension', value: 'I need a pension.' },
      { label: 'Farmer schemes', value: 'I want to know about farmer schemes.' },
      { label: 'Student scholarship', value: 'I need a scholarship for my education.' },
      {
        label: 'Livelihood & LPG support',
        value: 'I want to know about artisan, vendor, or LPG cylinder schemes.',
      },
    ],
    requiresConfirmation: false,
    selectedLanguage: lang,
    mode: 'demo',
  };
}
