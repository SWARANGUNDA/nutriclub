import { calculateBmi, interpretMetricDelta } from '@/services/p1/p1Math';
import { MANDATORY_BIA_DISCLOSURE } from '@/features/ai-wellness/engine/safetyGuardrails';
import type { AppLanguage } from '@/types/domain';
import type { BodyMeasurements, BodyReport, WellnessGoal } from '@/types/p1';

export interface MetricDeltaSummary {
  key: keyof BodyMeasurements;
  label: string;
  current: number;
  previous: number | null;
  absoluteDelta: number | null;
  percentDelta: number | null;
  tone: 'positive' | 'neutral' | 'attention';
  note: string;
}

export interface DeterministicAnalysisResult {
  bmiCalculated: number;
  consistencyWarnings: string[];
  missingMeasurements: string[];
  deltas: MetricDeltaSummary[];
  overallTrend: 'improving' | 'stable' | 'needs_attention';
  explanationText: string;
  disclosure: string;
}

const LABELS: Array<{ key: keyof BodyMeasurements; label: string }> = [
  { key: 'weightKg', label: 'Weight (kg)' },
  { key: 'bmi', label: 'BMI' },
  { key: 'bodyFatPct', label: 'Body Fat (%)' },
  { key: 'visceralFat', label: 'Visceral Fat' },
  { key: 'subcutaneousFatPct', label: 'Subcutaneous Fat (%)' },
  { key: 'bmrKcal', label: 'BMR (kcal/day)' },
  { key: 'metabolicAge', label: 'Metabolic Age' },
  { key: 'skeletalMusclePct', label: 'Skeletal Muscle (%)' },
];

export function normaliseWeightToKg(value: number, unit: 'kg' | 'lb'): number {
  return unit === 'lb' ? Number((value * 0.45359237).toFixed(2)) : Number(value.toFixed(2));
}

export function normaliseHeightToCm(value: number, unit: 'cm' | 'in'): number {
  return unit === 'in' ? Number((value * 2.54).toFixed(2)) : Number(value.toFixed(2));
}

export function validateMeasurementConsistency(m: Partial<BodyMeasurements>): {
  consistencyWarnings: string[];
  missingMeasurements: string[];
} {
  const consistencyWarnings: string[] = [];
  const missingMeasurements: string[] = [];

  for (const field of LABELS) {
    const val = m[field.key];
    if (val === undefined || val === null || Number.isNaN(val)) {
      missingMeasurements.push(field.label);
    }
  }

  if (m.weightKg && m.heightCm && m.bmi) {
    const expectedBmi = calculateBmi(m.weightKg, m.heightCm);
    if (Math.abs(expectedBmi - m.bmi) > 1.5) {
      consistencyWarnings.push(
        `Reported BMI (${m.bmi}) differs from calculated BMI (${expectedBmi}) for ${m.weightKg} kg / ${m.heightCm} cm.`,
      );
    }
  }

  if (m.bodyFatPct && m.skeletalMusclePct && m.bodyFatPct + m.skeletalMusclePct > 95) {
    consistencyWarnings.push(
      'Sum of Body Fat % and Skeletal Muscle % exceeds plausible physiological range (>95%). Re-check slip values.',
    );
  }

  return { consistencyWarnings, missingMeasurements };
}

export function analyzeBodyReportDeterministically(
  current: BodyReport,
  previous: BodyReport | null,
  goal: WellnessGoal,
  language: AppLanguage,
): DeterministicAnalysisResult {
  const bmiCalculated = calculateBmi(current.measurements.weightKg, current.measurements.heightCm);
  const { consistencyWarnings, missingMeasurements } = validateMeasurementConsistency(current.measurements);

  const deltas: MetricDeltaSummary[] = LABELS.map((item) => {
    const currVal = current.measurements[item.key];
    const prevVal = previous ? previous.measurements[item.key] : null;
    const absDelta = prevVal !== null ? Number((currVal - prevVal).toFixed(2)) : null;
    const pctDelta =
      prevVal !== null && Math.abs(prevVal) > 0.001
        ? Number((((currVal - prevVal) / prevVal) * 100).toFixed(2))
        : null;
    const interp =
      absDelta !== null
        ? interpretMetricDelta(item.key, absDelta, goal)
        : { tone: 'neutral' as const, note: 'Baseline reading recorded' };

    return {
      key: item.key,
      label: item.label,
      current: currVal,
      previous: prevVal,
      absoluteDelta: absDelta,
      percentDelta: pctDelta,
      tone: interp.tone,
      note: interp.note,
    };
  });

  const positives = deltas.filter((d) => d.tone === 'positive').length;
  const attentions = deltas.filter((d) => d.tone === 'attention').length;
  const overallTrend: DeterministicAnalysisResult['overallTrend'] =
    positives > attentions ? 'improving' : attentions > positives ? 'needs_attention' : 'stable';

  const wDelta = deltas.find((d) => d.key === 'weightKg')?.absoluteDelta;
  const bfDelta = deltas.find((d) => d.key === 'bodyFatPct')?.absoluteDelta;
  const smDelta = deltas.find((d) => d.key === 'skeletalMusclePct')?.absoluteDelta;

  const explanationText = buildReviewedTemplateExplanation({
    language,
    weightKg: current.measurements.weightKg,
    bmiCalculated,
    bodyFatPct: current.measurements.bodyFatPct,
    visceralFat: current.measurements.visceralFat,
    skeletalMusclePct: current.measurements.skeletalMusclePct,
    wDelta,
    bfDelta,
    smDelta,
    overallTrend,
  });

  return {
    bmiCalculated,
    consistencyWarnings,
    missingMeasurements,
    deltas,
    overallTrend,
    explanationText,
    disclosure: MANDATORY_BIA_DISCLOSURE,
  };
}

function buildReviewedTemplateExplanation(params: {
  language: AppLanguage;
  weightKg: number;
  bmiCalculated: number;
  bodyFatPct: number;
  visceralFat: number;
  skeletalMusclePct: number;
  wDelta: number | null | undefined;
  bfDelta: number | null | undefined;
  smDelta: number | null | undefined;
  overallTrend: 'improving' | 'stable' | 'needs_attention';
}): string {
  const { language, weightKg, bmiCalculated, bodyFatPct, visceralFat, skeletalMusclePct, wDelta, bfDelta, smDelta, overallTrend } =
    params;

  const formatDelta = (val: number | null | undefined, unit: string) =>
    val === null || val === undefined ? 'N/A' : `${val > 0 ? '+' : ''}${val}${unit}`;

  if (language === 'te') {
    return [
      `మీ ప్రస్తుత శరీర విశ్లేషణ సారాంశం: బరువు ${weightKg} కిలోలు (మార్పు: ${formatDelta(wDelta, ' కిలోలు')}), BMI ${bmiCalculated}, శరీర కొవ్వు ${bodyFatPct}% (మార్పు: ${formatDelta(bfDelta, '%')}), విసెరల్ ఫ్యాట్ ${visceralFat}, మరియు అస్థిపంజర కండరాల శాతం ${skeletalMusclePct}% (మార్పు: ${formatDelta(smDelta, '%')}).`,
      overallTrend === 'improving'
        ? 'మీ కొలతలు మీ వెల్‌నెస్ లక్ష్యం వైపు సానుకూల పురోగతిని చూపుతున్నాయి. రోజువారీ ప్రోటీన్, నీరు మరియు సమతుల్య ఆహారాన్ని కొనసాగించండి.'
        : 'మీ కొలతలు స్థిరంగా ఉన్నాయి లేదా అదనపు శ్రద్ధ అవసరం కావచ్చు. హైడ్రేషన్, నిద్ర మరియు మీ కోచ్ సూచనలను సమీక్షించండి.',
      'గమనిక: శరీర విశ్లేషణ రీడింగ్‌లు నీటి శాతం మరియు పరికర పరిస్థితులపై ఆధారపడి మారవచ్చు. ఇది వైద్య నిర్ధారణ కాదు.',
    ].join(' ');
  }

  if (language === 'hi') {
    return [
      `आपकी वर्तमान बॉडी कंपोज़िशन रिपोर्ट का सारांश: वजन ${weightKg} किग्रा (बदलाव: ${formatDelta(wDelta, ' किग्रा')}), BMI ${bmiCalculated}, बॉडी फैट ${bodyFatPct}% (बदलाव: ${formatDelta(bfDelta, '%')}), विसरल फैट ${visceralFat}, और स्केलेटल मसल ${skeletalMusclePct}% (बदलाव: ${formatDelta(smDelta, '%')})।`,
      overallTrend === 'improving'
        ? 'आपके माप आपके वेलनेस लक्ष्य की दिशा में सकारात्मक प्रगति दिखाते हैं। संतुलित आहार, पर्याप्त प्रोटीन और पानी का सेवन जारी रखें।'
        : 'आपके माप स्थिर हैं या इन्हें थोड़ा और ध्यान देने की आवश्यकता है। हाइड्रेशन, नींद और संतुलित भोजन की आदतों की समीक्षा करें।',
      'अस्वीकरण: बॉडी कंपोज़िशन रीडिंग हाइड्रेशन और डिवाइस की स्थिति के अनुसार बदल सकती हैं। यह कोई चिकित्सीय निदान नहीं है।',
    ].join(' ');
  }

  return [
    `Current summary: Weight ${weightKg} kg (${formatDelta(wDelta, ' kg')}), calculated BMI ${bmiCalculated}, Body Fat ${bodyFatPct}% (${formatDelta(bfDelta, '%')}), Visceral Fat ${visceralFat}, and Skeletal Muscle ${skeletalMusclePct}% (${formatDelta(smDelta, '%')}).`,
    overallTrend === 'improving'
      ? 'Your readings indicate positive momentum toward your wellness goal. Keep up consistent hydration, balanced meals, and regular check-ins.'
      : overallTrend === 'needs_attention'
        ? 'Some readings warrant gentle review with your coach—focus on hydration, protein adequacy, fibre-rich vegetables, and sleep quality.'
        : 'Your composition metrics are currently stable compared to your reference reading.',
    MANDATORY_BIA_DISCLOSURE,
  ].join(' ');
}
