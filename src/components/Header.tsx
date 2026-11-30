import {
  Globe,
  HelpCircle,
  Scale,
  BookOpen,
  MessageSquare,
} from 'lucide-react';
import type { ActiveAudioProvider, SpokenLanguageCode } from '../types/lokai';
import {
  DEMO_MODE_NOTICE,
  getLanguageShortLabel,
  SUPPORTED_LANGUAGES,
} from '../utils/languages';

export type ActiveTab = 'assistant' | 'schemes' | 'compare';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  language: SpokenLanguageCode;
  onLanguageChange: (lang: SpokenLanguageCode) => void;
  onOpenHelp: () => void;
  onOpenDiagnostics: () => void;
  schemeCount: number;
  compareCount: number;
  mode: 'demo' | 'gemini';
  activeProviderForLanguage: ActiveAudioProvider;
}

export function Header({
  activeTab,
  onTabChange,
  language,
  onLanguageChange,
  onOpenHelp,
  onOpenDiagnostics,
  schemeCount,
  compareCount,
  mode,
  activeProviderForLanguage,
}: HeaderProps) {
  const spokenLabel = getLanguageShortLabel(language);

  const audioCapabilityText =
    activeProviderForLanguage === 'browser'
      ? `${spokenLabel} voice ready (device voice)`
      : activeProviderForLanguage === 'backend_gemini'
        ? `${spokenLabel} voice ready (cloud multilingual audio)`
        : `${spokenLabel} audio unavailable on this browser in demo mode`;

  return (
    <div className="no-print">
      <header className="sticky top-0 z-30 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#E2DACB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand mark */}
          <button
            type="button"
            onClick={() => onTabChange('assistant')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="LokAI Home"
          >
            <svg
              width="34"
              height="34"
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="36" height="36" rx="10" fill="#0E1D38" />
              <circle cx="18" cy="18" r="4.5" fill="#D95D1E" />
              <path
                d="M11.5 13.5C9.5 16 9.5 20 11.5 22.5M24.5 13.5C26.5 16 26.5 20 24.5 22.5"
                stroke="#FAF8F4"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="M7.5 10.5C4.5 14.8 4.5 21.2 7.5 25.5M28.5 10.5C31.5 14.8 31.5 21.2 28.5 25.5"
                stroke="#1E9E89"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-display text-xl font-semibold tracking-tight text-[#0E1D38]">
              LokAI
            </span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]"
          >
            <button
              type="button"
              onClick={() => onTabChange('assistant')}
              className={`min-h-[44px] inline-flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'assistant'
                  ? 'border-[#0F6A5C] text-[#0E1D38] font-semibold'
                  : 'border-transparent hover:text-[#0E1D38]'
              }`}
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              Assistant
            </button>
            <button
              type="button"
              onClick={() => onTabChange('schemes')}
              className={`min-h-[44px] inline-flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'schemes'
                  ? 'border-[#0F6A5C] text-[#0E1D38] font-semibold'
                  : 'border-transparent hover:text-[#0E1D38]'
              }`}
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              Schemes ({schemeCount})
            </button>
            <button
              type="button"
              onClick={() => onTabChange('compare')}
              className={`min-h-[44px] inline-flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'compare'
                  ? 'border-[#0F6A5C] text-[#0E1D38] font-semibold'
                  : 'border-transparent hover:text-[#0E1D38]'
              }`}
            >
              <Scale className="w-4 h-4" aria-hidden="true" />
              Compare{compareCount > 0 ? ` (${compareCount})` : ''}
            </button>
          </nav>

          {/* Zone 3: Prominent Spoken Language Selector (English letters only) & Help */}
          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="lokai-language-select" className="sr-only">
              Select spoken audio language
            </label>
            <div className="relative flex items-center">
              <Globe
                className="w-4 h-4 text-[#0F6A5C] absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="lokai-language-select"
                value={language}
                onChange={(e) =>
                  onLanguageChange(e.target.value as SpokenLanguageCode)
                }
                className="min-h-[44px] pl-9 pr-8 py-2 text-sm font-semibold text-[#0E1D38] bg-white border border-[#0F6A5C]/35 rounded-xl cursor-pointer hover:border-[#0F6A5C] transition-colors max-w-[198px] truncate shadow-2xs"
                title="Choose the language LokAI listens and speaks in"
              >
                {SUPPORTED_LANGUAGES.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onOpenHelp}
              className="min-h-[44px] min-w-[44px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-[#0E1D38] bg-white border border-[#D8CFC1] rounded-xl hover:bg-[#F3EFE7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Help and voice diagnostics"
            >
              <HelpCircle className="w-4 h-4 text-[#0F6A5C]" aria-hidden="true" />
              <span className="hidden sm:inline">Help</span>
            </button>
          </div>
        </div>
      </header>

      {/* Non-sticky operational strip: Spoken language clarity + honest audio provider note */}
      <div className="bg-[#F3EFE7] border-b border-[#E2DACB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs sm:text-sm text-[#475569]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#0E1D38]">
            <span>
              <span className="font-semibold">Spoken Audio:</span> {spokenLabel}
            </span>
            <span aria-hidden="true" className="text-[#94A3B8]">
              ·
            </span>
            <span>
              <span className="font-semibold">Screen Text:</span> English
            </span>
            <span aria-hidden="true" className="hidden md:inline text-[#94A3B8]">
              ·
            </span>
            <button
              type="button"
              onClick={onOpenDiagnostics}
              className="text-xs font-medium text-[#0F6A5C] hover:underline cursor-pointer"
            >
              {audioCapabilityText}
            </button>
          </div>

          {mode === 'demo' ? (
            <p className="text-[#7C4A03] text-xs font-medium" role="status">
              {DEMO_MODE_NOTICE}
            </p>
          ) : (
            <p className="text-[#0F6A5C] text-xs font-medium" role="status">
              Multilingual cloud speech & local rule-based eligibility active.
            </p>
          )}
        </div>
      </div>

      {/* Mobile navigation strip (below header, non-sticky) */}
      <div className="md:hidden bg-white border-b border-[#E2DACB] px-4 py-2">
        <div className="grid grid-cols-3 gap-1.5 bg-[#F3EFE7] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => onTabChange('assistant')}
            className={`min-h-[44px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'assistant'
                ? 'bg-white text-[#0E1D38] shadow-2xs'
                : 'text-[#475569]'
            }`}
          >
            Assistant
          </button>
          <button
            type="button"
            onClick={() => onTabChange('schemes')}
            className={`min-h-[44px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'schemes'
                ? 'bg-white text-[#0E1D38] shadow-2xs'
                : 'text-[#475569]'
            }`}
          >
            Schemes ({schemeCount})
          </button>
          <button
            type="button"
            onClick={() => onTabChange('compare')}
            className={`min-h-[44px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'compare'
                ? 'bg-white text-[#0E1D38] shadow-2xs'
                : 'text-[#475569]'
            }`}
          >
            Compare ({compareCount})
          </button>
        </div>
      </div>
    </div>
  );
}
