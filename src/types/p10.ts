import type { AppLanguage } from '@/types/domain';

export interface WhatsappTemplate {
  id: string;
  clubId: string;
  templateKey: string;
  title: string;
  language: AppLanguage;
  bodyText: string;
  requiresApproval: boolean;
}

export interface NotificationPreference {
  userId: string;
  clubId: string;
  browserPushEnabled: boolean;
  checkupReminders: boolean;
  offerAlerts: boolean;
  challengeUpdates: boolean;
}

export type MarketingChannel = 'instagram_post' | 'whatsapp_status' | 'festival_greeting' | 'banner' | 'reel_script';
export type MarketingApprovalStatus = 'draft' | 'approved' | 'published' | 'archived';

export interface MarketingDraft {
  id: string;
  clubId: string;
  channel: MarketingChannel;
  language: AppLanguage;
  title: string;
  contentText: string;
  approvalStatus: MarketingApprovalStatus;
  approvedBy?: string;
  createdAt: string;
}

export interface CampaignMetric {
  id: string;
  campaignName: string;
  channel: string;
  leadsGenerated: number;
  trialsBooked: number;
  conversions: number;
  referralCount: number;
}
