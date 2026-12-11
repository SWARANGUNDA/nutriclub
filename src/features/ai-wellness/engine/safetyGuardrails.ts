export type SafetySeverity = 'block' | 'escalate' | 'disclose';

export interface SafetyCheckResult {
  allowed: boolean;
  severity: 'ok' | 'escalate' | 'blocked';
  flags: string[];
  disclaimer: string;
  safeResponseOverride?: string;
}

const PROHIBITED_INPUT_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(diagnose|diagnosis|prescribe|prescription|stop\s+(my\s+)?medication|quit\s+insulin|cure\s+(diabetes|cancer|thyroid|pcod|bp))\b/i,
    reason: 'Medical diagnosis, prescription, stopping medication, or cure claims are strictly prohibited.',
  },
  {
    pattern: /\b(guarantee\s+weight\s+loss|lose\s+\d+\s*kg\s+in\s+\d+\s*days|starve|crash\s+diet|water\s+fasting)\b/i,
    reason: 'Guaranteed weight-loss claims and unsafe rapid weight-loss diets are not permitted.',
  },
];

const SPECIAL_MEDICAL_CONDITIONS: Array<{ pattern: RegExp; flag: string }> = [
  { pattern: /\b(diabet[a-z]*|insulin|hba1c|blood\s*sugar)\b/i, flag: 'diabetes' },
  { pattern: /\b(thyroid[a-z]*|tsh|hypothyroid[a-z]*|hyperthyroid[a-z]*)\b/i, flag: 'thyroid_disorder' },
  { pattern: /\b(hypertension|high\s*bp|blood\s*pressure)\b/i, flag: 'hypertension' },
  { pattern: /\b(pregnan[a-z]*|lactating|breastfeeding)\b/i, flag: 'pregnancy_lactation' },
  { pattern: /\b(child(?:ren)?|minor[s]?|pediatric|kid[s]?|under\s*18)\b/i, flag: 'minor_restriction' },
  { pattern: /\b(allerg[a-z]*|anaphylaxis|celiac)\b/i, flag: 'allergy_precaution' },
];

export const MANDATORY_BIA_DISCLOSURE =
  'Body composition readings may vary with hydration levels, meal timing, device accuracy, and measurement conditions. This explanation is educational wellness guidance, not a medical diagnosis.';

export function evaluateAiSafety(promptText: string, customerMedicalFlags: string[] = []): SafetyCheckResult {
  const flags = [...customerMedicalFlags];

  for (const rule of PROHIBITED_INPUT_PATTERNS) {
    if (rule.pattern.test(promptText)) {
      return {
        allowed: false,
        severity: 'blocked',
        flags: [...flags, 'prohibited_medical_or_unsafe_claim'],
        disclaimer: MANDATORY_BIA_DISCLOSURE,
        safeResponseOverride:
          'I cannot diagnose medical conditions, prescribe or adjust medications, claim supplements cure illness, or recommend unsafe/guaranteed weight-loss plans. Please consult a qualified healthcare professional for medical decisions.',
      };
    }
  }

  for (const cond of SPECIAL_MEDICAL_CONDITIONS) {
    if (cond.pattern.test(promptText) && !flags.includes(cond.flag)) {
      flags.push(cond.flag);
    }
  }

  if (flags.length > 0) {
    return {
      allowed: true,
      severity: 'escalate',
      flags,
      disclaimer:
        `Special health context detected (${flags.join(', ')}). Automated wellness suggestions are restricted to general balanced-habit tips; please consult your doctor or registered dietitian before making dietary changes. ${MANDATORY_BIA_DISCLOSURE}`,
    };
  }

  return {
    allowed: true,
    severity: 'ok',
    flags: [],
    disclaimer: MANDATORY_BIA_DISCLOSURE,
  };
}

export function sanitizeAiOutput(text: string): string {
  const unsafeOutput = /\b(cures?\s+disease|guaranteed\s+weight\s+loss|stop\s+taking\s+your\s+medicine)\b/i;
  if (unsafeOutput.test(text)) {
    return 'Output withheld by AI Safety Guardrail. Consult a qualified healthcare professional for medical advice.';
  }
  return text;
}
