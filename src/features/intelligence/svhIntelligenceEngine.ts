/**
 * SVH 360 V2 — P8 SVH Intelligence (Deterministic, Zero Paid APIs, Zero Unrestricted SQL)
 * Supports English & Telugu natural-language club queries routed to safe typed analytics functions.
 */
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { getP5Store } from '@/services/p5/p5SyntheticData';
import { formatPaiseToInr } from '@/lib/utils';
import type { AppLanguage } from '@/types/domain';

export interface DailyBriefing {
  generatedAt: string;
  language: AppLanguage;
  headline: string;
  highlights: string[];
  inactiveMembers: Array<{ id: string; name: string; reason: string; priority: 'high' | 'medium' }>;
  renewalRisks: Array<{ membershipId: string; memberName: string; endsOn: string; amountDuePaise: number }>;
  trialConversionRatePct: number;
  retentionRatePct: number;
}

export function generateDailyBriefing(clubId: string, language: AppLanguage = 'en'): DailyBriefing {
  const p1 = getP1Store();
  const p5 = getP5Store();
  const today = new Date().toISOString().slice(0, 10);
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10);
  const sevenDaysAhead = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);

  const customers = p1.customers.filter((c) => c.clubId === clubId);
  const activeCount = customers.filter((c) => c.status === 'active').length;
  const trialCount = customers.filter((c) => c.status === 'trial').length;
  const attendance = p1.attendance.filter((a) => a.clubId === clubId && a.status !== 'voided');

  const inactiveMembers = customers
    .filter((c) => c.status === 'active' && !attendance.some((a) => a.customerId === c.id && a.checkInDate >= sevenDaysAgo))
    .map((c) => ({
      id: c.id,
      name: c.fullName.split(' (')[0] ?? c.fullName,
      reason: 'No check-in in last 7 days',
      priority: 'high' as const,
    }));

  const wallets = p5.wallets.filter((w) => w.clubId === clubId && w.status === 'active');
  const renewalRisks = wallets
    .filter((w) => (w.endsOn >= today && w.endsOn <= sevenDaysAhead) || w.amountDuePaise > 0)
    .map((w) => ({
      membershipId: w.membershipId,
      memberName: w.customerName.split(' (')[0] ?? w.customerName,
      endsOn: w.endsOn,
      amountDuePaise: w.amountDuePaise,
    }));

  const totalDues = wallets.reduce((s, w) => s + w.amountDuePaise, 0);
  const retentionRatePct = customers.length > 0 ? Math.round(((customers.length - inactiveMembers.length) / customers.length) * 100) : 100;
  const trialConversionRatePct = activeCount + trialCount > 0 ? Math.round((activeCount / (activeCount + trialCount)) * 100) : 0;

  const headline =
    language === 'te'
      ? `నేటి క్లబ్ సారాంశం: ${activeCount} యాక్టివ్ సభ్యులు, ${inactiveMembers.length} ఇన్‌యాక్టివ్, బకాయిలు ${formatPaiseToInr(totalDues)}.`
      : `Daily Briefing: ${activeCount} active member(s), ${inactiveMembers.length} inactive alert(s), ${formatPaiseToInr(totalDues)} outstanding dues.`;

  const highlights = [
    language === 'te' ? `రిటెన్షన్ రేటు: ${retentionRatePct}%` : `Retention indicator: ${retentionRatePct}%`,
    language === 'te' ? `ట్రయల్-టు-మెంబర్ మార్పిడి: ${trialConversionRatePct}%` : `Trial conversion ratio: ${trialConversionRatePct}%`,
    language === 'te' ? `పునరుద్ధరణ రిస్క్ సభ్యులు: ${renewalRisks.length}` : `Renewal/dues follow-ups prioritized: ${renewalRisks.length}`,
  ];

  return {
    generatedAt: new Date().toISOString(),
    language,
    headline,
    highlights,
    inactiveMembers,
    renewalRisks,
    trialConversionRatePct,
    retentionRatePct,
  };
}

/** Deterministic Intent Router (NEVER executes or generates raw SQL!) */
export function answerBusinessAssistantQuery(clubId: string, query: string, language: AppLanguage = 'en'): string {
  const lower = query.toLowerCase();
  const briefing = generateDailyBriefing(clubId, language);

  if (/drop table|select\s+\*|delete\s+from|update\s+public|union\s+select/.test(lower)) {
    return 'Security guardrail: SVH Intelligence uses safe deterministic functions only and never executes generated SQL.';
  }
  if (/inactive|absent|నిష్క్రియ|రాని/.test(lower)) {
    return briefing.inactiveMembers.length === 0
      ? (language === 'te' ? 'ప్రస్తుతం ఇన్‌యాక్టివ్ సభ్యులు లేరు.' : 'No inactive active members detected in the past 7 days.')
      : `Inactive follow-up list (${briefing.inactiveMembers.length}): ${briefing.inactiveMembers.map((m) => m.name).join(', ')}.`;
  }
  if (/due|pending|balance|renewal|బకాయి|రెన్యూవల్/.test(lower)) {
    return briefing.renewalRisks.length === 0
      ? 'All active memberships are paid and beyond the 7-day renewal window.'
      : `Renewal / dues attention (${briefing.renewalRisks.length}): ${briefing.renewalRisks.map((r) => `${r.memberName} (${formatPaiseToInr(r.amountDuePaise)} due, ends ${r.endsOn})`).join('; ')}.`;
  }
  if (/conversion|trial|ట్రయల్/.test(lower)) {
    return `Current active-to-trial conversion indicator: ${briefing.trialConversionRatePct}% (retention: ${briefing.retentionRatePct}%).`;
  }
  return `${briefing.headline} ${briefing.highlights.join(' • ')}`;
}

export interface LabelComparisonResult {
  proteinDiffG: number;
  sugarDiffG: number;
  kcalDiff: number;
  summary: string;
}

export function compareNutritionLabels(
  a: { name: string; kcal: number; proteinG: number; sugarG: number },
  b: { name: string; kcal: number; proteinG: number; sugarG: number },
): LabelComparisonResult {
  const proteinDiffG = Number((a.proteinG - b.proteinG).toFixed(1));
  const sugarDiffG = Number((a.sugarG - b.sugarG).toFixed(1));
  const kcalDiff = Number((a.kcal - b.kcal).toFixed(1));
  const higherProtein = proteinDiffG >= 0 ? a.name : b.name;
  const lowerSugar = sugarDiffG <= 0 ? a.name : b.name;
  return {
    proteinDiffG,
    sugarDiffG,
    kcalDiff,
    summary: `Per serving: ${higherProtein} provides more protein (${Math.abs(proteinDiffG)} g diff); ${lowerSugar} has lower sugar (${Math.abs(sugarDiffG)} g diff). Verify physical pack labels.`,
  };
}

/** Voice Command Parser (ALWAYS requires explicit human confirmation before mutating records!) */
export interface ParsedVoiceCommand {
  intent: 'check_in' | 'add_water' | 'query_briefing' | 'unknown';
  rawTranscript: string;
  requiresConfirmation: boolean;
  summary: string;
}

export function parseVoiceCommand(transcript: string): ParsedVoiceCommand {
  const lower = transcript.toLowerCase();
  if (/water|నీరు|పానీ/.test(lower)) {
    return { intent: 'add_water', rawTranscript: transcript, requiresConfirmation: true, summary: 'Confirm: log +1 glass of water in Habit Tracker?' };
  }
  if (/check.?in|attendance|హాజరు/.test(lower)) {
    return { intent: 'check_in', rawTranscript: transcript, requiresConfirmation: true, summary: 'Confirm: record attendance check-in for selected member?' };
  }
  if (/brief|summary|report|సారాంశం/.test(lower)) {
    return { intent: 'query_briefing', rawTranscript: transcript, requiresConfirmation: false, summary: 'Read-only daily club briefing query.' };
  }
  return { intent: 'unknown', rawTranscript: transcript, requiresConfirmation: true, summary: 'Command not recognized — no data modified.' };
}
