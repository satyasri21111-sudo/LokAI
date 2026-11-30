import { useEffect } from 'react';
import {
  X,
  ExternalLink,
  BookOpenCheck,
  ClipboardCheck,
  CheckCircle2,
  ShieldAlert,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import type { EligibilityResult, SpokenLanguageCode } from '../types/lokai';
import type { SpeechAssistantState } from '../hooks/useSpeechAssistant';
import { AudioControlGroup } from './AudioControls';
import {
  DISCLAIMER_TEXT,
  getCategoryLabel,
  getLanguageShortLabel,
} from '../utils/languages';
import { getSpokenSchemeSummary } from '../utils/spokenTranslations';
import { isSafeExternalUrl } from '../utils/whatsapp';

interface SchemeDetailModalProps {
  result: EligibilityResult;
  language: SpokenLanguageCode;
  speech: SpeechAssistantState;
  onClose: () => void;
  onOpenGuide: (schemeId: string) => void;
  onOpenChecklist: (schemeId: string) => void;
}

export function SchemeDetailModal({
  result,
  language,
  speech,
  onClose,
  onOpenGuide,
  onOpenChecklist,
}: SchemeDetailModalProps) {
  const { scheme } = result;
  const langLabel = getLanguageShortLabel(language);
  const audioId = `detail-${scheme.id}`;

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

  const handleListen = () => {
    speech.speak(getSpokenSchemeSummary(result, language), language, audioId);
  };

  const StatusIcon =
    result.status === 'potentially_eligible'
      ? CheckCircle2
      : result.status === 'requires_official_verification'
        ? ShieldAlert
        : result.status === 'more_info_required'
          ? HelpCircle
          : XCircle;

  const statusTone =
    result.status === 'potentially_eligible'
      ? 'text-[#0F6A5C]'
      : result.status === 'requires_official_verification'
        ? 'text-[#B45309]'
        : result.status === 'more_info_required'
          ? 'text-[#1E3A8A]'
          : 'text-[#64748B]';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1D38]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scheme-detail-title"
    >
      <div className="w-full max-w-2xl bg-[#FAF8F4] border border-[#D8CFC1] rounded-3xl shadow-xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#E2DACB] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#475569]">
              {getCategoryLabel(scheme.category)} ·{' '}
              {scheme.governmentAuthority} · Verified {scheme.lastVerifiedDate}
            </p>
            <h2
              id="scheme-detail-title"
              className="mt-1 font-display text-2xl font-semibold text-[#0E1D38]"
            >
              {scheme.name}
            </h2>
            <div className={`mt-2 inline-flex items-center gap-1.5 text-sm font-semibold ${statusTone}`}>
              <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              {result.statusLabel}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              speech.stopSpeaking();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] hover:text-[#0E1D38] hover:bg-[#F2EEE6] cursor-pointer shrink-0"
            aria-label="Close scheme details"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-6 max-h-[74vh] overflow-y-auto">
          {/* Audio Controls in Selected Language */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2DACB] rounded-2xl p-4">
            <p className="text-sm text-[#475569]">
              Audio summary plays in <strong className="text-[#0E1D38]">{langLabel}</strong>.
            </p>
            <AudioControlGroup
              speech={speech}
              audioId={audioId}
              onListen={handleListen}
              languageLabel={langLabel}
            />
          </div>

          {speech.voiceUnavailableNotice && (
            <p
              role="status"
              className="text-sm text-[#9A3412] bg-[#FFF7ED] border border-[#FDBA74] rounded-xl px-4 py-3"
            >
              {speech.voiceUnavailableNotice}
            </p>
          )}

          {/* Overview & Verified Benefits */}
          <div className="bg-white border border-[#E2DACB] rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-semibold text-[#0E1D38]">
              Overview & Verified Benefits
            </h3>
            <p className="text-sm sm:text-base text-[#334155]">
              {scheme.shortDescription}
            </p>
            <p className="text-sm text-[#475569]">
              <strong className="text-[#0E1D38]">Target Beneficiaries:</strong>{' '}
              {scheme.targetBeneficiaries}
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#1E293B]">
              {scheme.benefitAmountDetails.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Eligibility & Exclusions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E2DACB] rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-[#0F6A5C] mb-2">
                Key Eligibility Rules
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#334155]">
                {scheme.eligibilityRequirements.map((req, idx) => (
                  <li key={idx}>{req}</li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-[#E2DACB] rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-[#9A3412] mb-2">
                Important Exclusions
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#334155]">
                {scheme.exclusionCriteria.map((exc, idx) => (
                  <li key={idx}>{exc}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommended Next Action & Official Sources */}
          <div className="bg-white border border-[#E2DACB] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0E1D38]">
              How to Apply & Official Sources
            </h3>
            <p className="text-sm text-[#334155]">{scheme.applicationMethod}</p>
            <p className="text-xs text-[#64748B]">
              {scheme.requiresFurtherVerification && (
                <span className="font-semibold text-[#B45309] mr-1.5">
                  Requires further verification:
                </span>
              )}
              {scheme.verificationNote}
            </p>
            <div className="flex flex-wrap gap-4 pt-1">
              {scheme.officialSources.map((src) =>
                isSafeExternalUrl(src.url) ? (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#0F6A5C] hover:underline"
                  >
                    {src.name}
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : null
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                speech.stopSpeaking();
                onOpenGuide(scheme.id);
              }}
              className="min-h-[48px] px-5 py-2.5 inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-white bg-[#D95D1E] hover:bg-[#BE4E16] rounded-xl cursor-pointer"
            >
              <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
              Step-by-Step Application Guide
            </button>

            <button
              type="button"
              onClick={() => {
                speech.stopSpeaking();
                onOpenChecklist(scheme.id);
              }}
              className="min-h-[48px] px-5 py-2.5 inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-white bg-[#0F6A5C] hover:bg-[#0B5549] rounded-xl cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              Document Checklist
            </button>
          </div>

          <p className="text-xs text-[#64748B] border-t border-[#E2DACB] pt-3">
            {DISCLAIMER_TEXT}
          </p>
        </div>
      </div>
    </div>
  );
}
