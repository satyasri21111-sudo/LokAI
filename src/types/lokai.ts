export type SpokenLanguageCode = 'en-IN' | 'te-IN' | 'hi-IN' | 'ta-IN' | 'mr-IN';

// Kept as alias for backward compatibility with existing backend/frontend modules
export type LanguageCode = SpokenLanguageCode;

export interface LanguageOption {
  code: SpokenLanguageCode;
  label: string;
  shortLabel: string;
  speechLocale: string;
  voiceHint: string;
  samplePrompts: string[];
}

export type SchemeCategory =
  | 'healthcare'
  | 'pension'
  | 'farming'
  | 'housing'
  | 'education'
  | 'livelihood';

export type GovernmentLevel = 'central' | 'state';

export type MatchStatus =
  | 'potentially_eligible'
  | 'more_info_required'
  | 'probably_not_eligible'
  | 'requires_official_verification';

export interface SchemeDocument {
  id: string;
  name: string;
  simpleExplanation: string;
  whereToGet: string;
  mandatory: boolean;
}

export interface ApplicationStep {
  stepNumber: number;
  title: string;
  instruction: string;
  spokenText: string;
  portalOrOffice: string;
  tip?: string;
}

export interface OfficialSource {
  name: string;
  url: string;
}

export interface Scheme {
  id: string;
  name: string;
  shortName: string;
  governmentAuthority: string;
  category: SchemeCategory;
  governmentLevel: GovernmentLevel;
  applicableStates: string[]; // ['ALL'] or specific states e.g. ['Andhra Pradesh']
  targetBeneficiaries: string;
  shortDescription: string;
  benefitsSummary: string;
  benefitAmountDetails: string[];
  eligibilityRequirements: string[];
  exclusionCriteria: string[];
  requiredDocuments: SchemeDocument[];
  applicationMethod: string;
  officialWebsite: string;
  applicationWorkflow: ApplicationStep[];
  officialSources: OfficialSource[];
  verificationNote: string;
  requiresFurtherVerification?: boolean;
  lastVerifiedDate: string;
}

export type AnnualIncomeBracket =
  | 'below_1_lakh'
  | '1_to_2_5_lakh'
  | '2_5_to_5_lakh'
  | '5_to_8_lakh'
  | 'above_8_lakh';

export interface CitizenProfile {
  state?: string;
  age?: number;
  occupation?:
    | 'farmer'
    | 'student'
    | 'daily_wage'
    | 'homemaker'
    | 'artisan'
    | 'street_vendor'
    | 'retired'
    | 'unemployed'
    | 'salaried'
    | 'other';
  gender?: 'female' | 'male' | 'other';
  familySituation?:
    | 'widow'
    | 'senior_citizen'
    | 'single_woman'
    | 'pwd'
    | 'bpl_family'
    | 'pregnant_or_lactating'
    | 'girl_child_parent'
    | 'general';
  annualIncomeBracket?: AnnualIncomeBracket;
  hasRationCard?: boolean;
  hasAadhaar?: boolean;
  ownsCultivableLand?: boolean;
  ownsPuccaHouse?: boolean;
  alreadyReceivingPension?: boolean;
  isIncomeTaxPayer?: boolean;
  requestedCategories: SchemeCategory[];
  mentionedSchemeIds: string[];
}

export interface EligibilityResult {
  scheme: Scheme;
  status: MatchStatus;
  statusLabel: string;
  reasonsMatched: string[];
  missingInformation: string[];
  unmetConditions: string[];
  nextSteps: string[];
  relevanceScore: number;
}

export interface QuickReply {
  label: string;
  value: string;
  variant?: 'yes' | 'no' | 'neutral';
}

export type UiActionTrigger =
  | { type: 'open_guide'; schemeId: string }
  | { type: 'open_checklist'; schemeId: string; highlightWhatsApp?: boolean }
  | { type: 'show_schemes'; category?: SchemeCategory };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string; // Always clear English for visual UI
  spokenText?: string; // Always in the user's selected spoken language
  spokenLanguage?: SpokenLanguageCode;
  timestamp: string;
  quickReplies?: QuickReply[];
  requiresConfirmation?: boolean;
  privacyWarning?: boolean;
  uiAction?: UiActionTrigger;
  mode?: 'demo' | 'gemini';
}

export type PendingQuestionKey =
  | 'confirm_profile'
  | 'ask_correction_field'
  | 'ask_state'
  | 'ask_ration_card'
  | 'ask_income'
  | 'ask_existing_pension'
  | 'ask_land_ownership'
  | 'ask_tax_payer'
  | 'ask_pucca_house'
  | 'ask_aadhaar'
  | 'none';

export interface ConversationSession {
  profile: CitizenProfile;
  profileConfirmed: boolean;
  awaitingQuestion: PendingQuestionKey;
  askedQuestions: PendingQuestionKey[];
  activeSchemeId?: string;
  selectedLanguage: SpokenLanguageCode;
}

export interface ChatTurnRequest {
  message: string;
  language: SpokenLanguageCode;
  session: ConversationSession;
}

export interface ChatTurnResponse {
  reply: string; // Always clear simple English
  spokenReply: string; // Always in the selected spoken language
  session: ConversationSession;
  matches: EligibilityResult[];
  quickReplies: QuickReply[];
  requiresConfirmation: boolean;
  privacyWarning?: boolean;
  uiAction?: UiActionTrigger;
  selectedLanguage: SpokenLanguageCode;
  mode: 'demo' | 'gemini';
}

export interface ApiHealthResponse {
  status: 'ok';
  mode: 'demo' | 'gemini';
  geminiConfigured: boolean;
  ttsAvailable: boolean;
  ttsProvider: 'gemini' | 'none';
  schemeCount: number;
  message: string;
}

export type ActiveAudioProvider = 'browser' | 'backend_gemini' | 'unavailable';

export interface LanguageVoiceDiagnostic {
  code: SpokenLanguageCode;
  label: string;
  shortLabel: string;
  recognitionLocale: string;
  browserVoiceFound: boolean;
  browserVoiceName: string | null;
  browserVoiceLang: string | null;
  backendTtsAvailable: boolean;
  effectiveProvider: ActiveAudioProvider;
  capabilitySummary: string;
}

export interface SpeechDiagnosticsReport {
  recognitionApiSupported: boolean;
  browserSynthesisApiSupported: boolean;
  totalBrowserVoices: number;
  backendTtsAvailable: boolean;
  backendTtsProvider: 'gemini' | 'none';
  languages: LanguageVoiceDiagnostic[];
}
