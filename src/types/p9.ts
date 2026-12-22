export interface HabitLog {
  id: string;
  clubId: string;
  userId: string;
  logDate: string;
  waterGlasses: number;
  sleepHours: number;
  stepsCount: number;
  mealNotes: string;
}

export interface WellnessGoal {
  id: string;
  clubId: string;
  userId: string;
  targetWaterGlasses: number;
  targetSleepHours: number;
  targetSteps: number;
  targetWeeklyCheckins: number;
}

export interface PointsLedgerEntry {
  id: string;
  clubId: string;
  userId: string;
  pointsDelta: number;
  reason: string;
  category: 'attendance' | 'habit' | 'challenge' | 'referral' | 'birthday' | 'redemption';
  createdAt: string;
}

export type LoyaltyTier = 'Starter' | 'Silver' | 'Gold' | 'Platinum';

export interface LoyaltySummary {
  totalPoints: number;
  redeemablePoints: number;
  tier: LoyaltyTier;
  nextTierPoints: number | null;
  attendanceStreakDays: number;
  badges: Array<{ code: string; label: string; earned: boolean; requirement: string }>;
}

export interface GiftCardRecord {
  id: string;
  clubId: string;
  code: string;
  valuePaise: number;
  balancePaise: number;
  status: 'active' | 'redeemed' | 'expired';
  issuedToUserId?: string;
}

export interface CommunityPoll {
  id: string;
  clubId: string;
  question: string;
  options: string[];
  voteCounts: number[];
  myVoteIndex: number | null;
  isActive: boolean;
}

export interface ClubEventRecord {
  id: string;
  clubId: string;
  title: string;
  description: string;
  eventDate: string;
  capacity: number;
  registeredCount: number;
  isRegistered: boolean;
}

export interface CustomerFeedbackRecord {
  id: string;
  clubId: string;
  userId: string;
  userLabel: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface TeamChallengeItem {
  id: string;
  clubId: string;
  title: string;
  type: 'monthly' | 'team';
  teamName?: string;
  progressPct: number;
  participantsCount: number;
  rewardPoints: number;
  joined: boolean;
}
