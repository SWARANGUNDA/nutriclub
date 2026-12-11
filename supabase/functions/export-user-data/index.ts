// SVH 360 Edge Function: DPDP Personal Data Export
// Returns strictly the authenticated user's own profile, consents, attendance, and personal reports.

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
    const { data: authData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !authData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const userId = authData.user.id;
    const [profile, memberships, consents, dataRequests] = await Promise.all([
      userClient.from('profiles').select('id, full_name, phone, preferred_language, account_status, created_at').eq('id', userId).maybeSingle(),
      userClient.from('club_members').select('club_id, role, is_active, joined_at').eq('user_id', userId),
      userClient.from('consents').select('club_id, category, granted, granted_at, withdrawn_at').eq('user_id', userId),
      userClient.from('data_requests').select('club_id, request_type, status, created_at').eq('user_id', userId),
    ]);

    return new Response(
      JSON.stringify({
        exportedAt: new Date().toISOString(),
        profile: profile.data,
        clubMemberships: memberships.data ?? [],
        consentHistory: consents.data ?? [],
        dataRequests: dataRequests.data ?? [],
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Export error' }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
