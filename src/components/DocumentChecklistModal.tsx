import { useEffect, useMemo, useState } from 'react';
import {
  X,
  RotateCcw,
  Printer,
  MessageCircle,
  Copy,
  Check,
  ExternalLink,
  BookOpenCheck,
  AlertCircle,
} from 'lucide-react';
import type { Scheme, SpokenLanguageCode } from '../types/lokai';
import type { SpeechAssistantState } from '../hooks/useSpeechAssistant';
import {
  buildWhatsAppChecklistMessage,
  buildWhatsAppShareUrl,
  isSafeExternalUrl,
} from '../utils/whatsapp';
import { DISCLAIMER_TEXT, getLanguageShortLabel } from '../utils/languages';
import { getSpokenDocumentChecklist } from '../utils/spokenTranslations';
import { AudioControlGroup } from './AudioControls';

interface DocumentChecklistModalProps {
  scheme: Scheme;
  checkedDocs: Record<string, boolean>;
  onToggleDoc: (schemeId: string, docId: string) => void;
  onResetDocs: (schemeId: string) => void;
  language: SpokenLanguageCode;
  speech: SpeechAssistantState;
  highlightWhatsApp?: boolean;
  onClose: () => void;
  onOpenGuide: (schemeId: string) => void;
}

export function DocumentChecklistModal({
  scheme,
  checkedDocs,
  onToggleDoc,
  onResetDocs,
  language,
  speech,
  highlightWhatsApp = false,
  onClose,
  onOpenGuide,
}: DocumentChecklistModalProps) {
  const [copied, setCopied] = useState(false);
  const [showMessagePreview, setShowMessagePreview] = useState(highlightWhatsApp);

  const langLabel = getLanguageShortLabel(language);
  const audioId = `checklist-${scheme.id}`;

  const totalCount = scheme.requiredDocuments.length;
  const readyCount = scheme.requiredDocuments.filter(
    (d) => checkedDocs[d.id]
  ).length;
  const percent = totalCount > 0 ? Math.round((readyCount / totalCount) * 100) : 0;

  const whatsappMessage = useMemo(
    () => buildWhatsAppChecklistMessage(scheme, checkedDocs),
    [scheme, checkedDocs]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppShareUrl(whatsappMessage),
    [whatsappMessage]
  );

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

  const handleListenChecklist = () => {
    speech.speak(
      getSpokenDocumentChecklist(scheme, language),
      language,
      audioId
    );
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setShowMessagePreview(true);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1D38]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checklist-modal-title"
    >
      <div className="print-only-container w-full max-w-2xl bg-[#FAF8F4] border border-[#D8CFC1] rounded-3xl shadow-xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#E2DACB] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0F6A5C] tabular-nums">
              Scheme Document Checklist · {readyCount} of {totalCount} ready ({percent}%)
            </p>
            <h2
              id="checklist-modal-title"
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
            className="no-print min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] hover:text-[#0E1D38] hover:bg-[#F2EEE6] cursor-pointer shrink-0"
            aria-label="Close document checklist"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Completion Progress Bar */}
        <div className="h-1.5 bg-[#E2DACB] w-full no-print">
          <div
            className="h-full bg-[#0F6A5C] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Audio & Utility Controls (never auto-plays long checklist without click!) */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2.5 bg-white border border-[#E2DACB] rounded-2xl p-3.5">
            <AudioControlGroup
              speech={speech}
              audioId={audioId}
              onListen={handleListenChecklist}
              languageLabel={langLabel}
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="min-h-[44px] px-3.5 py-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#0E1D38] bg-[#FAF8F4] border border-[#D8CFC1] hover:bg-[#F2EEE6] rounded-xl cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                Print
              </button>

              <button
                type="button"
                onClick={() => onResetDocs(scheme.id)}
                className="min-h-[44px] px-3.5 py-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] bg-[#FAF8F4] border border-[#D8CFC1] hover:text-[#0E1D38] hover:bg-[#F2EEE6] rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          {speech.voiceUnavailableNotice && (
            <div
              role="status"
              className="no-print flex items-start gap-2 bg-[#FFF7ED] border border-[#FDBA74] text-[#9A3412] rounded-xl px-4 py-3 text-xs sm:text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{speech.voiceUnavailableNotice}</span>
            </div>
          )}

          {/* Interactive Document Checklist Items */}
          <div className="space-y-3">
            {scheme.requiredDocuments.map((doc) => {
              const checked = Boolean(checkedDocs[doc.id]);
              return (
                <label
                  key={doc.id}
                  className={`flex items-start gap-3.5 p-4 rounded-2xl border transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[#ECF6F4] border-[#0F6A5C]/45'
                      : 'bg-white border-[#E2DACB] hover:border-[#C5B9A4]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleDoc(scheme.id, doc.id)}
                    className="mt-1 w-5 h-5 accent-[#0F6A5C] rounded cursor-pointer shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={`text-base font-semibold ${
                          checked ? 'line-through text-[#475569]' : 'text-[#0E1D38]'
                        }`}
                      >
                        {doc.name}
                      </span>
                      <span className="text-xs font-medium text-[#475569]">
                        {doc.mandatory ? 'Required' : 'If applicable'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-[#334155]">
                      {doc.simpleExplanation}
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Where to get: {doc.whereToGet}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>

          {/* WhatsApp Share Section (User-Initiated Only) */}
          <div className="no-print bg-white border border-[#D8CFC1] rounded-2xl p-5">
            <h3 className="text-base font-semibold text-[#0E1D38]">
              Save or Share This Checklist on WhatsApp
            </h3>
            <p className="text-sm text-[#475569] mt-1">
              Includes scheme name, required documents, application steps, and the official portal link. WhatsApp only opens when you tap the button below.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-5 py-2.5 inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-white bg-[#157347] hover:bg-[#115E3A] rounded-xl transition-colors"
              >
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
                Send Checklist to WhatsApp
              </a>

              <button
                type="button"
                onClick={handleCopyMessage}
                className="min-h-[48px] px-4 py-2.5 inline-flex items-center gap-2 text-sm font-semibold text-[#0E1D38] bg-[#F2EEE6] hover:bg-[#E7E0D3] rounded-xl cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#0F6A5C]" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    Copy Message
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowMessagePreview((v) => !v)}
                className="min-h-[44px] px-3 py-2 text-xs font-semibold text-[#475569] hover:text-[#0E1D38] cursor-pointer"
              >
                {showMessagePreview ? 'Hide preview' : 'Preview message'}
              </button>
            </div>

            {showMessagePreview && (
              <pre className="mt-4 p-4 bg-[#FAF8F4] border border-[#E2DACB] rounded-xl text-xs text-[#1E293B] whitespace-pre-wrap font-sans leading-relaxed max-h-52 overflow-y-auto">
                {whatsappMessage}
              </pre>
            )}
          </div>

          {/* Bottom Footer Links */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                speech.stopSpeaking();
                onOpenGuide(scheme.id);
              }}
              className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 text-sm font-semibold text-[#D95D1E] hover:underline cursor-pointer"
            >
              <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
              Open Step-by-Step Application Guide
            </button>

            {isSafeExternalUrl(scheme.officialWebsite) && (
              <a
                href={scheme.officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F6A5C] hover:underline"
              >
                Official Website
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            )}
          </div>

          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E2DACB]">
            {DISCLAIMER_TEXT}
          </p>
        </div>
      </div>
    </div>
  );
}
