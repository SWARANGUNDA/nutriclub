// SVH 360 Edge Function: DPDP Personal Data Export
// Returns strictly the authenticated user's own profile, consents, memberships,
// attendance, body reports, payments/receipts, challenges, offers, and stories.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN') ?? '*';
const corsHeaders = {
  'Access-Control-Allow-Origin': allowedOrigin,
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
    const [
      profile,
      clubMemberships,
      consents,
      dataRequests,
      customers,
      redemptions,
      challenges,
      stories,
    ] = await Promise.all([
      userClient.from('profiles').select('id, full_name, phone, preferred_language, account_status, created_at').eq('id', userId).maybeSingle(),
      userClient.from('club_members').select('club_id, role, is_active, joined_at').eq('user_id', userId),
      userClient.from('consents').select('club_id, category, granted, granted_at, withdrawn_at').eq('user_id', userId),
      userClient.from('data_requests').select('club_id, request_type, status, reason, created_at').eq('user_id', userId),
      userClient.from('customers').select('id, club_id, customer_code, gender, birth_year, height_cm, wellness_goal, status, created_at').eq('user_id', userId),
      userClient.from('offer_redemptions').select('club_id, offer_id, redeemed_at').eq('user_id', userId),
      userClient.from('challenge_participants').select('club_id, challenge_id, progress_pct, completed, enrolled_at').eq('user_id', userId),
      userClient.from('result_stories').select('club_id, title, rating, moderation_status, created_at').eq('user_id', userId),
    ]);

    const customerIds = (customers.data ?? []).map((c) => c.id as string);
    let memberships: unknown[] = [];
    let attendance: unknown[] = [];
    let bodyReports: unknown[] = [];
    let payments: unknown[] = [];

    if (customerIds.length > 0) {
      const [memRes, attRes, repRes, payRes] = await Promise.all([
        userClient.from('memberships').select('club_id, status, starts_on, ends_on, f1_total, f1_remaining, afresh_total, afresh_remaining, payment_status').in('customer_id', customerIds),
        userClient.from('attendance').select('club_id, check_in_date, method, status, notes').in('customer_id', customerIds),
        userClient.from('body_reports').select('club_id, measured_at, report_type, source, device_model, validation_status, report_measurements(weight_kg, height_cm, bmi, body_fat_pct, visceral_fat, subcutaneous_fat_pct, bmr_kcal, metabolic_age, skeletal_muscle_pct)').in('customer_id', customerIds),
        userClient.from('payments').select('club_id, method, amount_paise, upi_reference, verification_status, paid_at, receipts(receipt_number, issued_at)').in('customer_id', customerIds),
      ]);
      memberships = memRes.data ?? [];
      attendance = attRes.data ?? [];
      bodyReports = repRes.data ?? [];
      payments = payRes.data ?? [];
    }

    return new Response(
      JSON.stringify({
        exportedAt: new Date().toISOString(),
        profile: profile.data,
        clubMemberships: clubMemberships.data ?? [],
        customerProfiles: customers.data ?? [],
        memberships,
        attendanceHistory: attendance,
        bodyAnalysisReports: bodyReports,
        paymentHistory: payments,
        offerRedemptions: redemptions.data ?? [],
        challengeParticipations: challenges.data ?? [],
        submittedStories: stories.data ?? [],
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
