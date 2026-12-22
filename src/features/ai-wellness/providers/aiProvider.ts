import { getSupabaseClient } from '@/lib/supabase';
import { evaluateAiSafety, sanitizeAiOutput } from '@/features/ai-wellness/engine/safetyGuardrails';
import { VERIFIED_KNOWLEDGE_BASE } from '@/features/ai-wellness/engine/wellnessTools';
import { getSyntheticDb } from '@/services/p0/syntheticStore';
import type { AppLanguage } from '@/types/domain';

export type AiProviderKind = 'rule_based' | 'ollama' | 'safe_fallback';

export interface AiAssessmentRecord {
  id: string;
  clubId: string;
  customerId: string;
  assessmentType: 'report_explanation' | 'food_plate' | 'meal_plan' | 'label_scan' | 'assistant';
  language: AppLanguage;
  providerUsed: AiProviderKind;
  explanationText: string;
  safetyFlags: string[];
  createdAt: string;
}

export interface AiQueryResponse {
  providerUsed: AiProviderKind;
  answer: string;
  citations: string[];
  safetySeverity: 'ok' | 'escalate' | 'blocked';
  disclaimer: string;
}

const localAssessments: AiAssessmentRecord[] = [];

export function hasAiProcessingConsent(clubId: string, userId: string): boolean {
  const records = getSyntheticDb().consents.filter(
    (c) => c.clubId === clubId && c.userId === userId && c.category === 'ai_processing',
  );
  if (records.length === 0) return false;
  const latest = [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return Boolean(latest?.granted);
}

export async function checkAiProcessingConsent(clubId: string, userId: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.rpc('has_active_consent', {
      p_club_id: clubId,
      p_user_id: userId,
      p_category: 'ai_processing',
    });
    if (!error) return Boolean(data);
  }
  return hasAiProcessingConsent(clubId, userId);
}

async function queryOllamaIfEnabled(prompt: string): Promise<string | null> {
  const baseUrl = import.meta.env.VITE_OLLAMA_BASE_URL as string | undefined;
  const model = (import.meta.env.VITE_OLLAMA_MODEL as string | undefined) ?? 'llama3.2:3b';
  if (!baseUrl) return null;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt: `You are a cautious wellness educator for SVH 360. Never diagnose, prescribe, or promise weight loss. Answer briefly: ${prompt}`,
        stream: false,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { response?: string };
    return json.response ? sanitizeAiOutput(json.response) : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function listAiAssessments(clubId: string, customerId: string): Promise<AiAssessmentRecord[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('ai_assessments')
      .select('id, club_id, customer_id, assessment_type, language, provider_used, explanation_text, safety_flags_json, created_at')
      .eq('club_id', clubId)
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) return [];
    return (data ?? []).map((row) => ({
      id: row.id as string,
      clubId: row.club_id as string,
      customerId: row.customer_id as string,
      assessmentType: row.assessment_type as AiAssessmentRecord['assessmentType'],
      language: row.language as AppLanguage,
      providerUsed: row.provider_used as AiProviderKind,
      explanationText: row.explanation_text as string,
      safetyFlags: Array.isArray(row.safety_flags_json) ? (row.safety_flags_json as string[]) : [],
      createdAt: row.created_at as string,
    }));
  }
  return localAssessments.filter((a) => a.clubId === clubId && a.customerId === customerId).slice(0, 20);
}

export async function persistAiAssessment(params: {
  clubId: string;
  customerId: string;
  userId: string;
  assessmentType: 'report_explanation' | 'food_plate' | 'meal_plan' | 'label_scan' | 'assistant';
  language: AppLanguage;
  providerUsed: AiProviderKind;
  explanationText: string;
  safetyFlags: string[];
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await Promise.all([
      supabase.from('ai_assessments').insert({
        club_id: params.clubId,
        customer_id: params.customerId,
        assessment_type: params.assessmentType,
        language: params.language,
        provider_used: params.providerUsed,
        safety_flags_json: params.safetyFlags,
        explanation_text: params.explanationText,
        created_by: params.userId,
      }),
      supabase.from('ai_usage').insert({
        club_id: params.clubId,
        user_id: params.userId,
        provider: params.providerUsed,
        feature: params.assessmentType,
        tokens_estimated: Math.ceil(params.explanationText.length / 4),
      }),
    ]);
    return;
  }

  localAssessments.unshift({
    id: `ai-${crypto.randomUUID().slice(0, 8)}`,
    clubId: params.clubId,
    customerId: params.customerId,
    assessmentType: params.assessmentType,
    language: params.language,
    providerUsed: params.providerUsed,
    explanationText: params.explanationText,
    safetyFlags: params.safetyFlags,
    createdAt: new Date().toISOString(),
  });
}

export async function askWellnessAssistant(params: {
  clubId: string;
  userId: string;
  customerId?: string;
  prompt: string;
  language: AppLanguage;
  medicalFlags?: string[];
  preferOllama?: boolean;
}): Promise<AiQueryResponse> {
  const consented = await checkAiProcessingConsent(params.clubId, params.userId);
  if (!consented) {
    throw new Error('AI Processing consent is withdrawn. Enable it in Privacy & Consent to use AI Wellness tools.');
  }

  const safety = evaluateAiSafety(params.prompt, params.medicalFlags ?? []);
  if (!safety.allowed && safety.safeResponseOverride) {
    return {
      providerUsed: 'rule_based',
      answer: safety.safeResponseOverride,
      citations: [],
      safetySeverity: 'blocked',
      disclaimer: safety.disclaimer,
    };
  }

  const lower = params.prompt.toLowerCase();
  const matchedKb = VERIFIED_KNOWLEDGE_BASE.filter(
    (kb) =>
      (lower.includes('formula') && kb.topic.includes('Formula')) ||
      (lower.includes('afresh') && kb.topic.includes('Afresh')) ||
      ((lower.includes('plate') || lower.includes('meal') || lower.includes('balanced')) && kb.topic.includes('Plate')),
  );

  let result: AiQueryResponse;
  if (matchedKb.length > 0) {
    result = {
      providerUsed: 'rule_based',
      answer: matchedKb.map((k) => `${k.title}: ${k.summary}`).join('\n\n'),
      citations: matchedKb.map((k) => `${k.sourceReference} (${k.sourceVersion}, reviewed ${k.reviewedAt})`),
      safetySeverity: safety.severity,
      disclaimer: safety.disclaimer,
    };
  } else {
    const ollamaReply = params.preferOllama ? await queryOllamaIfEnabled(params.prompt) : null;
    if (ollamaReply) {
      result = {
        providerUsed: 'ollama',
        answer: ollamaReply,
        citations: ['Local Ollama Model (Safety-Filtered)'],
        safetySeverity: safety.severity,
        disclaimer: safety.disclaimer,
      };
    } else {
      const fallbackReplies: Record<AppLanguage, string> = {
        en: 'General wellness guidance: Focus on consistent morning hydration, adequate protein across meals, half a plate of colourful vegetables, and regular weekly body composition tracking with your coach.',
        te: 'సాధారణ వెల్‌నెస్ సూచన: ప్రతిరోజూ సరిపడా నీరు త్రాగడం, ప్రతి భోజనంలో ప్రోటీన్ మరియు కూరగాయలు చేర్చుకోవడం, మరియు మీ కోచ్‌తో వారానికోసారి ప్రగతిని సమీక్షించడం మంచిది.',
        hi: 'सामान्य वेलनेस मार्गदर्शन: नियमित रूप से पर्याप्त पानी पिएं, प्रत्येक भोजन में प्रोटीन और सब्जियां शामिल करें, और अपने कोच के साथ साप्ताहिक प्रगति की समीक्षा करें।',
      };
      result = {
        providerUsed: params.preferOllama ? 'safe_fallback' : 'rule_based',
        answer: fallbackReplies[params.language],
        citations: ['SVH 360 Reviewed Wellness Template'],
        safetySeverity: safety.severity,
        disclaimer: safety.disclaimer,
      };
    }
  }

  if (params.customerId) {
    await persistAiAssessment({
      clubId: params.clubId,
      customerId: params.customerId,
      userId: params.userId,
      assessmentType: 'assistant',
      language: params.language,
      providerUsed: result.providerUsed,
      explanationText: result.answer,
      safetyFlags: safety.flags,
    });
  }
  return result;
}
