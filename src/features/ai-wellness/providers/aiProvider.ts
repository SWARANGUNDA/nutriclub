import { getSupabaseClient } from '@/lib/supabase';
import { evaluateAiSafety, sanitizeAiOutput } from '@/features/ai-wellness/engine/safetyGuardrails';
import { VERIFIED_KNOWLEDGE_BASE } from '@/features/ai-wellness/engine/wellnessTools';
import { getSyntheticDb } from '@/services/p0/syntheticStore';
import type { AppLanguage } from '@/types/domain';

export type AiProviderKind = 'rule_based' | 'ollama' | 'safe_fallback';

export interface AiQueryResponse {
  providerUsed: AiProviderKind;
  answer: string;
  citations: string[];
  safetySeverity: 'ok' | 'escalate' | 'blocked';
  disclaimer: string;
}

export function hasAiProcessingConsent(clubId: string, userId: string): boolean {
  const records = getSyntheticDb().consents.filter(
    (c) => c.clubId === clubId && c.userId === userId && c.category === 'ai_processing',
  );
  if (records.length === 0) return false;
  const latest = [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return Boolean(latest?.granted);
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
  if (!supabase) return;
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
  if (!hasAiProcessingConsent(params.clubId, params.userId)) {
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

  // Match verified knowledge base first (zero hallucination)
  const lower = params.prompt.toLowerCase();
  const matchedKb = VERIFIED_KNOWLEDGE_BASE.filter(
    (kb) =>
      lower.includes('formula') && kb.topic.includes('Formula') ||
      lower.includes('afresh') && kb.topic.includes('Afresh') ||
      (lower.includes('plate') || lower.includes('meal') || lower.includes('balanced')) && kb.topic.includes('Plate'),
  );

  if (matchedKb.length > 0) {
    return {
      providerUsed: 'rule_based',
      answer: matchedKb.map((k) => `${k.title}: ${k.summary}`).join('\n\n'),
      citations: matchedKb.map((k) => `${k.sourceReference} (${k.sourceVersion}, reviewed ${k.reviewedAt})`),
      safetySeverity: safety.severity,
      disclaimer: safety.disclaimer,
    };
  }

  if (params.preferOllama) {
    const ollamaReply = await queryOllamaIfEnabled(params.prompt);
    if (ollamaReply) {
      return {
        providerUsed: 'ollama',
        answer: ollamaReply,
        citations: ['Local Ollama Model (Safety-Filtered)'],
        safetySeverity: safety.severity,
        disclaimer: safety.disclaimer,
      };
    }
  }

  const fallbackReplies: Record<AppLanguage, string> = {
    en: 'General wellness guidance: Focus on consistent morning hydration, adequate protein across meals, half a plate of colourful vegetables, and regular weekly body composition tracking with your coach.',
    te: 'సాధారణ వెల్‌నెస్ సూచన: ప్రతిరోజూ సరిపడా నీరు త్రాగడం, ప్రతి భోజనంలో ప్రోటీన్ మరియు కూరగాయలు చేర్చుకోవడం, మరియు మీ కోచ్‌తో వారానికోసారి ప్రగతిని సమీక్షించడం మంచిది.',
    hi: 'सामान्य वेलनेस मार्गदर्शन: नियमित रूप से पर्याप्त पानी पिएं, प्रत्येक भोजन में प्रोटीन और सब्जियां शामिल करें, और अपने कोच के साथ साप्ताहिक प्रगति की समीक्षा करें।',
  };

  const result: AiQueryResponse = {
    providerUsed: params.preferOllama ? 'safe_fallback' : 'rule_based',
    answer: fallbackReplies[params.language],
    citations: ['SVH 360 Reviewed Wellness Template'],
    safetySeverity: safety.severity,
    disclaimer: safety.disclaimer,
  };
  if (params.customerId) {
    void persistAiAssessment({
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
