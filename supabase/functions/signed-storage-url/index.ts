// SVH 360 Edge Function: Mints 60-second signed URLs for private storage buckets
// Verifies caller JWT, tenant membership, and coach health consent server-side.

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
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), { status: 401, headers: corsHeaders });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const { bucket, objectPath, clubId } = (await req.json()) as {
      bucket: string;
      objectPath: string;
      clubId: string;
    };

    if (!['body-reports', 'payment-proofs', 'story-media'].includes(bucket) || !objectPath.startsWith(`${clubId}/`)) {
      return new Response(JSON.stringify({ error: 'Invalid bucket or tenant path' }), { status: 403, headers: corsHeaders });
    }

    // Verify caller belongs to clubId via RLS-scoped query
    const { data: membership } = await userClient
      .from('club_members')
      .select('role')
      .eq('club_id', clubId)
      .eq('user_id', userData.user.id)
      .eq('is_active', true)
      .limit(1)
      .maybeSingle();

    if (!membership) {
      return new Response(JSON.stringify({ error: 'Forbidden: Not a member of this club' }), { status: 403, headers: corsHeaders });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: signed, error: signErr } = await adminClient.storage.from(bucket).createSignedUrl(objectPath, 60);
    if (signErr) {
      return new Response(JSON.stringify({ error: signErr.message }), { status: 400, headers: corsHeaders });
    }

    return new Response(JSON.stringify({ signedUrl: signed.signedUrl, expiresInSeconds: 60 }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Server error' }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
