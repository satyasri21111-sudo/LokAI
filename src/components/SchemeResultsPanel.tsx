import { useMemo, useState } from 'react';
import {
  HeartPulse,
  Landmark,
  Sprout,
  Home,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  ShieldAlert,
  HelpCircle,
  XCircle,
  ExternalLink,
  ClipboardCheck,
  BookOpenCheck,
  Scale,
  FileText,
  Search,
  X,
} from 'lucide-react';
import type {
  EligibilityResult,
  GovernmentLevel,
  MatchStatus,
  SchemeCategory,
  SpokenLanguageCode,
} from '../types/lokai';
import type { SpeechAssistantState } from '../hooks/useSpeechAssistant';
import {
  DISCLAIMER_TEXT,
  getCategoryLabel,
  getLanguageShortLabel,
} from '../utils/languages';
import { isSafeExternalUrl } from '../utils/whatsapp';
import { AudioControlGroup } from './AudioControls';

interface SchemeResultsPanelProps {
  results: EligibilityResult[];
  selectedCategory: SchemeCategory | 'all';
  onCategoryChange: (cat: SchemeCategory | 'all') => void;
  compareIds: string[];
  onToggleCompare: (schemeId: string) => void;
  onViewDetails: (result: EligibilityResult) => void;
  onOpenGuide: (schemeId: string) => void;
  onOpenChecklist: (schemeId: string) => void;
  onListenScheme: (result: EligibilityResult) => void;
  onOpenCompareView: () => void;
  language: SpokenLanguageCode;
  speech: SpeechAssistantState;
  title?: string;
  showSearchAndLevelFilter?: boolean;
}

const CATEGORY_FILTERS: { key: SchemeCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'healthcare', label: 'Healthcare' },
  { key: 'pension', label: 'Pension' },
  { key: 'farming', label: 'Farming' },
  { key: 'housing', label: 'Housing' },
  { key: 'education', label: 'Education' },
  { key: 'livelihood', label: 'Livelihood & Family' },
];

function CategoryIcon({ category }: { category: SchemeCategory }) {
  switch (category) {
    case 'healthcare':
      return <HeartPulse className="w-5 h-5 text-[#D95D1E]" aria-hidden="true" />;
    case 'pension':
      return <Landmark className="w-5 h-5 text-[#0F6A5C]" aria-hidden="true" />;
    case 'farming':
      return <Sprout className="w-5 h-5 text-[#157347]" aria-hidden="true" />;
    case 'housing':
      return <Home className="w-5 h-5 text-[#9A3412]" aria-hidden="true" />;
    case 'education':
      return <GraduationCap className="w-5 h-5 text-[#1E3A8A]" aria-hidden="true" />;
    case 'livelihood':
      return <Briefcase className="w-5 h-5 text-[#7C4A03]" aria-hidden="true" />;
  }
}

function StatusDisplay({ status, label }: { status: MatchStatus; label: string }) {
  switch (status) {
    case 'potentially_eligible':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6A5C]">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          {label}
        </span>
      );
    case 'requires_official_verification':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B45309]">
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          {label}
        </span>
      );
    case 'more_info_required':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A]">
          <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          {label}
        </span>
      );
    case 'probably_not_eligible':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#64748B]">
          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          {label}
        </span>
      );
  }
}

export function SchemeResultsPanel({
  results,
  selectedCategory,
  onCategoryChange,
  compareIds,
  onToggleCompare,
  onViewDetails,
  onOpenGuide,
  onOpenChecklist,
  onListenScheme,
  onOpenCompareView,
  language,
  speech,
  title = 'Matching Government Schemes',
  showSearchAndLevelFilter = false,
}: SchemeResultsPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | GovernmentLevel>('all');
  const langLabel = getLanguageShortLabel(language);

  const centralCount = useMemo(
    () => results.filter((r) => r.scheme.governmentLevel === 'central').length,
    [results]
  );
  const stateCount = useMemo(
    () => results.filter((r) => r.scheme.governmentLevel === 'state').length,
    [results]
  );

  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return results.filter((r) => {
      if (selectedCategory !== 'all' && r.scheme.category !== selectedCategory) {
        return false;
      }
      if (levelFilter !== 'all' && r.scheme.governmentLevel !== levelFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          r.scheme.name,
          r.scheme.shortName,
          r.scheme.shortDescription,
          r.scheme.benefitsSummary,
          r.scheme.targetBeneficiaries,
          r.scheme.governmentAuthority,
          ...r.scheme.applicableStates,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });
  }, [levelFilter, results, searchQuery, selectedCategory]);

  return (
    <section aria-label={title} className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0E1D38]">
            {title}
          </h2>
          <p className="text-sm text-[#475569] mt-1">{DISCLAIMER_TEXT}</p>
        </div>

        {compareIds.length >= 2 && (
          <button
            type="button"
            onClick={onOpenCompareView}
            className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#0E1D38] rounded-xl hover:bg-[#192D54] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Scale className="w-4 h-4" aria-hidden="true" />
            Compare Selected ({compareIds.length})
          </button>
        )}
      </div>

      {/* Search & Government Level Controls (Directory View) */}
      {showSearchAndLevelFilter && (
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="scheme-search-input" className="sr-only">
              Search government schemes
            </label>
            <input
              id="scheme-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by scheme, benefit, or group (e.g. Vidya, LPG, farmer)…"
              className="w-full min-h-[44px] pl-10 pr-9 py-2 text-sm text-[#0E1D38] bg-white border border-[#D8CFC1] rounded-xl placeholder:text-[#64748B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0E1D38] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter by government level"
            className="inline-flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-xl self-start"
          >
            <button
              type="button"
              onClick={() => setLevelFilter('all')}
              className={`min-h-[38px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                levelFilter === 'all'
                  ? 'bg-white text-[#0E1D38] font-semibold shadow-2xs'
                  : 'text-[#475569] hover:text-[#0E1D38]'
              }`}
            >
              All ({results.length})
            </button>
            <button
              type="button"
              onClick={() => setLevelFilter('central')}
              className={`min-h-[38px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                levelFilter === 'central'
                  ? 'bg-white text-[#0E1D38] font-semibold shadow-2xs'
                  : 'text-[#475569] hover:text-[#0E1D38]'
              }`}
            >
              Central ({centralCount})
            </button>
            <button
              type="button"
              onClick={() => setLevelFilter('state')}
              className={`min-h-[38px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                levelFilter === 'state'
                  ? 'bg-white text-[#0E1D38] font-semibold shadow-2xs'
                  : 'text-[#475569] hover:text-[#0E1D38]'
              }`}
            >
              Andhra Pradesh ({stateCount})
            </button>
          </div>
        </div>
      )}

      {/* Category Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter schemes by category"
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        <div className="inline-flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-xl">
          {CATEGORY_FILTERS.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(cat.key)}
                className={`min-h-[40px] px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0E1D38] font-semibold shadow-2xs'
                    : 'text-[#475569] hover:text-[#0E1D38]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Count */}
      <p className="text-xs font-medium text-[#64748B] tabular-nums">
        Showing {filteredResults.length} of {results.length} scheme
        {results.length === 1 ? '' : 's'}
      </p>

      {/* Results List */}
      {filteredResults.length === 0 ? (
        <div className="bg-white border border-[#E2DACB] rounded-2xl p-8 text-center text-[#475569]">
          <p className="text-base font-semibold text-[#0E1D38]">
            No schemes match this filter.
          </p>
          <p className="text-sm mt-1">
            Try clearing your search or switching to “All” to explore all Central and Andhra Pradesh schemes.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredResults.map((result) => {
            const { scheme } = result;
            const isCompared = compareIds.includes(scheme.id);
            const authorityLabel =
              scheme.governmentLevel === 'central'
                ? 'Government of India (Central)'
                : `Government of ${scheme.applicableStates.join(', ')}`;

            return (
              <article
                key={scheme.id}
                className="bg-white border border-[#E2DACB] rounded-2xl p-5 sm:p-6 shadow-2xs hover:border-[#C5B9A4] transition-all"
              >
                {/* Clean Metadata Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#475569]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CategoryIcon category={scheme.category} />
                    <span className="font-semibold text-[#0E1D38]">
                      {getCategoryLabel(scheme.category)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{authorityLabel}</span>
                    <span aria-hidden="true" className="hidden sm:inline">
                      ·
                    </span>
                    <span className="hidden sm:inline tabular-nums">
                      Verified {scheme.lastVerifiedDate}
                    </span>
                  </div>

                  <StatusDisplay status={result.status} label={result.statusLabel} />
                </div>

                {/* Title, Target Beneficiaries & Verified Benefit */}
                <h3 className="mt-3 font-display text-xl sm:text-2xl font-semibold text-[#0E1D38] leading-snug">
                  {scheme.name}
                </h3>

                <p className="mt-2 text-sm sm:text-base text-[#475569]">
                  {scheme.shortDescription}
                </p>

                <div className="mt-3 space-y-1.5 text-sm sm:text-base">
                  <p className="font-semibold text-[#0E1D38]">
                    Benefit:{' '}
                    <span className="font-medium text-[#1E293B]">
                      {scheme.benefitsSummary}
                    </span>
                  </p>
                  <p className="text-xs sm:text-sm text-[#475569]">
                    <span className="font-semibold text-[#0E1D38]">Who it is for:</span>{' '}
                    {scheme.targetBeneficiaries}
                  </p>
                </div>

                {/* Clear Eligibility Breakdown */}
                <div className="mt-4 pt-4 border-t border-[#EFEAE0] grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  {result.reasonsMatched.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-[#0E1D38] mb-1.5">
                        Why this result applies
                      </h4>
                      <ul className="space-y-1 text-[#334155] list-disc pl-5">
                        {result.reasonsMatched.map((reason, i) => (
                          <li key={i}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.unmetConditions.length > 0 ? (
                    <div>
                      <h4 className="font-semibold text-[#9A3412] mb-1.5">
                        Important conditions not met
                      </h4>
                      <ul className="space-y-1 text-[#9A3412] list-disc pl-5">
                        {result.unmetConditions.map((cond, i) => (
                          <li key={i}>{cond}</li>
                        ))}
                      </ul>
                    </div>
                  ) : result.missingInformation.length > 0 ? (
                    <div>
                      <h4 className="font-semibold text-[#1E3A8A] mb-1.5">
                        Missing information
                      </h4>
                      <ul className="space-y-1 text-[#334155] list-disc pl-5">
                        {result.missingInformation.map((info, i) => (
                          <li key={i}>{info}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div>
                      <h4 className="font-semibold text-[#0F6A5C] mb-1.5">
                        Recommended next action
                      </h4>
                      <p className="text-[#334155]">{result.nextSteps[0]}</p>
                    </div>
                  )}
                </div>

                {/* Transparent Verification Notice */}
                <p className="mt-3 text-xs text-[#64748B]">
                  {scheme.requiresFurtherVerification && (
                    <span className="font-semibold text-[#B45309] mr-1.5">
                      Requires further verification:
                    </span>
                  )}
                  {scheme.verificationNote}
                </p>

                {/* Audio Playback Controls in Selected Language */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFEAE0]">
                  <AudioControlGroup
                    speech={speech}
                    audioId={`scheme-${scheme.id}`}
                    onListen={() => onListenScheme(result)}
                    languageLabel={langLabel}
                    compact
                  />

                  {isSafeExternalUrl(scheme.officialWebsite) && (
                    <a
                      href={scheme.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-2.5 py-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F6A5C] hover:underline whitespace-nowrap shrink-0"
                    >
                      Official Website
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                </div>

                {/* Primary Functional Action Buttons */}
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenGuide(scheme.id)}
                    className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#D95D1E] hover:bg-[#BE4E16] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
                    How to Apply
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenChecklist(scheme.id)}
                    className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 text-sm font-semibold text-white bg-[#0F6A5C] hover:bg-[#0B5549] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                    Checklist
                  </button>

                  <button
                    type="button"
                    onClick={() => onViewDetails(result)}
                    className="min-h-[44px] px-4 py-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E1D38] bg-[#F3EFE7] hover:bg-[#E7E0D3] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-[#0E1D38]" aria-hidden="true" />
                    View Details
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleCompare(scheme.id)}
                    aria-pressed={isCompared}
                    className={`min-h-[44px] px-3.5 py-2 inline-flex items-center gap-1.5 text-sm font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCompared
                        ? 'bg-[#0E1D38] text-white border-[#0E1D38]'
                        : 'bg-white text-[#0E1D38] border-[#D8CFC1] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <Scale className="w-4 h-4" aria-hidden="true" />
                    {isCompared ? 'Selected' : 'Compare'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
