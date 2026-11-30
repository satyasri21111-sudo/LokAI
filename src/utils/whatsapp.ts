import type { Scheme } from '../types/lokai';

export function buildWhatsAppChecklistMessage(
  scheme: Scheme,
  checkedDocIds: Record<string, boolean>
): string {
  const readyDocs: string[] = [];
  const remainingDocs: string[] = [];

  for (const doc of scheme.requiredDocuments) {
    const label = `${doc.name}${doc.mandatory ? ' (Required)' : ' (If applicable)'}`;
    if (checkedDocIds[doc.id]) {
      readyDocs.push(`[Done] ${label}`);
    } else {
      remainingDocs.push(`[ ] ${label}`);
    }
  }

  const stepsPreview = scheme.applicationWorkflow
    .map((step) => `${step.stepNumber}. ${step.title} (${step.portalOrOffice})`)
    .join('\n');

  const lines: string[] = [
    `*LokAI — Document & Application Checklist*`,
    ``,
    `*Scheme:* ${scheme.name}`,
    `*Benefit:* ${scheme.benefitsSummary}`,
    ``,
    `*Required Documents:*`,
    ...remainingDocs,
    ...readyDocs,
    ``,
    `*How to Apply:*`,
    stepsPreview,
    ``,
    `*Official Portal:* ${scheme.officialWebsite}`,
    ``,
    `_Note: LokAI provides preliminary guidance only. Verify final eligibility on the official government portal or authorized service centre._`,
  ];

  return lines.join('\n');
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
