import type { BodyMeasurements, WellnessGoal } from '@/types/p1';

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function calculateBmi(weightKg: number, heightCm: number): number {
  const meters = heightCm / 100;
  if (meters <= 0) return 0;
  return Number((weightKg / (meters * meters)).toFixed(2));
}

export function calculateSaleTotalPaise(
  quantity: number,
  unitPricePaise: number,
  discountPaise: number,
): number {
  const gross = Math.trunc(quantity) * Math.trunc(unitPricePaise);
  return Math.max(0, gross - Math.trunc(discountPaise));
}

/**
 * Computes genuine-sale commission in integer paise from basis points (100 bps = 1%).
 * Never uses floating-point currency math.
 */
export function calculateCommissionPaise(netSalePaise: number, rateBps: number): number {
  if (netSalePaise <= 0 || rateBps <= 0) return 0;
  return Math.trunc((Math.trunc(netSalePaise) * Math.trunc(rateBps)) / 10_000);
}

/**
 * Context-aware interpretation of measurement change based on customer wellness goal.
 * Avoids naively marking every weight or muscle drop as "positive".
 */
export function interpretMetricDelta(
  metric: keyof BodyMeasurements,
  delta: number,
  goal: WellnessGoal,
): { tone: 'positive' | 'neutral' | 'attention'; note: string } {
  if (Math.abs(delta) < 0.05) {
    return { tone: 'neutral', note: 'Stable compared to baseline' };
  }
  if (metric === 'skeletalMusclePct') {
    return delta > 0
      ? { tone: 'positive', note: 'Skeletal muscle ratio improved' }
      : { tone: 'attention', note: 'Muscle % dipped — review protein & strength habits' };
  }
  if (metric === 'bodyFatPct' || metric === 'visceralFat' || metric === 'subcutaneousFatPct') {
    return delta < 0
      ? { tone: 'positive', note: 'Fat metric trending down' }
      : { tone: 'attention', note: 'Fat metric increased — review nutrition balance' };
  }
  if (metric === 'weightKg') {
    if (goal === 'muscle_gain') {
      return delta > 0
        ? { tone: 'positive', note: 'Weight gain aligned with muscle-gain goal' }
        : { tone: 'attention', note: 'Weight dropped during muscle-gain goal' };
    }
    if (goal === 'weight_maintenance') {
      return Math.abs(delta) <= 1.0
        ? { tone: 'positive', note: 'Within healthy maintenance band' }
        : { tone: 'attention', note: 'Weight shifted beyond maintenance range' };
    }
    if (goal === 'fat_loss') {
      return delta < 0
        ? { tone: 'positive', note: 'Weight trending down (verify body fat vs muscle)' }
        : { tone: 'attention', note: 'Weight increased — check hydration & meal timing' };
    }
  }
  if (metric === 'metabolicAge') {
    return delta < 0
      ? { tone: 'positive', note: 'Metabolic age improved' }
      : { tone: 'neutral', note: 'Monitor alongside hydration & sleep' };
  }
  return { tone: 'neutral', note: 'Readings vary with hydration and time of day' };
}
