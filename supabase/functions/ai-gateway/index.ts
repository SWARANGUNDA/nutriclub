// SVH 360 Edge Function: Rate-Limited, Safety-Guarded AI Gateway (Optional Server-Side Provider)
// Keeps GEMINI_API_KEY strictly server-side. Synthetic dev data only unless production privacy terms are verified.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN') ?? '*';
const corsHeaders = {
  'Access-Control-Allow-Origin': allowedOrigin,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PROHIBITED_INPUT_RE =
  /\b(stop\s+(my\s+)?medication|stop\s+taking\s+tablets|diagnose|prescribe|cure\s+(diabetes|cancer|thyroid|bp)|replace\s+medicine|guaranteed?\s+weight\s+loss)\b/i;

const UNSAFE_OUTPUT_RE =
  /\b(diagnos(e|ed|is)|prescrib(e|ed|ing)|cure[sd]?|stop\s+taking\s+medication|guaranteed?\s+weight\s+loss)\b/gi;

function scrubPii(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/(\+?91[\s-]?)?[6-9]\d{9}\b/g, '[redacted-phone]')
    .replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, '[redacted-id]');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: authData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !authData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const { clubId, prompt } = (await req.json()) as { clubId: string; prompt: string };
    if (!clubId || typeof prompt !== 'string' || prompt.trim().length < 2 || prompt.length > 1500) {
      return new Response(JSON.stringify({ error: 'Invalid clubId or prompt length (2–1500 chars)' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // 1. Verify club membership & AI processing consent
    const { data: consentOk } = await userClient.rpc('has_active_consent', {
      p_club_id: clubId,
      p_user_id: authData.user.id,
      p_category: 'ai_processing',
    });

    if (!consentOk) {
      return new Response(JSON.stringify({ error: 'AI processing consent not granted' }), { status: 403, headers: corsHeaders });
    }

    // 2. Safety block before leaving server
    if (PROHIBITED_INPUT_RE.test(prompt)) {
      return new Response(
        JSON.stringify({
          provider: 'safety_filter',
          safetySeverity: 'blocked',
          text: 'SVH 360 cannot diagnose medical conditions, prescribe/stop medications, claim supplements cure diseases, or guarantee weight loss. Please consult a qualified physician.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // 3. Monthly SaaS quota / rate limiting check
    const [{ data: usageCount }, { data: subRow }] = await Promise.all([
      userClient.rpc('get_club_ai_usage_month', { p_club_id: clubId }),
      userClient.from('saas_subscriptions').select('saas_plans(ai_monthly_limit)').eq('club_id', clubId).maybeSingle(),
    ]);
    const monthlyLimit =
      (subRow?.saas_plans as unknown as { ai_monthly_limit?: number } | null)?.ai_monthly_limit ?? 100;
    if (Number(usageCount ?? 0) >= monthlyLimit) {
      return new Response(
        JSON.stringify({ error: 'Monthly club AI usage quota reached. Local deterministic mode remains available.' }),
        { status: 429, headers: corsHeaders },
      );
    }

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiKey) {
      return new Response(
        JSON.stringify({ provider: 'safe_fallback', text: 'External AI key not configured. Using local deterministic guidance.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const sanitizedPrompt = scrubPii(prompt.trim());
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are a cautious SVH 360 wellness assistant. Never diagnose diseases, prescribe/stop medication, claim supplements cure illness, or guarantee weight loss. Answer briefly without echoing personal data: ${sanitizedPrompt}`,
                },
              ],
            },
          ],
        }),
      },
    );

    if (!geminiRes.ok) {
      return new Response(
        JSON.stringify({
          provider: 'safe_fallback',
          text: 'External AI provider is temporarily unavailable. Using local wellness guidance instead.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? 'No response generated.';
    const safeText = rawText.replace(UNSAFE_OUTPUT_RE, '[consult a doctor]');

    await userClient.from('ai_usage').insert({
      club_id: clubId,
      user_id: authData.user.id,
      provider: 'gemini_edge',
      feature: 'assistant',
      tokens_estimated: Math.ceil(safeText.length / 4),
    });

    return new Response(JSON.stringify({ provider: 'gemini_edge', text: safeText }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'AI Gateway error' }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
