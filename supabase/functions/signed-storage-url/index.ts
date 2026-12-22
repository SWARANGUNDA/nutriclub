// SVH 360 Edge Function: Mints 60-second signed URLs for private storage buckets
// Verifies caller JWT, tenant membership, object ownership, and coach health consent server-side.
// Object path convention: {club_id}/{owner_user_id}/{filename}

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN') ?? '*';
const corsHeaders = {
  'Access-Control-Allow-Origin': allowedOrigin,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

    if (!['body-reports', 'payment-proofs', 'story-media'].includes(bucket)) {
      return new Response(JSON.stringify({ error: 'Invalid storage bucket' }), { status: 403, headers: corsHeaders });
    }
    if (!UUID_RE.test(clubId) || !objectPath || objectPath.includes('..') || !objectPath.startsWith(`${clubId}/`)) {
      return new Response(JSON.stringify({ error: 'Invalid tenant object path' }), { status: 403, headers: corsHeaders });
    }

    const segments = objectPath.split('/');
    const ownerUserId = segments[1] ?? '';
    if (!UUID_RE.test(ownerUserId)) {
      return new Response(JSON.stringify({ error: 'Object path must follow {club_id}/{owner_user_id}/{file}' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // Verify caller roles in clubId via RLS-scoped query
    const { data: roleRows } = await userClient
      .from('club_members')
      .select('role')
      .eq('club_id', clubId)
      .eq('user_id', userData.user.id)
      .eq('is_active', true);

    const roles = new Set((roleRows ?? []).map((r) => r.role as string));
    if (roles.size === 0) {
      return new Response(JSON.stringify({ error: 'Forbidden: Not a member of this club' }), { status: 403, headers: corsHeaders });
    }

    const isClubAdmin = roles.has('club_admin');
    const isOwner = userData.user.id === ownerUserId;
    let allowed = isClubAdmin || isOwner;

    if (!allowed && bucket === 'body-reports' && roles.has('coach')) {
      const adminClient = createClient(supabaseUrl, serviceKey);
      const { data: assignment } = await adminClient
        .from('customers')
        .select('id, coaches!inner(user_id, status)')
        .eq('club_id', clubId)
        .eq('user_id', ownerUserId)
        .eq('coaches.user_id', userData.user.id)
        .eq('coaches.status', 'active')
        .limit(1)
        .maybeSingle();

      if (assignment) {
        const { data: consentOk } = await userClient.rpc('has_active_consent', {
          p_club_id: clubId,
          p_user_id: ownerUserId,
          p_category: 'coach_health_access',
        });
        allowed = Boolean(consentOk);
      }
    }

    if (!allowed && bucket === 'story-media') {
      const { data: storyConsentOk } = await userClient.rpc('has_public_story_consent', {
        p_club_id: clubId,
        p_user_id: ownerUserId,
      });
      allowed = Boolean(storyConsentOk);
    }

    if (!allowed) {
      return new Response(
        JSON.stringify({ error: 'Forbidden: Insufficient ownership or consent for this file' }),
        { status: 403, headers: corsHeaders },
      );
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
