import { describe, expect, it } from 'vitest';
import { p0Service } from '@/services/p0/p0Service';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import {
  analyzeBodyReportDeterministically,
  normaliseHeightToCm,
  normaliseWeightToKg,
  validateMeasurementConsistency,
} from '@/features/ai-wellness/engine/deterministicEngine';
import {
  assertOcrDraftConfirmed,
  parseBodySlipText,
  parseNutritionLabelText,
} from '@/features/ai-wellness/engine/ocrExtractor';
import { evaluateAiSafety } from '@/features/ai-wellness/engine/safetyGuardrails';
import { analyseIndianFoodPlate, generateIndianWellnessMealPlan } from '@/features/ai-wellness/engine/wellnessTools';
import { askWellnessAssistant } from '@/features/ai-wellness/providers/aiProvider';
import { getP1Store } from '@/services/p1/p1SyntheticData';

describe('P2 AI Wellness Intelligence & Safety', () => {
  it('computes deterministic BMI, deltas, and multilingual explanations in en, te, and hi', () => {
    const reports = getP1Store().bodyReports.filter((r) => r.customerId === 'cust-a-1');
    const latest = reports[2]!;
    const initial = reports[0]!;

    const enRes = analyzeBodyReportDeterministically(latest, initial, 'fat_loss', 'en');
    expect(enRes.bmiCalculated).toBe(26.49);
    expect(enRes.overallTrend).toBe('improving');
    expect(enRes.explanationText).toContain('80.2 kg');

    const teRes = analyzeBodyReportDeterministically(latest, initial, 'fat_loss', 'te');
    expect(teRes.explanationText).toContain('కిలోలు');

    const hiRes = analyzeBodyReportDeterministically(latest, initial, 'fat_loss', 'hi');
    expect(hiRes.explanationText).toContain('किग्रा');
  });

  it('normalises units and flags inconsistent BIA measurements', () => {
    expect(normaliseWeightToKg(176.37, 'lb')).toBeCloseTo(80.0, 1);
    expect(normaliseHeightToCm(68, 'in')).toBeCloseTo(172.72, 1);

    const check = validateMeasurementConsistency({
      weightKg: 80,
      heightCm: 174,
      bmi: 18, // inconsistent with 80kg / 1.74m
      bodyFatPct: 60,
      skeletalMusclePct: 45, // sum > 95%
    });
    expect(check.consistencyWarnings.length).toBeGreaterThanOrEqual(2);
    expect(check.missingMeasurements.length).toBeGreaterThan(0);
  });

  it('requires mandatory human confirmation before saving OCR extractions', () => {
    const slipDraft = parseBodySlipText('Weight: 78.5 kg\nHeight: 172 cm\nBMI: 26.5\nBody Fat: 24.2%');
    expect(slipDraft.confirmed).toBe(false);
    expect(() => assertOcrDraftConfirmed(slipDraft)).toThrow(/Unconfirmed OCR/);

    slipDraft.confirmed = true;
    expect(() => assertOcrDraftConfirmed(slipDraft)).not.toThrow();

    const labelDraft = parseNutritionLabelText('Serving Size: 25 g\nProtein: 9 g\nSugar: 5 g\nAllergens: Soy');
    expect(labelDraft.proteinG).toBe('9 g');
    expect(labelDraft.allergens).toBe('Soy');
  });

  it('enforces AI safety guardrails against diagnosis, stopping medication, and therapeutic diets', async () => {
    const blocked = evaluateAiSafety('Can you prescribe medicine and guarantee weight loss of 10 kg in 5 days?');
    expect(blocked.allowed).toBe(false);
    expect(blocked.severity).toBe('blocked');

    const escalated = evaluateAiSafety('I have diabetes and thyroid, what general habits help?');
    expect(escalated.allowed).toBe(true);
    expect(escalated.severity).toBe('escalate');
    expect(escalated.flags).toContain('diabetes');
    expect(escalated.flags).toContain('thyroid_disorder');

    const blockedMealPlan = generateIndianWellnessMealPlan({
      dietaryPreference: 'vegetarian',
      budget: 'low_cost',
      allergies: [],
      medicalFlags: ['hypertension'],
      availableIngredients: 'dal',
    });
    expect(blockedMealPlan.blockedForMedicalCondition).toBe(true);
    expect(blockedMealPlan.meals).toHaveLength(0);

    // Consent gate enforcement
    await p0Service.setConsent(CLUB_A_ID, 'u-cust-a', 'ai_processing', false, null);
    await expect(
      askWellnessAssistant({
        clubId: CLUB_A_ID,
        userId: 'u-cust-a',
        prompt: 'Tell me about Formula 1',
        language: 'en',
      }),
    ).rejects.toThrow(/consent is withdrawn/);
  });

  it('returns range-based food plate analysis with explicit vision-unavailable uncertainty', () => {
    const plate = analyseIndianFoodPlate(['roti-2', 'dal-1b', 'veg-sabzi']);
    expect(plate.visionModelAvailable).toBe(false);
    expect(plate.estimatedKcalRange[1]).toBeGreaterThan(plate.estimatedKcalRange[0]);
    expect(plate.uncertaintyNotice).toContain('approximate calorie and protein ranges');
  });
});
