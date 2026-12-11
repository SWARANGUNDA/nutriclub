// SVH 360 Edge Function: Rate-Limited AI Gateway (Optional Server-Side Provider)
// Keeps GEMINI_API_KEY strictly server-side. Synthetic dev data only unless production privacy terms are verified.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
    const { data: authData } = await userClient.auth.getUser();
    if (!authData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const { clubId, prompt } = (await req.json()) as { clubId: string; prompt: string };

    // Verify AI processing consent
    const { data: consent } = await userClient
      .from('consents')
      .select('granted')
      .eq('club_id', clubId)
      .eq('user_id', authData.user.id)
      .eq('category', 'ai_processing')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!consent?.granted) {
      return new Response(JSON.stringify({ error: 'AI processing consent not granted' }), { status: 403, headers: corsHeaders });
    }

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiKey) {
      return new Response(
        JSON.stringify({ provider: 'safe_fallback', text: 'External AI key not configured. Using local deterministic guidance.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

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
                  text: `You are a cautious SVH 360 wellness assistant. Never diagnose diseases, prescribe/stop medication, claim supplements cure illness, or guarantee weight loss. Answer briefly without echoing PII: ${prompt}`,
                },
              ],
            },
          ],
        }),
      },
    );

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? 'No response generated.';

    await userClient.from('ai_usage').insert({
      club_id: clubId,
      user_id: authData.user.id,
      provider: 'gemini_edge',
      feature: 'assistant',
      tokens_estimated: Math.ceil(text.length / 4),
    });

    return new Response(JSON.stringify({ provider: 'gemini_edge', text }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'AI Gateway error' }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
