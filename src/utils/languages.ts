import type { LanguageOption, SchemeCategory, SpokenLanguageCode } from '../types/lokai';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en-IN',
    label: 'English (Indian English)',
    shortLabel: 'English',
    speechLocale: 'en-IN',
    voiceHint: 'Speak in Indian English. Screen stays in English; LokAI speaks in clear English.',
    samplePrompts: [
      'I am a farmer in Andhra Pradesh. Tell me about PM-KISAN and Annadata Sukhibhava.',
      'I need a post-matric scholarship for my college education.',
      'I am 65 years old in Andhra Pradesh and need a pension.',
    ],
  },
  {
    code: 'te-IN',
    label: 'Telugu',
    shortLabel: 'Telugu',
    speechLocale: 'te-IN',
    voiceHint: 'Speak in Telugu or Telglish. Screen stays in English; LokAI speaks in Telugu.',
    samplePrompts: [
      'Naaku pension scheme kavali. Nenu 65 years.',
      'PM Kisan mariyu Annadata Sukhibhava ki apply cheyyali.',
      'Nenu Andhra Pradesh lo college student. Vidya Deevena scholarship kavali.',
    ],
  },
  {
    code: 'hi-IN',
    label: 'Hindi',
    shortLabel: 'Hindi',
    speechLocale: 'hi-IN',
    voiceHint: 'Speak in Hindi or Hinglish. Screen stays in English; LokAI speaks in Hindi.',
    samplePrompts: [
      'Mujhe pension scheme ke liye apply karna hai. Mera age 65 years hai.',
      'Main kisan hoon. PM-KISAN aur Fasal Bima ke baare mein bataiye.',
      'Mujhe PM Vishwakarma ya street vendor loan ke baare mein jaanna hai.',
    ],
  },
  {
    code: 'ta-IN',
    label: 'Tamil',
    shortLabel: 'Tamil',
    speechLocale: 'ta-IN',
    voiceHint: 'Speak in Tamil or Tanglish. Screen stays in English; LokAI speaks in Tamil.',
    samplePrompts: [
      'Enakku pension scheme venum. En age 65 years.',
      'Enakku college scholarship venum.',
      'PM Kisan apply eppadi panradhu?',
    ],
  },
  {
    code: 'mr-IN',
    label: 'Marathi',
    shortLabel: 'Marathi',
    speechLocale: 'mr-IN',
    voiceHint: 'Speak in Marathi or Marathi-English. Screen stays in English; LokAI speaks in Marathi.',
    samplePrompts: [
      'Mala pension scheme baddal mahiti pahije. Majhe age 65 years ahe.',
      'Mi shetkari ahe. PM-KISAN baddal sanga.',
      'Mala post-matric scholarship pahije.',
    ],
  },
];

export const VALID_LANGUAGE_CODES: SpokenLanguageCode[] = [
  'en-IN',
  'te-IN',
  'hi-IN',
  'ta-IN',
  'mr-IN',
];

export function isValidLanguageCode(value: unknown): value is SpokenLanguageCode {
  return (
    typeof value === 'string' &&
    VALID_LANGUAGE_CODES.includes(value as SpokenLanguageCode)
  );
}

export function getLanguageOption(code: SpokenLanguageCode): LanguageOption {
  return (
    SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0]
  );
}

export function getSpeechLocale(code: SpokenLanguageCode): string {
  return getLanguageOption(code).speechLocale;
}

export function getLanguageLabel(code: SpokenLanguageCode): string {
  return getLanguageOption(code).label;
}

export function getLanguageShortLabel(code: SpokenLanguageCode): string {
  return getLanguageOption(code).shortLabel;
}

export function getCategoryLabel(category: SchemeCategory): string {
  switch (category) {
    case 'healthcare':
      return 'Healthcare';
    case 'pension':
      return 'Pension';
    case 'farming':
      return 'Farming';
    case 'housing':
      return 'Housing';
    case 'education':
      return 'Education';
    case 'livelihood':
      return 'Livelihood & Family';
  }
}

export const HOME_HEADLINE = 'Government Benefits. Made Accessible.';

export const HOME_SUBTITLE =
  'Speak naturally in Telugu, Hindi, Tamil, Marathi, or Indian English. LokAI keeps every screen in clear English while speaking guidance aloud in your chosen language — matching you to verified Central and Andhra Pradesh welfare schemes.';

export const HOME_GREETING =
  'Namaste! I am LokAI. Tell me what support you need — healthcare, pension, farming, housing, education, or livelihood assistance. I will guide you step by step.';

export interface CategoryCardItem {
  id: SchemeCategory;
  title: string;
  description: string;
  starterPrompt: string;
}

export const CATEGORY_CARDS: CategoryCardItem[] = [
  {
    id: 'healthcare',
    title: 'Healthcare',
    description: 'Cashless hospital cover and maternity care under PM-JAY, Dr. NTR Vaidya Seva, and PMMVY.',
    starterPrompt: 'I need help with government healthcare schemes.',
  },
  {
    id: 'pension',
    title: 'Pension',
    description: 'Monthly old-age, widow, disability, and retirement pensions under NTR Bharosa, NSAP, and APY.',
    starterPrompt: 'I need a pension.',
  },
  {
    id: 'farming',
    title: 'Farming',
    description: 'Direct farmer income and crop insurance via PM-KISAN, Annadata Sukhibhava, and PMFBY.',
    starterPrompt: 'I want to know about farmer schemes.',
  },
  {
    id: 'housing',
    title: 'Housing',
    description: 'Pucca home construction assistance under PM Awas Yojana and AP State Housing schemes.',
    starterPrompt: 'I want to know about government housing schemes.',
  },
  {
    id: 'education',
    title: 'Education',
    description: 'Central NSP, Post-Matric scholarships, AP Vidya & Vasathi Deevena, and Thalliki Vandanam.',
    starterPrompt: 'I need a scholarship for my education.',
  },
  {
    id: 'livelihood',
    title: 'Livelihood & Family',
    description: 'Artisan support (PM Vishwakarma), street vendor loans (PM SVANidhi), Ujjwala LPG, and AP Deepam 2.0.',
    starterPrompt: 'I want to know about artisan, street vendor, or LPG cylinder schemes.',
  },
];

export const DISCLAIMER_TEXT =
  'LokAI provides preliminary guidance only. Final eligibility and approval are determined by the relevant government authority.';

export const DEMO_MODE_NOTICE =
  'API key not set — running in built-in demo mode (browser speech voices only).';
