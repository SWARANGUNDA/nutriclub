import { assertDemoAllowed, getSupabaseClient } from '@/lib/supabase';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';

export interface IndianFoodItem {
  id: string;
  foodName: string;
  region: string;
  servingLabel: string;
  kcalApprox: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
}

export interface FamilyGroupMember {
  userId: string;
  displayName: string;
  relation: string;
}

export interface FamilyGroup {
  id: string;
  clubId: string;
  groupName: string;
  members: FamilyGroupMember[];
}

export interface DirectMessage {
  id: string;
  clubId: string;
  senderUserId: string;
  senderName: string;
  recipientUserId: string;
  bodyText: string;
  createdAt: string;
}

export interface IntegrationAdapterStatus {
  adapterKey: 'bluetooth_scale' | 'veda_voice' | 'tally_export' | 'webhook_api' | 'whatsapp_business_api';
  label: string;
  status: 'local_ready' | 'adapter_ready' | 'external_dependency_pending';
  notes: string;
}

export const INDIAN_FOOD_DB: IndianFoodItem[] = [
  { id: 'if-1', foodName: 'Idli (Steamed)', region: 'South India', servingLabel: '2 medium (120 g)', kcalApprox: 140, proteinG: 4.4, carbsG: 29.0, fatG: 0.6, fibreG: 1.8 },
  { id: 'if-2', foodName: 'Moong Dal Pesarattu', region: 'Telugu States', servingLabel: '1 dosa (110 g)', kcalApprox: 175, proteinG: 7.8, carbsG: 25.0, fatG: 4.6, fibreG: 4.2 },
  { id: 'if-3', foodName: 'Ragi Mudde', region: 'South India', servingLabel: '1 ball (150 g)', kcalApprox: 195, proteinG: 4.1, carbsG: 41.0, fatG: 0.8, fibreG: 6.2 },
  { id: 'if-4', foodName: 'Whole Wheat Phulka', region: 'North India', servingLabel: '2 small (70 g)', kcalApprox: 180, proteinG: 6.0, carbsG: 35.0, fatG: 1.4, fibreG: 5.4 },
  { id: 'if-5', foodName: 'Toor Dal Tadka', region: 'Pan-India', servingLabel: '1 bowl (150 g)', kcalApprox: 165, proteinG: 8.5, carbsG: 22.0, fatG: 4.8, fibreG: 5.0 },
  { id: 'if-6', foodName: 'Paneer Bhurji', region: 'North India', servingLabel: '100 g', kcalApprox: 235, proteinG: 14.5, carbsG: 4.2, fatG: 17.5, fibreG: 1.0 },
  { id: 'if-7', foodName: 'Sprouted Moong Chaat', region: 'Pan-India', servingLabel: '1 bowl (120 g)', kcalApprox: 120, proteinG: 8.2, carbsG: 19.0, fatG: 0.8, fibreG: 5.8 },
  { id: 'if-8', foodName: 'Boiled Eggs', region: 'Pan-India', servingLabel: '2 eggs (100 g)', kcalApprox: 155, proteinG: 12.6, carbsG: 1.1, fatG: 10.6, fibreG: 0.0 },
  { id: 'if-9', foodName: 'Curd (Plain Home-Set)', region: 'Pan-India', servingLabel: '1 bowl (150 g)', kcalApprox: 95, proteinG: 5.0, carbsG: 6.8, fatG: 5.2, fibreG: 0.0 },
  { id: 'if-10', foodName: 'Sambar (Mixed Veg)', region: 'South India', servingLabel: '1 bowl (180 g)', kcalApprox: 110, proteinG: 4.5, carbsG: 15.5, fatG: 2.8, fibreG: 3.6 },
];

export const INTEGRATION_ADAPTERS: IntegrationAdapterStatus[] = [
  {
    adapterKey: 'bluetooth_scale',
    label: 'Bluetooth Smart Scale (BLE 0x181D)',
    status: 'adapter_ready',
    notes: 'Web Bluetooth GATT adapter ready. Physical vendor hardware testing pending.',
  },
  {
    adapterKey: 'veda_voice',
    label: 'VEDA Voice Assistant Adapter',
    status: 'local_ready',
    notes: 'Uses browser Web Speech recognition/synthesis + confirmation-gated P8 parser. Zero paid cloud voice APIs.',
  },
  {
    adapterKey: 'tally_export',
    label: 'Accounting / Tally CSV Export Adapter',
    status: 'local_ready',
    notes: 'Exports actual club sales ledger rows using integer paise converted safely to INR strings.',
  },
  {
    adapterKey: 'webhook_api',
    label: 'Authorized External API & Webhooks',
    status: 'external_dependency_pending',
    notes: 'Schema registry ready. External partner keys, signing secrets & legal approval required before activation.',
  },
  {
    adapterKey: 'whatsapp_business_api',
    label: 'Official WhatsApp Business API',
    status: 'external_dependency_pending',
    notes: 'Not enabled in ₹0 mode — use P10 free assisted wa.me templates instead.',
  },
];

interface P13SyntheticStore {
  familyGroups: FamilyGroup[];
  directMessages: DirectMessage[];
}

let p13Store: P13SyntheticStore = {
  familyGroups: [
    {
      id: 'fam-1',
      clubId: CLUB_A_ID,
      groupName: 'Reddy Household',
      members: [
        { userId: 'u-cust-a', displayName: 'Aarav Reddy', relation: 'Primary Member' },
        { userId: 'u-fam-spouse', displayName: 'Ananya Reddy (Demo)', relation: 'Spouse' },
      ],
    },
  ],
  directMessages: [
    {
      id: 'dm-1',
      clubId: CLUB_A_ID,
      senderUserId: 'u-coach-a',
      senderName: 'Priya Sharma (Coach)',
      recipientUserId: 'u-cust-a',
      bodyText: 'Great consistency this week Aarav! Remember your hydration check before tomorrow morning shake.',
      createdAt: new Date(Date.now() - 3600_000 * 6).toISOString(),
    },
  ],
};

export function resetP13Store(): void {
  p13Store = {
    familyGroups: [
      {
        id: 'fam-1',
        clubId: CLUB_A_ID,
        groupName: 'Reddy Household',
        members: [
          { userId: 'u-cust-a', displayName: 'Aarav Reddy', relation: 'Primary Member' },
          { userId: 'u-fam-spouse', displayName: 'Ananya Reddy (Demo)', relation: 'Spouse' },
        ],
      },
    ],
    directMessages: p13Store.directMessages.slice(0, 1),
  };
}

/** Generate Tally-compatible CSV export string (safe integer-paise to INR conversion). */
export function buildTallyLedgerCsv(
  entries: Array<{ date: string; voucherType: string; ledgerName: string; amountPaise: number; reference: string }>,
): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = 'Date,VoucherType,LedgerName,AmountINR,Reference';
  const rows = entries.map((e) => {
    const rupees = (e.amountPaise / 100).toFixed(2);
    return [e.date, esc(e.voucherType), esc(e.ledgerName), rupees, esc(e.reference)].join(',');
  });
  return [header, ...rows].join('\n');
}

export const p13Service = {
  searchIndianFoods(query: string): IndianFoodItem[] {
    const q = query.trim().toLowerCase();
    return INDIAN_FOOD_DB.filter(
      (f) => !q || f.foodName.toLowerCase().includes(q) || f.region.toLowerCase().includes(q),
    );
  },
  async listFamilyGroups(clubId: string): Promise<FamilyGroup[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('family_groups').select('*, family_group_members(user_id, relation)').eq('club_id', clubId);
      if (error) throw new Error(error.message);
      return (data ?? []).map((g) => ({
        id: g.id,
        clubId: g.club_id,
        groupName: g.group_name,
        members: ((g.family_group_members as Array<{ user_id: string; relation: string }>) ?? []).map((m) => ({
          userId: m.user_id,
          displayName: m.user_id,
          relation: m.relation,
        })),
      }));
    }
    assertDemoAllowed('p13.listFamilyGroups');
    return p13Store.familyGroups.filter((g) => g.clubId === clubId).map((g) => ({ ...g, members: [...g.members] }));
  },
  async addFamilyMember(clubId: string, groupId: string, displayName: string, relation: string): Promise<FamilyGroup> {
    if (!displayName.trim()) throw new Error('Member name required.');
    const supabase = getSupabaseClient();
    if (supabase) {
      throw new Error('In live mode, link an existing registered user ID to family_group_members.');
    }
    assertDemoAllowed('p13.addFamilyMember');
    const g = p13Store.familyGroups.find((x) => x.clubId === clubId && x.id === groupId);
    if (!g) throw new Error('Family group not found.');
    g.members.push({ userId: `u-fam-${crypto.randomUUID().slice(0, 6)}`, displayName: displayName.trim(), relation: relation.trim() || 'Family' });
    return { ...g, members: [...g.members] };
  },
  async listMessages(clubId: string, userId: string): Promise<DirectMessage[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('direct_messages')
        .select('*')
        .eq('club_id', clubId)
        .or(`sender_user_id.eq.${userId},recipient_user_id.eq.${userId}`)
        .order('created_at', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((m) => ({
        id: m.id,
        clubId: m.club_id,
        senderUserId: m.sender_user_id,
        senderName: m.sender_user_id === userId ? 'You' : 'Coach / Member',
        recipientUserId: m.recipient_user_id,
        bodyText: m.body_text,
        createdAt: m.created_at,
      }));
    }
    assertDemoAllowed('p13.listMessages');
    return p13Store.directMessages
      .filter((m) => m.clubId === clubId && (m.senderUserId === userId || m.recipientUserId === userId))
      .map((m) => ({ ...m }));
  },
  async sendMessage(
    clubId: string,
    senderUserId: string,
    senderName: string,
    recipientUserId: string,
    bodyText: string,
  ): Promise<DirectMessage> {
    if (!bodyText.trim()) throw new Error('Message cannot be empty.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('direct_messages')
        .insert({ club_id: clubId, sender_user_id: senderUserId, recipient_user_id: recipientUserId, body_text: bodyText.trim().slice(0, 800) })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, clubId: data.club_id, senderUserId: data.sender_user_id, senderName, recipientUserId: data.recipient_user_id, bodyText: data.body_text, createdAt: data.created_at };
    }
    assertDemoAllowed('p13.sendMessage');
    const msg: DirectMessage = {
      id: `dm-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      senderUserId,
      senderName,
      recipientUserId,
      bodyText: bodyText.trim().slice(0, 800),
      createdAt: new Date().toISOString(),
    };
    p13Store.directMessages.push(msg);
    return { ...msg };
  },
};
