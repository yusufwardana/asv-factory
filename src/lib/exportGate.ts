export type ExportCheckState = 'pending' | 'passed' | 'failed';

export interface ExportGateInput {
  preflightFailCount: number;
  verificationState: ExportCheckState;
  verificationValid: boolean;
  similarityState: ExportCheckState;
  highRiskSimilarity: boolean;
  similarityOverrideAcknowledged: boolean;
  hasLiveText: boolean;
  assetType: string;
  humanReviewed: boolean;
  approvedForExport: boolean;
}

export interface ExportGateDecision {
  allowed: boolean;
  reasons: string[];
}

/**
 * Single source of truth for export eligibility.
 * Unknown or unfinished checks fail closed.
 */
export function evaluateExportGate(input: ExportGateInput): ExportGateDecision {
  const reasons: string[] = [];

  if (input.preflightFailCount > 0) {
    reasons.push('Resolve all blocking preflight failures.');
  }
  if (input.verificationState !== 'passed' || !input.verificationValid) {
    reasons.push(input.verificationState === 'failed'
      ? 'Export verification failed.'
      : 'Wait for successful export verification.');
  }
  if (input.similarityState !== 'passed') {
    reasons.push(input.similarityState === 'failed'
      ? 'Similarity scan is unavailable or failed.'
      : 'Wait for the catalog similarity scan to finish.');
  }
  if (input.highRiskSimilarity && !input.similarityOverrideAcknowledged) {
    reasons.push('Acknowledge the high-risk similarity review before exporting.');
  }
  if (input.hasLiveText && input.assetType === 'icon-sheet') {
    reasons.push('Remove or outline live text before exporting an icon sheet.');
  }
  if (!input.humanReviewed) {
    reasons.push('Complete the human quality review.');
  }
  if (!input.approvedForExport) {
    reasons.push('Explicit export approval is required.');
  }

  return { allowed: reasons.length === 0, reasons };
}
