export interface MeasurementDefinition {
  id: string;
  clubId: string;
  metricKey: string;
  label: string;
  unit: string;
  minValue: number;
  maxValue: number;
  higherIsBetter: boolean | null;
  isActive: boolean;
}

export interface TransformationPhoto {
  id: string;
  clubId: string;
  customerId: string;
  ownerUserId: string;
  label: 'baseline' | 'progress' | 'milestone';
  previewDataUrl: string;
  caption: string;
  takenOn: string;
  visibility: 'private' | 'coach_consented';
}

export interface CoachAppointment {
  id: string;
  clubId: string;
  customerId: string;
  customerName: string;
  coachId: string;
  coachName: string;
  appointmentType: 'body_analysis' | 'consultation' | 'trial_day4' | 'renewal_review';
  scheduledFor: string;
  durationMinutes: number;
  status: 'scheduled' | 'rescheduled' | 'completed' | 'cancelled';
  notes: string;
  reminderSent: boolean;
}

export interface ReportExportRef {
  id: string;
  clubId: string;
  customerId: string;
  reportId: string | null;
  verificationCode: string;
  language: 'en' | 'te' | 'hi';
  format: 'pdf' | 'json' | 'csv';
  exportedAt: string;
}

export interface CsvImportRow {
  rowNumber: number;
  customerCode: string;
  weightKg: number;
  heightCm: number;
  bodyFatPct: number;
  visceralFat: number;
  valid: boolean;
  error?: string;
}
