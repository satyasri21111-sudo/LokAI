import type { Request, Response, NextFunction } from 'express';
import {
  ALL_SCHEMES,
  evaluateSchemeEligibility,
  matchSchemesForProfile,
} from '../../../src/engine/eligibilityEngine';
import {
  createInitialSession,
  runDeterministicConversationTurn,
} from '../../../src/engine/conversationEngine';
import type {
  CitizenProfile,
  ConversationSession,
  SpokenLanguageCode,
} from '../../../src/types/lokai';
import { DEMO_MODE_NOTICE, isValidLanguageCode } from '../../../src/utils/languages';
import { HttpError } from '../middleware/errorHandler';
import {
  isGeminiConfigured,
  polishReplyWithGemini,
  synthesizeSpeechWithGemini,
} from '../services/geminiService';

function sanitizeProfile(raw: unknown): CitizenProfile {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<CitizenProfile>;
  return {
    state: typeof input.state === 'string' ? input.state.slice(0, 60) : undefined,
    age:
      typeof input.age === 'number' &&
      Number.isFinite(input.age) &&
      input.age >= 0 &&
      input.age <= 120
        ? Math.floor(input.age)
        : undefined,
    occupation: input.occupation,
    gender: input.gender,
    familySituation: input.familySituation,
    annualIncomeBracket: input.annualIncomeBracket,
    hasRationCard: typeof input.hasRationCard === 'boolean' ? input.hasRationCard : undefined,
    hasAadhaar: typeof input.hasAadhaar === 'boolean' ? input.hasAadhaar : undefined,
    ownsCultivableLand:
      typeof input.ownsCultivableLand === 'boolean' ? input.ownsCultivableLand : undefined,
    ownsPuccaHouse: typeof input.ownsPuccaHouse === 'boolean' ? input.ownsPuccaHouse : undefined,
    alreadyReceivingPension:
      typeof input.alreadyReceivingPension === 'boolean'
        ? input.alreadyReceivingPension
        : undefined,
    isIncomeTaxPayer:
      typeof input.isIncomeTaxPayer === 'boolean' ? input.isIncomeTaxPayer : undefined,
    requestedCategories: Array.isArray(input.requestedCategories)
      ? input.requestedCategories.slice(0, 8)
      : [],
    mentionedSchemeIds: Array.isArray(input.mentionedSchemeIds)
      ? input.mentionedSchemeIds.slice(0, 12)
      : [],
  };
}

export function getHealth(_req: Request, res: Response): void {
  const geminiConfigured = isGeminiConfigured();
  res.json({
    status: 'ok',
    mode: geminiConfigured ? 'gemini' : 'demo',
    geminiConfigured,
    ttsAvailable: geminiConfigured,
    ttsProvider: geminiConfigured ? 'gemini' : 'none',
    schemeCount: ALL_SCHEMES.length,
    message: geminiConfigured
      ? 'Gemini conversation & multilingual speech synthesis active with deterministic eligibility rules.'
      : DEMO_MODE_NOTICE,
  });
}

export function listSchemes(req: Request, res: Response): void {
  const category =
    typeof req.query.category === 'string' ? req.query.category.toLowerCase() : undefined;
  const state =
    typeof req.query.state === 'string' ? req.query.state.toLowerCase() : undefined;
  const level =
    typeof req.query.level === 'string' ? req.query.level.toLowerCase() : undefined;

  let filtered = ALL_SCHEMES;
  if (category && category !== 'all') {
    filtered = filtered.filter((s) => s.category === category);
  }
  if (level === 'central' || level === 'state') {
    filtered = filtered.filter((s) => s.governmentLevel === level);
  }
  if (state) {
    filtered = filtered.filter(
      (s) =>
        s.applicableStates.includes('ALL') ||
        s.applicableStates.some((st) => st.toLowerCase() === state)
    );
  }

  res.json({
    count: filtered.length,
    schemes: filtered,
  });
}

export function getSchemeById(req: Request, res: Response, next: NextFunction): void {
  const id = req.params.id?.trim();
  const scheme = ALL_SCHEMES.find((s) => s.id === id);
  if (!scheme) {
    next(new HttpError(404, `Scheme with id "${id}" was not found.`));
    return;
  }
  res.json({ scheme });
}

export function getSchemeDocuments(req: Request, res: Response, next: NextFunction): void {
  const id = req.params.id?.trim();
  const scheme = ALL_SCHEMES.find((s) => s.id === id);
  if (!scheme) {
    next(new HttpError(404, `Scheme with id "${id}" was not found.`));
    return;
  }
  res.json({
    schemeId: scheme.id,
    schemeName: scheme.name,
    documents: scheme.requiredDocuments,
  });
}

export function getSchemeApplicationSteps(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const id = req.params.id?.trim();
  const scheme = ALL_SCHEMES.find((s) => s.id === id);
  if (!scheme) {
    next(new HttpError(404, `Scheme with id "${id}" was not found.`));
    return;
  }
  res.json({
    schemeId: scheme.id,
    schemeName: scheme.name,
    applicationMethod: scheme.applicationMethod,
    officialWebsite: scheme.officialWebsite,
    steps: scheme.applicationWorkflow,
  });
}

export function checkSingleEligibility(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { schemeId, profile } = req.body ?? {};
  if (typeof schemeId !== 'string' || !schemeId.trim()) {
    next(new HttpError(400, 'Request body must include a valid "schemeId" string.'));
    return;
  }
  const scheme = ALL_SCHEMES.find((s) => s.id === schemeId.trim());
  if (!scheme) {
    next(new HttpError(404, `Scheme "${schemeId}" was not found.`));
    return;
  }
  const safeProfile = sanitizeProfile(profile);
  const result = evaluateSchemeEligibility(scheme, safeProfile);
  res.json({ result });
}

export function matchEligibility(req: Request, res: Response, next: NextFunction): void {
  const { profile } = req.body ?? {};
  if (!profile || typeof profile !== 'object') {
    next(new HttpError(400, 'Request body must include a "profile" object.'));
    return;
  }
  const safeProfile = sanitizeProfile(profile);
  const matches = matchSchemesForProfile(safeProfile);
  res.json({
    count: matches.length,
    matches,
  });
}

export async function handleChatTurn(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { message, language, session } = req.body ?? {};
    if (typeof message !== 'string' || !message.trim()) {
      throw new HttpError(400, 'Request body must include a non-empty "message" string.');
    }
    if (message.length > 1000) {
      throw new HttpError(400, 'Message is too long (maximum 1000 characters).');
    }

    const safeLanguage: SpokenLanguageCode = isValidLanguageCode(language)
      ? language
      : 'en-IN';

    const baseSession = createInitialSession(safeLanguage);
    const incomingSession =
      session && typeof session === 'object' ? (session as Partial<ConversationSession>) : {};

    const safeSession: ConversationSession = {
      profile: sanitizeProfile(incomingSession.profile),
      profileConfirmed: Boolean(incomingSession.profileConfirmed),
      awaitingQuestion: incomingSession.awaitingQuestion ?? baseSession.awaitingQuestion,
      askedQuestions: Array.isArray(incomingSession.askedQuestions)
        ? incomingSession.askedQuestions.slice(0, 20)
        : [],
      activeSchemeId:
        typeof incomingSession.activeSchemeId === 'string'
          ? incomingSession.activeSchemeId
          : undefined,
      selectedLanguage: safeLanguage,
    };

    const deterministicResult = runDeterministicConversationTurn({
      message: message.trim(),
      language: safeLanguage,
      session: safeSession,
    });

    const finalResult = await polishReplyWithGemini(
      message.trim(),
      safeLanguage,
      deterministicResult
    );

    res.json(finalResult);
  } catch (err) {
    next(err);
  }
}

export async function synthesizeSpeech(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { text, language } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      throw new HttpError(400, 'Request body must include a non-empty "text" string.');
    }
    if (text.length > 1500) {
      throw new HttpError(400, 'Speech text is too long (maximum 1500 characters).');
    }
    if (!isValidLanguageCode(language)) {
      throw new HttpError(
        400,
        'Request body must include a valid "language" code (en-IN, te-IN, hi-IN, ta-IN, or mr-IN).'
      );
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        error:
          'Backend multilingual speech synthesis requires a server-side API key. Currently running in zero-key demo mode.',
        code: 'TTS_NOT_CONFIGURED',
      });
      return;
    }

    const synthesized = await synthesizeSpeechWithGemini(text.trim(), language);
    res.json({
      audioBase64: synthesized.audioBase64,
      mimeType: synthesized.mimeType,
      language,
      provider: 'gemini',
      model: synthesized.model,
      voiceName: synthesized.voiceName,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Speech synthesis failed.';
    if (msg === 'TTS_NOT_CONFIGURED') {
      res.status(503).json({
        error: 'Backend multilingual speech synthesis is not configured in zero-key demo mode.',
        code: 'TTS_NOT_CONFIGURED',
      });
      return;
    }
    next(new HttpError(502, `Multilingual speech synthesis could not complete: ${msg}`));
  }
}
