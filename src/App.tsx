import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header, type ActiveTab } from './components/Header';
import { VoiceHomeHero } from './components/VoiceHomeHero';
import { ConversationWorkspace } from './components/ConversationWorkspace';
import { SchemeResultsPanel } from './components/SchemeResultsPanel';
import { SchemeComparisonView } from './components/SchemeComparisonView';
import { SchemeDetailModal } from './components/SchemeDetailModal';
import { ApplicationGuideModal } from './components/ApplicationGuideModal';
import { DocumentChecklistModal } from './components/DocumentChecklistModal';
import { HelpModal } from './components/HelpModal';
import { useSpeechAssistant } from './hooks/useSpeechAssistant';
import { lokaiService } from './services/lokaiService';
import { createInitialSession } from './engine/conversationEngine';
import {
  ALL_SCHEMES,
  getRelevantMatches,
  matchSchemesForProfile,
} from './engine/eligibilityEngine';
import type {
  ChatMessage,
  ConversationSession,
  EligibilityResult,
  Scheme,
  SchemeCategory,
  SpokenLanguageCode,
} from './types/lokai';
import { DISCLAIMER_TEXT, isValidLanguageCode } from './utils/languages';
import {
  getSpokenSchemeSummary,
  getSpokenWelcomeGreeting,
} from './utils/spokenTranslations';

const LANGUAGE_STORAGE_KEY = 'lokai_selected_spoken_language';

function getInitialLanguage(): SpokenLanguageCode {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isValidLanguageCode(saved)) return saved;
  } catch {
    // Ignore storage access restrictions
  }
  return 'en-IN';
}

function formatClockTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function makeMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('assistant');
  const [language, setLanguage] = useState<SpokenLanguageCode>(getInitialLanguage);
  const [mode, setMode] = useState<'demo' | 'gemini'>('demo');
  const [backendTtsAvailable, setBackendTtsAvailable] = useState(false);
  const [backendTtsProvider, setBackendTtsProvider] = useState<'gemini' | 'none'>(
    'none'
  );
  const [schemes, setSchemes] = useState<Scheme[]>(ALL_SCHEMES);

  const [session, setSession] = useState<ConversationSession>(() =>
    createInitialSession(getInitialLanguage())
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isBusy, setIsBusy] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<
    SchemeCategory | 'all'
  >('all');
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const [detailSchemeId, setDetailSchemeId] = useState<string | null>(null);
  const [activeGuideSchemeId, setActiveGuideSchemeId] = useState<string | null>(
    null
  );
  const [activeChecklistState, setActiveChecklistState] = useState<{
    schemeId: string;
    highlightWhatsApp?: boolean;
  } | null>(null);
  const [checkedDocsByScheme, setCheckedDocsByScheme] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [helpState, setHelpState] = useState<{
    open: boolean;
    section: 'guide' | 'diagnostics';
  }>({ open: false, section: 'guide' });

  const speech = useSpeechAssistant({
    backendTtsAvailable,
    backendTtsProvider,
  });

  // Persist user's selected spoken language across navigation and sessions
  const handleLanguageChange = useCallback(
    (nextLang: SpokenLanguageCode) => {
      speech.stopSpeaking();
      speech.clearError();
      setLanguage(nextLang);
      setSession((prev) => ({ ...prev, selectedLanguage: nextLang }));
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
      } catch {
        // Ignore storage write failure
      }
    },
    [speech]
  );

  // Probe backend health (discovers Gemini TTS availability & scheme catalog cleanly)
  useEffect(() => {
    let active = true;
    lokaiService.checkHealth().then((health) => {
      if (!active) return;
      setMode(health.mode);
      setBackendTtsAvailable(Boolean(health.ttsAvailable));
      setBackendTtsProvider(health.ttsProvider ?? 'none');
    });
    lokaiService.fetchSchemes().then((list) => {
      if (active && list.length > 0) setSchemes(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const allMatches: EligibilityResult[] = useMemo(
    () => matchSchemesForProfile(session.profile),
    [session.profile]
  );

  const focusedMatches: EligibilityResult[] = useMemo(
    () => getRelevantMatches(session.profile),
    [session.profile]
  );

  const handleSendMessage = useCallback(
    async (rawText: string) => {
      const clean = rawText.trim();
      if (!clean) return;

      speech.clearError();
      speech.stopSpeaking();
      setActiveTab('assistant');

      const userMsg: ChatMessage = {
        id: makeMessageId(),
        role: 'user',
        text: clean,
        timestamp: formatClockTime(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsBusy(true);

      try {
        const response = await lokaiService.sendChatTurn({
          message: clean,
          language,
          session: { ...session, selectedLanguage: language },
        });

        setSession({ ...response.session, selectedLanguage: language });
        setMode(response.mode);

        const assistantId = makeMessageId();
        const assistantMsg: ChatMessage = {
          id: assistantId,
          role: 'assistant',
          text: response.reply, // Always clear English on screen
          spokenText: response.spokenReply, // Always in selected spoken language
          spokenLanguage: language,
          timestamp: formatClockTime(),
          quickReplies: response.quickReplies,
          requiresConfirmation: response.requiresConfirmation,
          privacyWarning: response.privacyWarning,
          uiAction: response.uiAction,
          mode: response.mode,
        };

        setMessages((prev) => [...prev, assistantMsg]);

        if (response.session.profile.requestedCategories.length > 0) {
          setSelectedCategory('all');
        }

        // Speak short assistant turn in the user's currently selected language
        if (speech.autoSpeakReplies) {
          speech.speak(response.spokenReply, language, `msg-${assistantId}`);
        }

        if (response.uiAction?.type === 'open_guide') {
          setDetailSchemeId(null);
          setActiveChecklistState(null);
          setActiveGuideSchemeId(response.uiAction.schemeId);
        } else if (response.uiAction?.type === 'open_checklist') {
          setDetailSchemeId(null);
          setActiveGuideSchemeId(null);
          setActiveChecklistState({
            schemeId: response.uiAction.schemeId,
            highlightWhatsApp: response.uiAction.highlightWhatsApp,
          });
        }
      } finally {
        setIsBusy(false);
      }
    },
    [language, session, speech]
  );

  const handleMicToggle = useCallback(() => {
    if (speech.isListening) {
      speech.stopListening();
      return;
    }
    speech.startListening(language, (transcript) => {
      if (transcript.trim()) {
        void handleSendMessage(transcript);
      }
    });
  }, [handleSendMessage, language, speech]);

  const handleListenGreeting = useCallback(() => {
    speech.speak(
      getSpokenWelcomeGreeting(language),
      language,
      'welcome-greeting'
    );
  }, [language, speech]);

  const handleSpeakMessage = useCallback(
    (msg: ChatMessage) => {
      const textToSpeak =
        msg.spokenLanguage === language && msg.spokenText
          ? msg.spokenText
          : language === 'en-IN'
            ? msg.text
            : msg.spokenText ?? msg.text;
      const localeToUse =
        msg.spokenLanguage === language
          ? language
          : language === 'en-IN'
            ? 'en-IN'
            : language;
      speech.speak(textToSpeak, localeToUse, `msg-${msg.id}`);
    },
    [language, speech]
  );

  const handleRepeatLast = useCallback(() => {
    const lastAssistant = [...messages]
      .reverse()
      .find((m) => m.role === 'assistant');
    if (lastAssistant) {
      handleSpeakMessage(lastAssistant);
    }
  }, [handleSpeakMessage, messages]);

  const handleRestart = useCallback(() => {
    speech.stopListening();
    speech.stopSpeaking();
    speech.clearError();
    setSession(createInitialSession(language));
    setMessages([]);
    setSelectedCategory('all');
    setDetailSchemeId(null);
    setActiveGuideSchemeId(null);
    setActiveChecklistState(null);
  }, [language, speech]);

  const handleToggleCompare = useCallback((schemeId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(schemeId)) {
        return prev.filter((id) => id !== schemeId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), schemeId];
      }
      return [...prev, schemeId];
    });
  }, []);

  const handleToggleChecklistDoc = useCallback(
    (schemeId: string, docId: string) => {
      setCheckedDocsByScheme((prev) => ({
        ...prev,
        [schemeId]: {
          ...(prev[schemeId] ?? {}),
          [docId]: !prev[schemeId]?.[docId],
        },
      }));
    },
    []
  );

  const handleResetChecklistDocs = useCallback((schemeId: string) => {
    setCheckedDocsByScheme((prev) => ({
      ...prev,
      [schemeId]: {},
    }));
  }, []);

  const handleListenScheme = useCallback(
    (result: EligibilityResult, audioPrefix = 'scheme') => {
      speech.speak(
        getSpokenSchemeSummary(result, language),
        language,
        `${audioPrefix}-${result.scheme.id}`
      );
    },
    [language, speech]
  );

  const activeDetailResult = useMemo(
    () =>
      detailSchemeId
        ? allMatches.find((r) => r.scheme.id === detailSchemeId) ?? null
        : null,
    [allMatches, detailSchemeId]
  );

  const activeGuideScheme = useMemo(
    () => schemes.find((s) => s.id === activeGuideSchemeId) ?? null,
    [activeGuideSchemeId, schemes]
  );

  const activeChecklistScheme = useMemo(
    () =>
      activeChecklistState
        ? schemes.find((s) => s.id === activeChecklistState.schemeId) ?? null
        : null,
    [activeChecklistState, schemes]
  );

  const hasConversation = messages.length > 0;
  const activeProviderForLanguage =
    speech.getEffectiveProviderForLanguage(language);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#0E1D38]">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        language={language}
        onLanguageChange={handleLanguageChange}
        onOpenHelp={() => setHelpState({ open: true, section: 'guide' })}
        onOpenDiagnostics={() =>
          setHelpState({ open: true, section: 'diagnostics' })
        }
        schemeCount={schemes.length}
        compareCount={compareIds.length}
        mode={mode}
        activeProviderForLanguage={activeProviderForLanguage}
      />

      <main className="flex-1 no-print">
        {activeTab === 'assistant' && !hasConversation && (
          <VoiceHomeHero
            language={language}
            schemeCount={schemes.length}
            speech={speech}
            onStartConversation={handleSendMessage}
            onMicToggle={handleMicToggle}
            onListenGreeting={handleListenGreeting}
            onExploreAllSchemes={() => setActiveTab('schemes')}
            onOpenDiagnostics={() =>
              setHelpState({ open: true, section: 'diagnostics' })
            }
          />
        )}

        {activeTab === 'assistant' && hasConversation && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Voice & Multi-Turn Conversation */}
              <div className="lg:col-span-5 lg:sticky lg:top-20">
                <ConversationWorkspace
                  messages={messages}
                  profile={session.profile}
                  language={language}
                  isBusy={isBusy}
                  speech={speech}
                  onSendMessage={handleSendMessage}
                  onMicToggle={handleMicToggle}
                  onRepeatLast={handleRepeatLast}
                  onSpeakMessage={handleSpeakMessage}
                  onRestart={handleRestart}
                />
              </div>

              {/* Right Column: Live Rule-Based Eligibility Matches */}
              <div className="lg:col-span-7">
                <SchemeResultsPanel
                  results={focusedMatches}
                  selectedCategory={selectedCategory}
                  onCategoryChange={setSelectedCategory}
                  compareIds={compareIds}
                  onToggleCompare={handleToggleCompare}
                  onViewDetails={(res) => setDetailSchemeId(res.scheme.id)}
                  onOpenGuide={(id) => {
                    setDetailSchemeId(null);
                    setActiveChecklistState(null);
                    setActiveGuideSchemeId(id);
                  }}
                  onOpenChecklist={(id) => {
                    setDetailSchemeId(null);
                    setActiveGuideSchemeId(null);
                    setActiveChecklistState({ schemeId: id });
                  }}
                  onListenScheme={(res) => handleListenScheme(res, 'scheme')}
                  onOpenCompareView={() => setActiveTab('compare')}
                  language={language}
                  speech={speech}
                  title="Matching Schemes for You"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'schemes' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
            <SchemeResultsPanel
              results={allMatches}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              compareIds={compareIds}
              onToggleCompare={handleToggleCompare}
              onViewDetails={(res) => setDetailSchemeId(res.scheme.id)}
              onOpenGuide={(id) => {
                setDetailSchemeId(null);
                setActiveChecklistState(null);
                setActiveGuideSchemeId(id);
              }}
              onOpenChecklist={(id) => {
                setDetailSchemeId(null);
                setActiveGuideSchemeId(null);
                setActiveChecklistState({ schemeId: id });
              }}
              onListenScheme={(res) => handleListenScheme(res, 'scheme')}
              onOpenCompareView={() => setActiveTab('compare')}
              language={language}
              speech={speech}
              title={`All ${schemes.length} Central & Andhra Pradesh Welfare Schemes`}
              showSearchAndLevelFilter
            />
          </div>
        )}

        {activeTab === 'compare' && (
          <SchemeComparisonView
            allResults={allMatches}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            onOpenGuide={(id) => {
              setDetailSchemeId(null);
              setActiveChecklistState(null);
              setActiveGuideSchemeId(id);
            }}
            onOpenChecklist={(id) => {
              setDetailSchemeId(null);
              setActiveGuideSchemeId(null);
              setActiveChecklistState({ schemeId: id });
            }}
            onListenScheme={(res) => handleListenScheme(res, 'compare')}
            language={language}
            speech={speech}
          />
        )}
      </main>

      {/* Clean Civic Footer */}
      <footer className="no-print border-t border-[#E2DACB] bg-[#F3EFE7] mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#475569]">
          <p>{DISCLAIMER_TEXT}</p>
          <p className="whitespace-nowrap shrink-0">
            LokAI · Build for Bharat Hackathon Prototype
          </p>
        </div>
      </footer>

      {/* Scheme Full Details Modal */}
      {activeDetailResult && (
        <SchemeDetailModal
          result={activeDetailResult}
          language={language}
          speech={speech}
          onClose={() => setDetailSchemeId(null)}
          onOpenGuide={(id) => {
            setDetailSchemeId(null);
            setActiveChecklistState(null);
            setActiveGuideSchemeId(id);
          }}
          onOpenChecklist={(id) => {
            setDetailSchemeId(null);
            setActiveGuideSchemeId(null);
            setActiveChecklistState({ schemeId: id });
          }}
        />
      )}

      {/* Step-by-Step Guided Application Modal */}
      {activeGuideScheme && (
        <ApplicationGuideModal
          scheme={activeGuideScheme}
          language={language}
          speech={speech}
          onClose={() => setActiveGuideSchemeId(null)}
          onOpenChecklist={(id) => {
            setActiveGuideSchemeId(null);
            setActiveChecklistState({ schemeId: id });
          }}
        />
      )}

      {/* Scheme-Specific Document Checklist & WhatsApp Modal */}
      {activeChecklistScheme && (
        <DocumentChecklistModal
          scheme={activeChecklistScheme}
          checkedDocs={checkedDocsByScheme[activeChecklistScheme.id] ?? {}}
          onToggleDoc={handleToggleChecklistDoc}
          onResetDocs={handleResetChecklistDocs}
          language={language}
          speech={speech}
          highlightWhatsApp={activeChecklistState?.highlightWhatsApp}
          onClose={() => setActiveChecklistState(null)}
          onOpenGuide={(id) => {
            setActiveChecklistState(null);
            setActiveGuideSchemeId(id);
          }}
        />
      )}

      {/* Help & Voice Diagnostics Modal */}
      {helpState.open && (
        <HelpModal
          speech={speech}
          selectedLanguage={language}
          initialSection={helpState.section}
          onClose={() => setHelpState((prev) => ({ ...prev, open: false }))}
        />
      )}
    </div>
  );
}
