import {
  normaliseHeightToCm,
  normaliseWeightToKg,
  validateMeasurementConsistency,
} from '@/features/ai-wellness/engine/deterministicEngine';
import type { BodyMeasurements } from '@/types/p1';

export interface OcrBodyDraft {
  rawText: string;
  extracted: Partial<BodyMeasurements>;
  consistencyWarnings: string[];
  missingMeasurements: string[];
  requiresHumanConfirmation: true;
  confirmed: boolean;
}

export interface NutritionLabelDraft {
  rawText: string;
  servingSize: string;
  energyKcal: string;
  proteinG: string;
  carbohydratesG: string;
  totalFatG: string;
  sugarG: string;
  fibreG: string;
  sodiumMg: string;
  ingredients: string;
  allergens: string;
  requiresHumanConfirmation: true;
  confirmed: boolean;
}

export async function runBrowserOcr(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Unsupported image format. Upload JPEG, PNG, or WebP.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('Image exceeds 4 MB limit for browser OCR.');
  }

  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const {
      data: { text },
    } = await worker.recognize(file);
    return text;
  } finally {
    await worker.terminate();
  }
}

function extractNumber(text: string, regex: RegExp): number | undefined {
  const match = text.match(regex);
  if (!match?.[1]) return undefined;
  const parsed = Number.parseFloat(match[1]);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseBodySlipText(rawText: string): OcrBodyDraft {
  const extracted: Partial<BodyMeasurements> = {};

  const weightLb = extractNumber(rawText, /weight[:\s-]*(\d+(?:\.\d+)?)\s*(?:lb|lbs)/i);
  const weightKg = extractNumber(rawText, /weight[:\s-]*(\d+(?:\.\d+)?)\s*(?:kg)?/i);
  if (weightLb !== undefined) {
    extracted.weightKg = normaliseWeightToKg(weightLb, 'lb');
  } else if (weightKg !== undefined) {
    extracted.weightKg = normaliseWeightToKg(weightKg, 'kg');
  }

  const heightIn = extractNumber(rawText, /height[:\s-]*(\d+(?:\.\d+)?)\s*(?:in|inch)/i);
  const heightCm = extractNumber(rawText, /height[:\s-]*(\d+(?:\.\d+)?)\s*(?:cm)?/i);
  if (heightIn !== undefined) {
    extracted.heightCm = normaliseHeightToCm(heightIn, 'in');
  } else if (heightCm !== undefined) {
    extracted.heightCm = normaliseHeightToCm(heightCm, 'cm');
  }

  const bmi = extractNumber(rawText, /bmi[:\s-]*(\d+(?:\.\d+)?)/i);
  if (bmi !== undefined) extracted.bmi = bmi;

  const bodyFat = extractNumber(rawText, /body\s*fat[:\s-]*(\d+(?:\.\d+)?)/i);
  if (bodyFat !== undefined) extracted.bodyFatPct = bodyFat;

  const visceral = extractNumber(rawText, /visceral\s*fat[:\s-]*(\d+(?:\.\d+)?)/i);
  if (visceral !== undefined) extracted.visceralFat = visceral;

  const subFat = extractNumber(rawText, /subcutaneous\s*fat[:\s-]*(\d+(?:\.\d+)?)/i);
  if (subFat !== undefined) extracted.subcutaneousFatPct = subFat;

  const bmr = extractNumber(rawText, /bmr[:\s-]*(\d{3,4})/i);
  if (bmr !== undefined) extracted.bmrKcal = Math.round(bmr);

  const metAge = extractNumber(rawText, /metabolic\s*age[:\s-]*(\d{2,3})/i);
  if (metAge !== undefined) extracted.metabolicAge = Math.round(metAge);

  const muscle = extractNumber(rawText, /(?:skeletal\s*)?muscle[:\s-]*(\d+(?:\.\d+)?)/i);
  if (muscle !== undefined) extracted.skeletalMusclePct = muscle;

  const { consistencyWarnings, missingMeasurements } = validateMeasurementConsistency(extracted);

  return {
    rawText,
    extracted,
    consistencyWarnings,
    missingMeasurements,
    requiresHumanConfirmation: true,
    confirmed: false,
  };
}

export function parseNutritionLabelText(rawText: string): NutritionLabelDraft {
  const grab = (regex: RegExp) => rawText.match(regex)?.[1]?.trim() ?? '';
  return {
    rawText,
    servingSize: grab(/serving\s*size[:\s-]*([^\n]+)/i),
    energyKcal: grab(/(?:energy|calories)[:\s-]*(\d+(?:\.\d+)?\s*(?:kcal|cal)?)/i),
    proteinG: grab(/protein[:\s-]*(\d+(?:\.\d+)?\s*g?)/i),
    carbohydratesG: grab(/(?:carbohydrates?|carbs)[:\s-]*(\d+(?:\.\d+)?\s*g?)/i),
    totalFatG: grab(/(?:total\s*)?fat[:\s-]*(\d+(?:\.\d+)?\s*g?)/i),
    sugarG: grab(/sugars?[:\s-]*(\d+(?:\.\d+)?\s*g?)/i),
    fibreG: grab(/(?:dietary\s*)?fib(?:er|re)[:\s-]*(\d+(?:\.\d+)?\s*g?)/i),
    sodiumMg: grab(/sodium[:\s-]*(\d+(?:\.\d+)?\s*mg?)/i),
    ingredients: grab(/ingredients?[:\s-]*([^\n]+)/i),
    allergens: grab(/allergens?[:\s-]*([^\n]+)/i),
    requiresHumanConfirmation: true,
    confirmed: false,
  };
}

export function assertOcrDraftConfirmed<T extends { confirmed: boolean }>(draft: T): T {
  if (!draft.confirmed) {
    throw new Error('Unconfirmed OCR extraction cannot be saved. Human verification is mandatory.');
  }
  return draft;
}
