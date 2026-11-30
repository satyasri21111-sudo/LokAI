import { runDeterministicConversationTurn } from '../engine/conversationEngine';
import {
  ALL_SCHEMES,
  evaluateSchemeEligibility,
  matchSchemesForProfile,
} from '../engine/eligibilityEngine';
import type {
  ApiHealthResponse,
  ApplicationStep,
  ChatTurnRequest,
  ChatTurnResponse,
  CitizenProfile,
  EligibilityResult,
  Scheme,
  SchemeDocument,
  SpokenLanguageCode,
} from '../types/lokai';
import { DEMO_MODE_NOTICE } from '../utils/languages';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

let backendReachable: boolean | null = null;

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody.error) message = errBody.error;
    } catch {
      // Ignore JSON parse errors on non-JSON failure responses
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export interface SpeechSynthesizeResponse {
  audioBase64: string;
  mimeType: string;
  language: SpokenLanguageCode;
  provider: 'gemini';
  model: string;
  voiceName: string;
}

export const lokaiService = {
  isBackendReachable(): boolean {
    return backendReachable === true;
  },

  async checkHealth(): Promise<ApiHealthResponse> {
    try {
      const health = await fetchJson<ApiHealthResponse>('/api/health');
      if (health && health.status === 'ok') {
        backendReachable = true;
        return health;
      }
    } catch {
      backendReachable = false;
    }

    return {
      status: 'ok',
      mode: 'demo',
      geminiConfigured: false,
      ttsAvailable: false,
      ttsProvider: 'none',
      schemeCount: ALL_SCHEMES.length,
      message: DEMO_MODE_NOTICE,
    };
  },

  async fetchSchemes(category?: string): Promise<Scheme[]> {
    if (backendReachable !== false) {
      try {
        const query =
          category && category !== 'all'
            ? `?category=${encodeURIComponent(category)}`
            : '';
        const data = await fetchJson<{ schemes: Scheme[] }>(`/api/schemes${query}`);
        backendReachable = true;
        return data.schemes;
      } catch {
        backendReachable = false;
      }
    }
    if (category && category !== 'all') {
      return ALL_SCHEMES.filter((s) => s.category === category);
    }
    return ALL_SCHEMES;
  },

  async fetchSchemeById(id: string): Promise<Scheme | null> {
    if (backendReachable !== false) {
      try {
        const data = await fetchJson<{ scheme: Scheme }>(
          `/api/schemes/${encodeURIComponent(id)}`
        );
        backendReachable = true;
        return data.scheme;
      } catch {
        // Fallback below
      }
    }
    return ALL_SCHEMES.find((s) => s.id === id) ?? null;
  },

  async sendChatTurn(payload: ChatTurnRequest): Promise<ChatTurnResponse> {
    if (backendReachable !== false) {
      try {
        const result = await fetchJson<ChatTurnResponse>('/api/chat', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        backendReachable = true;
        return result;
      } catch {
        // Seamless fallback to local deterministic engine
      }
    }
    return runDeterministicConversationTurn(payload);
  },

  async checkSingleEligibility(
    schemeId: string,
    profile: CitizenProfile
  ): Promise<EligibilityResult | null> {
    if (backendReachable !== false) {
      try {
        const data = await fetchJson<{ result: EligibilityResult }>(
          '/api/eligibility/check',
          {
            method: 'POST',
            body: JSON.stringify({ schemeId, profile }),
          }
        );
        return data.result;
      } catch {
        // Fallback below
      }
    }
    const scheme = ALL_SCHEMES.find((s) => s.id === schemeId);
    if (!scheme) return null;
    return evaluateSchemeEligibility(scheme, profile);
  },

  async matchEligibility(profile: CitizenProfile): Promise<EligibilityResult[]> {
    if (backendReachable !== false) {
      try {
        const data = await fetchJson<{ matches: EligibilityResult[] }>(
          '/api/eligibility/match',
          {
            method: 'POST',
            body: JSON.stringify({ profile }),
          }
        );
        return data.matches;
      } catch {
        // Fallback below
      }
    }
    return matchSchemesForProfile(profile);
  },

  async fetchSchemeDocuments(schemeId: string): Promise<SchemeDocument[]> {
    if (backendReachable !== false) {
      try {
        const data = await fetchJson<{ documents: SchemeDocument[] }>(
          `/api/schemes/${encodeURIComponent(schemeId)}/documents`
        );
        return data.documents;
      } catch {
        // Fallback below
      }
    }
    return ALL_SCHEMES.find((s) => s.id === schemeId)?.requiredDocuments ?? [];
  },

  async fetchApplicationSteps(schemeId: string): Promise<ApplicationStep[]> {
    if (backendReachable !== false) {
      try {
        const data = await fetchJson<{ steps: ApplicationStep[] }>(
          `/api/schemes/${encodeURIComponent(schemeId)}/application-steps`
        );
        return data.steps;
      } catch {
        // Fallback below
      }
    }
    return ALL_SCHEMES.find((s) => s.id === schemeId)?.applicationWorkflow ?? [];
  },

  async synthesizeSpeech(
    text: string,
    language: SpokenLanguageCode
  ): Promise<SpeechSynthesizeResponse> {
    return fetchJson<SpeechSynthesizeResponse>('/api/speech/synthesize', {
      method: 'POST',
      body: JSON.stringify({ text, language }),
    });
  },
};
