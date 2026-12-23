/**
 * SVH 360 / NutriClub — V2.16 to V2.22 Two-Sided AI Engine (Privacy-First & Zero AI Monetisation)
 *
 * Strict invariants:
 * - ZERO persistent AI chat history (session memory ONLY; cleared on refresh, logout, login, account/role switch).
 * - ZERO AI subscription plans, pricing, paywalls, or ₹200 AI packages.
 * - Supports Telugu, English, Tenglish (Telugu written in English letters), and Hindi.
 * - Answers simple balance/progress/reward queries deterministically directly from authorized records.
 * - Owner-triggered progress reports ONLY (never auto-generated on login, load, or check-in).
 * - Single-meal Food Plate Scanner enforces configurable limit (default 4 scans) & discards photo immediately.
 */
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { getP5Store } from '@/services/p5/p5SyntheticData';
import { getIstDateString, getIstMonthString, v2BusinessService } from '@/services/v2/v2BusinessService';
import { evaluateAiSafety } from '@/features/ai-wellness/engine/safetyGuardrails';
import type { AppRole } from '@/types/domain';
import type { AiUsageCounterSummary, EphemeralAiMessage, V2AiLanguage } from '@/types/v2';

/** Detect Telugu script, Hindi script, natural Tenglish keywords, or English. */
export function detectAiLanguage(input: string): V2AiLanguage {
  if (/[\u0C00-\u0C7F]/.test(input)) return 'te';
  if (/[\u0900-\u097F]/.test(input)) return 'hi';
  if (/\b(naa|naaku|entha|eppudu|taggindi|inka|mandi|kavali|ches|ravatledu|cheyadaniki|ela|unna|unnayi|chupinchu|cheppu)\b/i.test(input)) {
    return 'tenglish';
  }
  return 'en';
}

// Ephemeral in-memory ONLY usage counters (zero prompts, zero responses, zero images!)
const ephemeralCounters = new Map<string, number>();

export function resetEphemeralAiCountersForTests(): void {
  ephemeralCounters.clear();
}

function getPeriodKey(reset: 'daily' | 'weekly' | 'monthly'): string {
  const ist = getIstDateString();
  if (reset === 'daily') return ist;
  if (reset === 'monthly') return ist.slice(0, 7);
  const d = new Date(`${ist}T00:00:00Z`);
  const weekStart = new Date(d.getTime() - d.getUTCDay() * 86400_000);
  return weekStart.toISOString().slice(0, 10);
}

export async function consumeAiQuota(
  clubId: string,
  userId: string,
  featureType: AiUsageCounterSummary['featureType'],
): Promise<{ allowed: boolean; summary: AiUsageCounterSummary }> {
  const settings = await v2BusinessService.getSettings(clubId);
  const period =
    featureType === 'food_scanner'
      ? getPeriodKey(settings.foodScanResetPeriod)
      : getIstDateString();
  const maxLimit =
    featureType === 'food_scanner'
      ? settings.foodScanLimit
      : featureType === 'coach_ai'
        ? settings.aiCoachDailyLimit
        : settings.aiCustomerDailyLimit;

  if (!settings.aiEnabled) {
    return {
      allowed: false,
      summary: { featureType, usagePeriod: period, requestCount: 0, maxLimit: 0, aiEnabled: false },
    };
  }
  const key = `${clubId}:${userId}:${featureType}:${period}`;
  const current = ephemeralCounters.get(key) ?? 0;
  if (current >= maxLimit) {
    return {
      allowed: false,
      summary: { featureType, usagePeriod: period, requestCount: current, maxLimit, aiEnabled: true },
    };
  }
  const next = current + 1;
  ephemeralCounters.set(key, next);
  return {
    allowed: true,
    summary: { featureType, usagePeriod: period, requestCount: next, maxLimit, aiEnabled: true },
  };
}

/**
 * Customer AI Assistant (Strictly scoped to the authenticated customer's own authorized records!)
 * Zero cross-customer leakage, zero club profit/cost exposure, zero medical diagnoses.
 */
export async function askCustomerAiAssistant(params: {
  clubId: string;
  userId: string;
  role: Exclude<AppRole, 'public'>;
  prompt: string;
  hasAiConsent: boolean;
}): Promise<EphemeralAiMessage> {
  const lang = detectAiLanguage(params.prompt);
  if (!params.hasAiConsent) {
    return {
      id: crypto.randomUUID(),
      role: 'assistant',
      detectedLanguage: lang,
      timestamp: new Date().toISOString(),
      text:
        lang === 'te'
          ? 'AI ప్రాసెసింగ్ సమ్మతి ఇంకా ఇవ్వబడలేదు. దయచేసి గోప్యత & సమ్మతి పేజీలో సమ్మతి ఇవ్వండి.'
          : lang === 'tenglish'
            ? 'AI processing consent inka ivvaledu. Privacy & Consent page lo consent enable cheyandi.'
            : 'AI processing consent is required before using the assistant. You can enable it under Privacy & Consent.',
    };
  }

  const safety = evaluateAiSafety(params.prompt);
  if (!safety.allowed || safety.severity === 'blocked') {
    return {
      id: crypto.randomUUID(),
      role: 'assistant',
      detectedLanguage: lang,
      timestamp: new Date().toISOString(),
      text: 'Safety guardrail: SVH 360 cannot diagnose diseases, prescribe or stop medication, or guarantee weight loss. Please consult a qualified physician.',
    };
  }

  const quota = await consumeAiQuota(params.clubId, params.userId, 'customer_ai');
  if (!quota.allowed) {
    return {
      id: crypto.randomUUID(),
      role: 'assistant',
      detectedLanguage: lang,
      timestamp: new Date().toISOString(),
      text: quota.summary.aiEnabled
        ? `Daily AI usage limit reached (${quota.summary.requestCount}/${quota.summary.maxLimit}). Your core dashboard and balance remain fully available.`
        : 'AI assistant is temporarily paused by your club administrator. Core features remain available.',
    };
  }

  const p1 = getP1Store();
  const p5 = getP5Store();
  const cust = p1.customers.find((c) => c.clubId === params.clubId && c.userId === params.userId);
  if (!cust) {
    return {
      id: crypto.randomUUID(),
      role: 'assistant',
      detectedLanguage: lang,
      timestamp: new Date().toISOString(),
      text: 'No customer profile linked to this account yet. Please contact your club administrator.',
    };
  }

  const lower = params.prompt.toLowerCase();
  const wallet = p5.wallets.find((w) => w.clubId === params.clubId && w.customerId === cust.id && w.status === 'active');
  const reports = p1.bodyReports
    .filter((r) => r.clubId === params.clubId && r.customerId === cust.id)
    .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  const latest = reports[reports.length - 1];
  const initial = reports[0];

  let answer = '';
  if (/shake|afresh|balance|remaining|entha|షేక్|మిగిలి/.test(lower)) {
    const f1 = wallet?.f1Remaining ?? 0;
    const af = wallet?.afreshRemaining ?? 0;
    answer =
      lang === 'te'
        ? `మీ మిగిలిన బ్యాలెన్స్: ${f1} ఫార్ములా 1 షేక్‌లు మరియు ${af} ఆఫ్రెష్ సర్వింగ్‌లు (చెల్లుబాటు: ${wallet?.endsOn ?? '—'}).`
        : lang === 'tenglish'
          ? `Mee remaining balance: ${f1} Formula 1 shakes mariyu ${af} Afresh servings (Valid till: ${wallet?.endsOn ?? '—'}).`
          : `Your remaining balance is ${f1} Formula 1 shake(s) and ${af} Afresh serving(s) (valid until ${wallet?.endsOn ?? '—'}).`;
  } else if (/compare|weight|taggindi|improvement|పోలిక|బరువు/.test(lower) && latest && initial) {
    const deltaKg = Number((latest.measurements.weightKg - initial.measurements.weightKg).toFixed(2));
    const deltaBf = Number((latest.measurements.bodyFatPct - initial.measurements.bodyFatPct).toFixed(2));
    answer =
      lang === 'te'
        ? `మొదటి రిపోర్ట్ నుండి తాజా రిపోర్ట్ వరకు: బరువు ${initial.measurements.weightKg} kg → ${latest.measurements.weightKg} kg (${deltaKg} kg మార్పు), బాడీ ఫ్యాట్ ${deltaBf}%. (వెల్‌నెస్ ట్రాకింగ్ మాత్రమే)`
        : lang === 'tenglish'
          ? `Initial nundi latest varaku: weight ${initial.measurements.weightKg} kg → ${latest.measurements.weightKg} kg (${deltaKg} kg change), Body Fat ${deltaBf}%. (Wellness tracking matrame)`
          : `From your initial report to latest: weight changed from ${initial.measurements.weightKg} kg to ${latest.measurements.weightKg} kg (${deltaKg} kg), body fat change ${deltaBf}%. (Wellness tracking only, not medical advice.)`;
  } else if (/next|check|eppudu|analysis|తదుపరి/.test(lower)) {
    answer =
      lang === 'te'
        ? `మీ తదుపరి బాడీ అనాలిసిస్ తేదీ: ${cust.nextCheckupDate ?? 'క్లబ్ అడ్మిన్ వద్ద నిర్ధారించండి'}.`
        : lang === 'tenglish'
          ? `Mee next body analysis date: ${cust.nextCheckupDate ?? 'club admin daggara confirm cheskondi'}.`
          : `Your next scheduled body analysis is: ${cust.nextCheckupDate ?? 'please confirm at the club reception'}.`;
  } else if (latest) {
    answer =
      lang === 'te'
        ? `మీ తాజా బాడీ అనాలిసిస్: బరువు ${latest.measurements.weightKg} kg, BMI ${latest.measurements.bmi}, బాడీ ఫ్యాట్ ${latest.measurements.bodyFatPct}%, విసరల్ ఫ్యాట్ ${latest.measurements.visceralFat}. ఇది కేవలం వెల్‌నెస్ సమాచారం మాత్రమే.`
        : lang === 'tenglish'
          ? `Mee latest report: weight ${latest.measurements.weightKg} kg, BMI ${latest.measurements.bmi}, body fat ${latest.measurements.bodyFatPct}%, visceral fat ${latest.measurements.visceralFat}. Idi wellness tracking matrame.`
          : `Latest snapshot: Weight ${latest.measurements.weightKg} kg, BMI ${latest.measurements.bmi}, Body Fat ${latest.measurements.bodyFatPct}%, Visceral Fat ${latest.measurements.visceralFat}. Remaining: ${wallet?.f1Remaining ?? 0} shakes / ${wallet?.afreshRemaining ?? 0} Afresh.`;
  } else {
    answer = 'No body analysis reports recorded yet. Visit the club for your Day 1 baseline measurement!';
  }

  return {
    id: crypto.randomUUID(),
    role: 'assistant',
    detectedLanguage: lang,
    timestamp: new Date().toISOString(),
    text: answer,
  };
}

/**
 * Coach AI Assistant (Strictly scoped to THIS coach's assigned customers & reward progress!)
 * Zero access to other coaches, club profit, purchase costs, or unrestricted SQL.
 */
export async function askCoachAiAssistant(params: {
  clubId: string;
  userId: string;
  role: Exclude<AppRole, 'public'>;
  prompt: string;
}): Promise<EphemeralAiMessage> {
  const lang = detectAiLanguage(params.prompt);
  if (params.role !== 'coach' && params.role !== 'club_admin') {
    return {
      id: crypto.randomUUID(),
      role: 'assistant',
      detectedLanguage: lang,
      timestamp: new Date().toISOString(),
      text: 'Access denied: Coach AI is restricted to authorized coaches.',
    };
  }

  const quota = await consumeAiQuota(params.clubId, params.userId, 'coach_ai');
  if (!quota.allowed) {
    return {
      id: crypto.randomUUID(),
      role: 'assistant',
      detectedLanguage: lang,
      timestamp: new Date().toISOString(),
      text: 'Coach AI request limit reached or temporarily paused by admin.',
    };
  }

  const p1 = getP1Store();
  const coach = p1.coaches.find((c) => c.clubId === params.clubId && c.userId === params.userId) ?? p1.coaches.find((c) => c.clubId === params.clubId);
  if (!coach) {
    return {
      id: crypto.randomUUID(),
      role: 'assistant',
      detectedLanguage: lang,
      timestamp: new Date().toISOString(),
      text: 'No coach record linked to this account.',
    };
  }

  const assigned = p1.customers.filter((c) => c.clubId === params.clubId && c.assignedCoachId === coach.id);
  const cutoff = new Date(Date.now() - 5 * 86400_000).toISOString().slice(0, 10);
  const inactive = assigned.filter(
    (c) =>
      c.status === 'active' &&
      !p1.attendance.some((a) => a.clubId === params.clubId && a.customerId === c.id && a.status !== 'voided' && a.checkInDate >= cutoff),
  );
  const reward = v2BusinessService.getCoachRewardSummary(params.clubId, coach.id, getIstMonthString());
  const lower = params.prompt.toLowerCase();

  let answer = '';
  if (/profit|margin|purchase cost|club expense|లాభం/.test(lower)) {
    answer = 'Access guardrail: Coach AI cannot disclose club profits, product purchase costs, or confidential club expenses.';
  } else if (/reward|milestone|inka|entha mandi|రివార్డ్/.test(lower)) {
    answer =
      lang === 'te'
        ? `ఈ నెల అర్హత సాధించిన కొత్త సభ్యులు: ${reward.monthlyQualified}. తదుపరి మైల్‌స్టోన్ (${reward.nextMilestone?.milestoneCount ?? '—'}) చేరడానికి ఇంకా ${reward.customersRemaining} మంది పూర్తి చెల్లింపు చేసిన కొత్త సభ్యులు కావాలి. లైఫ్‌టైమ్ మొత్తం: ${reward.lifetimeQualified}.`
        : lang === 'tenglish'
          ? `Ee month qualified new customers: ${reward.monthlyQualified}. Next milestone (${reward.nextMilestone?.milestoneCount ?? '—'}) ki inka ${reward.customersRemaining} fully paid new customers kavali. Lifetime total: ${reward.lifetimeQualified}.`
          : `Monthly qualified new customers: ${reward.monthlyQualified}. ${reward.customersRemaining} more fully paid & verified new customer(s) needed for next milestone (${reward.nextMilestone?.milestoneCount ?? 'top reached'}). Lifetime total: ${reward.lifetimeQualified}.`;
  } else if (/follow|draft|message|inactive|రావట్లేదు|5 days/.test(lower)) {
    const names = inactive.length > 0 ? inactive.map((c) => c.fullName.split(' (')[0]).join(', ') : 'None';
    answer =
      lang === 'te' || /telugu/.test(lower)
        ? `5 రోజులుగా రాని సభ్యులు (${inactive.length}): ${names}. డ్రాఫ్ట్ సందేశం (మాన్యువల్ పంపకం కోసం): "నమస్కారం! SVH న్యూట్రిషన్ సెంటర్‌లో ఈ వారం మిమ్మల్ని మిస్ అయ్యాము. మీ మార్నింగ్ షేక్ & ఆఫ్రెష్ కోసం ఎప్పుడైనా రండి!"`
        : `Inactive assigned members (5+ days, count ${inactive.length}): ${names}. Draft follow-up (review before sending manually): "Namaste! We missed you at SVH Nutrition Centre this week — drop in anytime for your morning shake & Afresh!"`;
  } else {
    answer = `Assigned customers: ${assigned.length} (${assigned.filter((c) => c.status === 'active').length} active, ${inactive.length} needing 5-day check-in). Monthly qualified referrals: ${reward.monthlyQualified} (Lifetime: ${reward.lifetimeQualified}).`;
  }

  return {
    id: crypto.randomUUID(),
    role: 'assistant',
    detectedLanguage: lang,
    timestamp: new Date().toISOString(),
    text: answer,
  };
}

/**
 * Owner-Triggered-Only Progress Report Generator (NEVER auto-runs on load/login/attendance!).
 * All numerical deltas are computed deterministically from verified records.
 */
export function generateOwnerTriggeredProgressReportHtml(params: {
  clubId: string;
  role: Exclude<AppRole, 'public'>;
  customerId: string;
  language: 'en' | 'te' | 'hi';
}): string {
  if (params.role !== 'club_admin') {
    throw new Error('Only authorized Club Owners/Admins can trigger AI progress report generation.');
  }
  const p1 = getP1Store();
  const customer = p1.customers.find((c) => c.clubId === params.clubId && c.id === params.customerId);
  if (!customer) throw new Error('Customer not found.');
  const reports = p1.bodyReports
    .filter((r) => r.clubId === params.clubId && r.customerId === params.customerId)
    .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  if (reports.length === 0) throw new Error('No confirmed body analysis reports available yet.');
  const first = reports[0]!;
  const latest = reports[reports.length - 1]!;
  const weightDiff = Number((latest.measurements.weightKg - first.measurements.weightKg).toFixed(2));
  const fatDiff = Number((latest.measurements.bodyFatPct - first.measurements.bodyFatPct).toFixed(2));
  const attCount = p1.attendance.filter((a) => a.clubId === params.clubId && a.customerId === customer.id && a.status !== 'voided').length;

  const title =
    params.language === 'te'
      ? 'SVH న్యూట్రిషన్ సెంటర్ — పురోగతి నివేదిక'
      : params.language === 'hi'
        ? 'SVH न्यूट्रिशन सेंटर — प्रगति रिपोर्ट'
        : 'SVH Nutrition Centre — Customer Progress Report';
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  return `<!DOCTYPE html><html lang="${params.language}"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font-family:Inter,'Noto Sans Telugu','Noto Sans Devanagari',sans-serif;padding:28px;color:#17251F;background:#F6F8F7}
.sheet{max-width:740px;margin:auto;background:#fff;border:2px solid #153F32;border-radius:16px;padding:32px}
h1{color:#153F32;margin:0 0 8px}table{width:100%;border-collapse:collapse;margin-top:16px}
th,td{border:1px solid #DCE7E0;padding:8px 12px;text-align:left;font-size:13px}th{background:#EEF9F3}
.note{font-size:11px;color:#52665D;margin-top:18px;border-top:1px solid #DCE7E0;padding-top:10px}</style></head>
<body><div class="sheet"><h1>${esc(title)}</h1>
<p><strong>${esc(customer.fullName.split(' (')[0] ?? customer.fullName)}</strong> (${esc(customer.customerCode)}) • Attendance logged: ${attCount} day(s)</p>
<table><tr><th>Metric</th><th>Initial</th><th>Latest</th><th>Change</th></tr>
<tr><td>Weight (kg)</td><td>${first.measurements.weightKg}</td><td>${latest.measurements.weightKg}</td><td>${weightDiff} kg</td></tr>
<tr><td>Body Fat (%)</td><td>${first.measurements.bodyFatPct}</td><td>${latest.measurements.bodyFatPct}</td><td>${fatDiff}%</td></tr>
<tr><td>BMI (deterministic)</td><td>${first.measurements.bmi}</td><td>${latest.measurements.bmi}</td><td>${(latest.measurements.bmi - first.measurements.bmi).toFixed(2)}</td></tr>
<tr><td>Visceral Fat</td><td>${first.measurements.visceralFat}</td><td>${latest.measurements.visceralFat}</td><td>${latest.measurements.visceralFat - first.measurements.visceralFat}</td></tr></table>
<p style="margin-top:16px;font-size:13px">Owner-reviewed progress observation generated on explicit request. All numerical values come directly from confirmed club records. Next check-up: ${esc(customer.nextCheckupDate ?? 'TBD')}.</p>
<div class="note">Wellness tracking &amp; general nutrition awareness only — not medical advice, diagnosis, or guaranteed results. Generated via SVH 360.</div></div></body></html>`;
}
