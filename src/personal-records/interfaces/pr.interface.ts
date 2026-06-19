export interface PRRow {
  reps: number;
  weightKg: string;
  performedAt: Date;
  volume: number;
  estimated1rm: number;
}

export interface PRResult {
  heaviest: PRRow;
  highestVolume: PRRow;
  best1RM: PRRow;
}

export interface FormattedPRs {
  heaviestSet: {
    weight: number;
    reps: number;
    achievedAt: Date;
  } | null;
  highestVolume: {
    weight: number;
    reps: number;
    volume: number;
    achievedAt: Date;
  } | null;
  bestEstimated1RM: {
    weight: number;
    reps: number;
    estimated1RM: number;
    achievedAt: Date;
  } | null;
}

export interface PeriodPRs extends FormattedPRs {
  from: string;
  to: string;
}
