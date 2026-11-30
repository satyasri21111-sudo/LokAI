import { useCallback, useEffect, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Mic,
  MicOff,
  ExternalLink,
  ClipboardCheck,
  MapPin,
  Lightbulb,
  AlertCircle,
} from 'lucide-react';
import type { Scheme, SpokenLanguageCode } from '../types/lokai';
import type { SpeechAssistantState } from '../hooks/useSpeechAssistant';
import { getLanguageShortLabel } from '../utils/languages';
import {
  getSpokenApplicationStep,
  getSpokenGuideCompletion,
} from '../utils/spokenTranslations';
import { isSafeExternalUrl } from '../utils/whatsapp';
import { AudioControlGroup, VoiceWaveform } from './AudioControls';

interface ApplicationGuideModalProps {
  scheme: Scheme;
  language: SpokenLanguageCode;
  speech: SpeechAssistantState;
  onClose: () => void;
  onOpenChecklist: (schemeId: string) => void;
}

export function ApplicationGuideModal({
  scheme,
  language,
  speech,
  onClose,
  onOpenChecklist,
}: ApplicationGuideModalProps) {
  const steps = scheme.applicationWorkflow;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [voiceCommandNotice, setVoiceCommandNotice] = useState<string | null>(null);

  const langLabel = getLanguageShortLabel(language);
  const currentStep = steps[currentIndex];
  const progressPercent = isFinished
    ? 100
    : Math.round(((currentIndex + 1) / steps.length) * 100);
  const audioId = isFinished
    ? `guide-${scheme.id}-done`
    : `guide-${scheme.id}-step-${currentIndex}`;

  const speakCurrentStep = useCallback(() => {
    if (isFinished) {
      speech.speak(getSpokenGuideCompletion(scheme, language), language, audioId);
      return;
    }
    if (currentStep) {
      speech.speak(
        getSpokenApplicationStep(scheme, currentStep, language),
        language,
        audioId
      );
    }
  }, [audioId, currentStep, isFinished, language, scheme, speech]);

  // Stop any playing audio cleanly when switching steps or closing
  useEffect(() => {
    if (speech.autoSpeakReplies) {
      speakCurrentStep();
    }
    return () => {
      speech.stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, isFinished, scheme.id, language]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        speech.stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, speech]);

  const handleNext = useCallback(() => {
    speech.stopSpeaking();
    if (currentIndex < steps.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsFinished(true);
    }
  }, [currentIndex, speech, steps.length]);

  const handlePrevious = useCallback(() => {
    speech.stopSpeaking();
    if (isFinished) {
      setIsFinished(false);
      setCurrentIndex(steps.length - 1);
    } else if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex, isFinished, speech, steps.length]);

  const handleVoiceCommand = () => {
    if (speech.isListening) {
      speech.stopListening();
      return;
    }
    setVoiceCommandNotice(null);
    speech.startListening(language, (transcript) => {
      const cmd = transcript.trim().toLowerCase();
      if (/\b(next|forward|continue|aage|tarvata|adutha|pudhe)\b/.test(cmd)) {
        setVoiceCommandNotice(`Voice command heard: "${transcript}" -> Next step`);
        handleNext();
      } else if (/\b(previous|back|piche|venakki|pin|mage)\b/.test(cmd)) {
        setVoiceCommandNotice(`Voice command heard: "${transcript}" -> Previous step`);
        handlePrevious();
      } else if (/\b(repeat|again|dobara|malli|marubadi|punha)\b/.test(cmd)) {
        setVoiceCommandNotice(`Voice command heard: "${transcript}" -> Repeating step`);
        speakCurrentStep();
      } else if (/\b(stop|quiet|ruko|aapu|niruthu|thamba)\b/.test(cmd)) {
        setVoiceCommandNotice(`Voice command heard: "${transcript}" -> Audio stopped`);
        speech.stopSpeaking();
      } else if (/\b(pause)\b/.test(cmd)) {
        setVoiceCommandNotice(`Voice command heard: "${transcript}" -> Audio paused`);
        speech.pauseSpeaking();
      } else if (/\b(resume|play)\b/.test(cmd)) {
        setVoiceCommandNotice(`Voice command heard: "${transcript}" -> Audio resumed`);
        speech.resumeSpeaking();
      } else if (/\b(finish|done|complete|close)\b/.test(cmd)) {
        setVoiceCommandNotice(`Voice command heard: "${transcript}" -> Finishing guide`);
        setIsFinished(true);
      } else {
        setVoiceCommandNotice(
          `Heard "${transcript}". Say "Next", "Previous", "Repeat", "Pause", or "Stop".`
        );
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1D38]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#FAF8F4] border border-[#D8CFC1] rounded-3xl shadow-xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#E2DACB] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0F6A5C] tabular-nums">
              Step-by-Step Application Guide ·{' '}
              {isFinished
                ? 'Review Complete'
                : `Step ${currentIndex + 1} of ${steps.length}`}{' '}
              · Audio in {langLabel}
            </p>
            <h2
              id="guide-modal-title"
              className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#0E1D38]"
            >
              {scheme.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              speech.stopSpeaking();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] hover:text-[#0E1D38] hover:bg-[#F2EEE6] cursor-pointer shrink-0"
            aria-label="Close application guide"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 bg-[#E2DACB] w-full">
          <div
            className="h-full bg-[#0F6A5C] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-5">
          {/* Audio Playback Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2DACB] rounded-2xl px-4 py-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#475569]">
              {speech.isSpeaking && !speech.isPaused && (
                <VoiceWaveform active={true} tone="teal" />
              )}
              <span>
                Spoken guidance in <strong className="text-[#0E1D38]">{langLabel}</strong>
              </span>
            </div>

            <AudioControlGroup
              speech={speech}
              audioId={audioId}
              onListen={speakCurrentStep}
              languageLabel={langLabel}
            />
          </div>

          {speech.voiceUnavailableNotice && (
            <div
              role="status"
              className="flex items-start gap-2 bg-[#FFF7ED] border border-[#FDBA74] text-[#9A3412] rounded-xl px-4 py-3 text-xs sm:text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{speech.voiceUnavailableNotice}</span>
            </div>
          )}

          {!isFinished && currentStep ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#475569]">
                <span className="font-mono font-medium tabular-nums text-[#0E1D38]">
                  Step {currentStep.stepNumber} / {steps.length}
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0E1D38]">
                  <MapPin className="w-4 h-4 text-[#0F6A5C]" aria-hidden="true" />
                  {currentStep.portalOrOffice}
                </span>
              </div>

              <div className="bg-white border border-[#E2DACB] rounded-2xl p-6 sm:p-7">
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#0E1D38] leading-snug">
                  {currentStep.title}
                </h3>
                <p className="mt-4 text-lg sm:text-xl text-[#1E293B] leading-relaxed">
                  {currentStep.instruction}
                </p>

                {currentStep.tip && (
                  <div className="mt-5 pt-4 border-t border-[#EFEAE0] flex items-start gap-2.5 text-sm sm:text-base text-[#334155]">
                    <Lightbulb
                      className="w-5 h-5 text-[#D95D1E] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p>
                      <strong className="text-[#0E1D38]">Helpful tip:</strong>{' '}
                      {currentStep.tip}
                    </p>
                  </div>
                )}
              </div>

              {/* Voice Command Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F2EEE6] border border-[#E2DACB] rounded-2xl px-4 py-3">
                <div className="text-sm text-[#334155]">
                  <span className="font-semibold text-[#0E1D38]">Voice commands:</span>{' '}
                  Say “Next”, “Previous”, “Repeat”, “Pause”, or “Stop”.
                  {voiceCommandNotice && (
                    <span className="block text-xs text-[#0F6A5C] font-semibold mt-1">
                      {voiceCommandNotice}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleVoiceCommand}
                  disabled={!speech.recognitionSupported}
                  className={`min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 ${
                    speech.isListening
                      ? 'bg-[#B93815] text-white'
                      : 'bg-white text-[#0E1D38] border border-[#D8CFC1] hover:border-[#0F6A5C]'
                  }`}
                >
                  {speech.isListening ? (
                    <>
                      <MicOff className="w-4 h-4" aria-hidden="true" />
                      Listening…
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 text-[#D95D1E]" aria-hidden="true" />
                      Voice Command
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="bg-white border border-[#E2DACB] rounded-2xl p-6 sm:p-7">
              <div className="flex items-center gap-3 text-[#0F6A5C]">
                <CheckCircle2 className="w-7 h-7 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-2xl font-semibold text-[#0E1D38]">
                  Guide Completed — Your Remaining Actions
                </h3>
              </div>

              <p className="mt-3 text-base text-[#334155]">
                You have reviewed all {steps.length} steps for{' '}
                <strong className="text-[#0E1D38]">{scheme.shortName}</strong>.
                <strong className="block mt-2 text-[#9A3412]">
                  Important: Your application has not been submitted yet. Complete final submission on the official government portal or authorized service centre.
                </strong>
              </p>

              <div className="mt-5 pt-4 border-t border-[#EFEAE0]">
                <h4 className="text-sm font-semibold text-[#0E1D38] mb-2">
                  Next steps to apply:
                </h4>
                <ul className="space-y-2 text-sm sm:text-base text-[#334155] list-disc pl-5">
                  <li>
                    Tick off all {scheme.requiredDocuments.length} required documents in the checklist.
                  </li>
                  <li>
                    Apply via:{' '}
                    <strong className="text-[#0E1D38]">{scheme.applicationMethod}</strong>
                  </li>
                  <li>
                    Keep your stamped acknowledgement slip or application ID safely.
                  </li>
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    speech.stopSpeaking();
                    onOpenChecklist(scheme.id);
                  }}
                  className="min-h-[48px] px-5 py-2.5 inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-white bg-[#0F6A5C] hover:bg-[#0B5549] rounded-xl cursor-pointer"
                >
                  <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
                  Open Document Checklist & WhatsApp
                </button>

                {isSafeExternalUrl(scheme.officialWebsite) && (
                  <a
                    href={scheme.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-5 py-2.5 inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[#0E1D38] bg-[#F2EEE6] hover:bg-[#E7E0D3] rounded-xl"
                  >
                    Visit Official Portal
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Step Navigation Footer */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={!isFinished && currentIndex === 0}
              className="min-h-[48px] px-5 py-2.5 inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-[#0E1D38] bg-white border border-[#D8CFC1] rounded-xl hover:bg-[#F2EEE6] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              Previous
            </button>

            {!isFinished ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[48px] px-6 py-2.5 inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-white bg-[#D95D1E] hover:bg-[#BE4E16] rounded-xl cursor-pointer"
              >
                {currentIndex === steps.length - 1 ? 'Finish' : 'Next'}
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  speech.stopSpeaking();
                  onClose();
                }}
                className="min-h-[48px] px-6 py-2.5 inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-white bg-[#0E1D38] hover:bg-[#192D54] rounded-xl cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
