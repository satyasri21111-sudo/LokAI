import {
  BookOpenCheck,
  ClipboardCheck,
  ExternalLink,
  X,
  Plus,
} from 'lucide-react';
import type { EligibilityResult, SpokenLanguageCode } from '../types/lokai';
import type { SpeechAssistantState } from '../hooks/useSpeechAssistant';
import {
  DISCLAIMER_TEXT,
  getCategoryLabel,
  getLanguageShortLabel,
} from '../utils/languages';
import { isSafeExternalUrl } from '../utils/whatsapp';
import { AudioControlGroup } from './AudioControls';

interface SchemeComparisonViewProps {
  allResults: EligibilityResult[];
  compareIds: string[];
  onToggleCompare: (schemeId: string) => void;
  onOpenGuide: (schemeId: string) => void;
  onOpenChecklist: (schemeId: string) => void;
  onListenScheme: (result: EligibilityResult) => void;
  language: SpokenLanguageCode;
  speech: SpeechAssistantState;
}

export function SchemeComparisonView({
  allResults,
  compareIds,
  onToggleCompare,
  onOpenGuide,
  onOpenChecklist,
  onListenScheme,
  language,
  speech,
}: SchemeComparisonViewProps) {
  const langLabel = getLanguageShortLabel(language);

  const activeResults =
    compareIds.length > 0
      ? allResults.filter((r) => compareIds.includes(r.scheme.id))
      : allResults.slice(0, 2);

  const availableToAdd = allResults.filter(
    (r) => !activeResults.some((a) => a.scheme.id === r.scheme.id)
  );

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-semibold text-[#0E1D38]">
          Compare Government Schemes
        </h1>
        <p className="mt-1 text-sm text-[#475569]">{DISCLAIMER_TEXT}</p>
      </div>

      {/* Add schemes to compare */}
      {availableToAdd.length > 0 && activeResults.length < 4 && (
        <div className="mb-6 bg-white border border-[#E2DACB] rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#475569] mb-2.5">
            Add another scheme to compare (up to 4):
          </p>
          <div className="flex flex-wrap gap-2">
            {availableToAdd.map((r) => (
              <button
                key={r.scheme.id}
                type="button"
                onClick={() => onToggleCompare(r.scheme.id)}
                className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-[#0E1D38] bg-[#FAF8F4] border border-[#D8CFC1] hover:border-[#0F6A5C] rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#0F6A5C]" aria-hidden="true" />
                {r.scheme.shortName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Side-by-Side Comparison Grid */}
      <div className="overflow-x-auto bg-white border border-[#E2DACB] rounded-3xl shadow-2xs">
        <table className="w-full min-w-[680px] text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E2DACB] bg-[#FAF8F4]">
              <th className="p-4 text-xs font-semibold text-[#475569] w-44 align-top">
                Comparison Factor
              </th>
              {activeResults.map((res) => (
                <th key={res.scheme.id} className="p-4 align-top">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#475569]">
                        {res.scheme.governmentLevel === 'central'
                          ? 'Central Govt'
                          : res.scheme.applicableStates.join(', ')}{' '}
                        · {getCategoryLabel(res.scheme.category)}
                      </p>
                      <h2 className="mt-1 font-display text-lg font-semibold text-[#0E1D38]">
                        {res.scheme.shortName}
                      </h2>
                    </div>
                    {activeResults.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onToggleCompare(res.scheme.id)}
                        aria-label={`Remove ${res.scheme.shortName} from comparison`}
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#0E1D38] hover:bg-[#EFEAE0] cursor-pointer"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EFEAE0] text-sm">
            <tr>
              <td className="p-4 font-semibold text-[#0E1D38] align-top">
                Preliminary Status
              </td>
              {activeResults.map((res) => (
                <td key={res.scheme.id} className="p-4 font-semibold text-[#0E1D38] align-top">
                  {res.statusLabel}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#0E1D38] align-top">
                Audio Summary
              </td>
              {activeResults.map((res) => (
                <td key={res.scheme.id} className="p-4 align-top">
                  <AudioControlGroup
                    speech={speech}
                    audioId={`compare-${res.scheme.id}`}
                    onListen={() => onListenScheme(res)}
                    languageLabel={langLabel}
                    compact
                  />
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#0E1D38] align-top">
                Key Benefit
              </td>
              {activeResults.map((res) => (
                <td key={res.scheme.id} className="p-4 text-[#334155] align-top">
                  {res.scheme.benefitsSummary}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#0E1D38] align-top">
                Target Beneficiaries
              </td>
              {activeResults.map((res) => (
                <td key={res.scheme.id} className="p-4 text-[#334155] align-top">
                  {res.scheme.targetBeneficiaries}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#0E1D38] align-top">
                Applicable States
              </td>
              {activeResults.map((res) => (
                <td key={res.scheme.id} className="p-4 text-[#334155] align-top">
                  {res.scheme.applicableStates.includes('ALL')
                    ? 'All India (Central)'
                    : res.scheme.applicableStates.join(', ')}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#0E1D38] align-top">
                Required Documents
              </td>
              {activeResults.map((res) => (
                <td key={res.scheme.id} className="p-4 text-[#334155] align-top">
                  <ul className="list-disc pl-4 space-y-1">
                    {res.scheme.requiredDocuments.map((doc) => (
                      <li key={doc.id}>{doc.name}</li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#0E1D38] align-top">
                How to Apply
              </td>
              {activeResults.map((res) => (
                <td key={res.scheme.id} className="p-4 text-[#334155] align-top">
                  {res.scheme.applicationMethod}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-semibold text-[#0E1D38] align-top">
                Actions
              </td>
              {activeResults.map((res) => (
                <td key={res.scheme.id} className="p-4 align-top">
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenGuide(res.scheme.id)}
                      className="min-h-[44px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-[#D95D1E] hover:bg-[#BE4E16] rounded-xl cursor-pointer"
                    >
                      <BookOpenCheck className="w-4 h-4" aria-hidden="true" />
                      How to Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenChecklist(res.scheme.id)}
                      className="min-h-[44px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-[#0F6A5C] hover:bg-[#0B5549] rounded-xl cursor-pointer"
                    >
                      <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                      Checklist
                    </button>
                    {isSafeExternalUrl(res.scheme.officialWebsite) && (
                      <a
                        href={res.scheme.officialWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] inline-flex items-center justify-center gap-1 text-xs font-medium text-[#0F6A5C] hover:underline"
                      >
                        Official Website
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
