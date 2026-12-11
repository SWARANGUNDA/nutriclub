export interface ClubOffer {
  id: string;
  clubId: string;
  title: string;
  description: string;
  accentLabel: string;
  startDate: string;
  endDate: string;
  eligibility: string;
  redemptionLimit: number;
  redemptionsCount: number;
  termsText: string;
  isActive: boolean;
}

export interface ClubChallenge {
  id: string;
  clubId: string;
  title: string;
  description: string;
  durationDays: number;
  rulesText: string;
  startDate: string;
  endDate: string;
  participantsCount: number;
  isActive: boolean;
}

export interface ChallengeEnrollment {
  challengeId: string;
  userId: string;
  progressPct: number;
  completed: boolean;
}

export interface ResultStory {
  id: string;
  clubId: string;
  userId: string;
  authorDisplayName: string;
  clubName: string;
  title: string;
  storyText: string;
  rating: number;
  hasPhotos: boolean;
  beforePhotoDataUrl?: string;
  afterPhotoDataUrl?: string;
  moderationStatus: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  reportedCount: number;
  createdAt: string;
}

export interface LeadRecord {
  id: string;
  clubId: string;
  fullName: string;
  phone: string;
  email: string;
  source: 'website_trial' | 'referral' | 'walk_in';
  assignedCoachId: string | null;
  preferredTrialDate: string;
  status: 'new' | 'contacted' | 'trial_booked' | 'converted' | 'lost';
  notes: string;
  createdAt: string;
}

export interface ReferralRecord {
  id: string;
  clubId: string;
  referrerUserId: string;
  referralCode: string;
  conversionsCount: number;
}

export interface InAppNotification {
  id: string;
  clubId: string | null;
  userId: string;
  category: 'membership' | 'checkup' | 'offer' | 'challenge' | 'payment' | 'followup';
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}
