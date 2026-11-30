import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { ChatTurnResponse, SpokenLanguageCode } from '../../../src/types/lokai';
import { getLanguageShortLabel } from '../../../src/utils/languages';

export const GEMINI_TEXT_MODEL = 'gemini-4-hydrogen';
export const GEMINI_TTS_MODEL = 'gemini-3.8-flash-lite-tts';

const TTS_VOICE_BY_LANGUAGE: Record<SpokenLanguageCode, { voiceName: string; style: string }> = {
  'en-IN': {
    voiceName: 'Kore',
    style: 'Warm, calm, respectful Indian English public-service narrator speaking clearly at a steady pace.',
  },
  'te-IN': {
    voiceName: 'Kore',
    style: 'Warm, natural, clear Telugu narrator speaking respectfully at a comfortable pace for rural and senior citizens.',
  },
  'hi-IN': {
    voiceName: 'Kore',
    style: 'Warm, natural, clear Hindi narrator speaking politely at a comfortable pace for citizens.',
  },
  'ta-IN': {
    voiceName: 'Kore',
    style: 'Warm, natural, clear Tamil narrator speaking politely at a steady, easy-to-follow pace.',
  },
  'mr-IN': {
    voiceName: 'Kore',
    style: 'Warm, natural, clear Marathi narrator speaking politely at a steady, easy-to-follow pace.',
  },
};

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return false;
  if (key === 'MY_GEMINI_API_KEY' || key === 'your_gemini_api_key_here') {
    return false;
  }
  return true;
}

function getGeminiClient(apiVersion?: 'v1' | 'v1beta' | 'v1alpha'): GoogleGenAI | null {
  if (!isGeminiConfigured()) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!.trim(),
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      ...(apiVersion ? { apiVersion } : {}),
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface SynthesizedSpeechResult {
  audioBase64: string;
  mimeType: string;
  model: string;
  voiceName: string;
}

/**
 * Generates natural spoken audio in Telugu, Hindi, Tamil, Marathi, or Indian English
 * using Gemini TTS (`gemini-3.8-flash-lite-tts`).
 * Unary generateContent returns a complete WAV file (audio/wav, 24kHz mono 16-bit).
 */
export async function synthesizeSpeechWithGemini(
  text: string,
  language: SpokenLanguageCode
): Promise<SynthesizedSpeechResult> {
  const ai = getGeminiClient('v1beta');
  if (!ai) {
    throw new Error('TTS_NOT_CONFIGURED');
  }

  const voiceSpec = TTS_VOICE_BY_LANGUAGE[language] ?? TTS_VOICE_BY_LANGUAGE['en-IN'];

  let response;
  try {
    response = await ai.models.generateContent({
      model: GEMINI_TTS_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: {
                style: voiceSpec.style,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voiceSpec.voiceName,
            },
          },
        },
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('speechMetadata')) {
      response = await ai.models.generateContent({
        model: GEMINI_TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [{ text }],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voiceSpec.voiceName,
              },
            },
          },
        },
      });
    } else {
      throw err;
    }
  }

  const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  const base64Audio = inlineData?.data;
  if (!base64Audio) {
    throw new Error('Gemini TTS returned no audio payload.');
  }

  return {
    audioBase64: base64Audio,
    mimeType: inlineData?.mimeType || 'audio/wav',
    model: GEMINI_TTS_MODEL,
    voiceName: voiceSpec.voiceName,
  };
}

/**
 * Enhances conversational responses using Gemini (`gemini-4-hydrogen`) when
 * GEMINI_API_KEY is configured, strictly returning:
 *  - `reply`: clear, simple English for the visual interface
 *  - `spokenReply`: natural spoken explanation strictly in the selected language
 * All eligibility calculations remain grounded in the deterministic rule engine.
 */
export async function polishReplyWithGemini(
  userMessage: string,
  language: SpokenLanguageCode,
  deterministicTurn: ChatTurnResponse
): Promise<ChatTurnResponse> {
  if (deterministicTurn.privacyWarning || deterministicTurn.uiAction) {
    return deterministicTurn;
  }

  const ai = getGeminiClient();
  if (!ai) {
    return deterministicTurn;
  }

  const targetLangName = getLanguageShortLabel(language);

  const matchedSummary = deterministicTurn.matches
    .slice(0, 3)
    .map(
      (m) =>
        `- ${m.scheme.name}: ${m.statusLabel} (${m.scheme.benefitsSummary})`
    )
    .join('\n');

  const systemInstruction = [
    'You are LokAI, a calm, trustworthy Indian civic welfare navigator.',
    'Return a JSON object with two fields:',
    '1. "reply": Clear, simple English ONLY for display on screen (2-3 short plain sentences, no markdown).',
    `2. "spokenReply": Natural spoken explanation strictly in ${targetLangName} (use native script for Telugu, Hindi, Tamil, or Marathi; natural Indian English if English is selected). Avoid unnecessary English words in regional speech except official scheme names.`,
    'STRICT RULES:',
    '- Preserve the exact question, confirmation check, or next step from the verified draft.',
    '- NEVER invent benefit amounts, eligibility rules, or official URLs.',
    '- NEVER claim government approval or ask for Aadhaar numbers, OTPs, passwords, or bank account numbers.',
  ].join('\n');

  const prompt = [
    `Citizen input: "${userMessage}"`,
    `Selected spoken language: ${targetLangName} (${language})`,
    `Verified scheme context:\n${matchedSummary || 'General inquiry'}`,
    `Verified English draft reply:\n"${deterministicTurn.reply}"`,
    `Verified ${targetLangName} spoken draft:\n"${deterministicTurn.spokenReply}"`,
  ].join('\n\n');

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Simple English visual text displayed on screen.',
            },
            spokenReply: {
              type: Type.STRING,
              description: `Natural spoken audio text strictly in ${targetLangName}.`,
            },
          },
          required: ['reply', 'spokenReply'],
        },
      },
    });

    const raw = response.text?.trim();
    if (raw) {
      const parsed = JSON.parse(raw) as {
        reply?: string;
        spokenReply?: string;
      };
      if (parsed.reply?.trim() && parsed.spokenReply?.trim()) {
        return {
          ...deterministicTurn,
          reply: parsed.reply.trim(),
          spokenReply: parsed.spokenReply.trim(),
          mode: 'gemini',
        };
      }
    }
  } catch (err) {
    console.warn(
      '[LokAI Gemini fallback]',
      err instanceof Error ? err.message : err
    );
  }

  return deterministicTurn;
}
