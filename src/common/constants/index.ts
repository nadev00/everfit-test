export enum WeightUnit {
  KG = 'kg',
  LB = 'lb',
}

export const WEIGHT_UNIT_VALUES = Object.values(WeightUnit);

export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  MIN_LIMIT: 1,
} as const;

export enum ProgressPeriod {
  ONE_MONTH = '1M',
  THREE_MONTHS = '3M',
  SIX_MONTHS = '6M',
}

export const PERIOD_MONTHS: Record<ProgressPeriod, number> = {
  [ProgressPeriod.ONE_MONTH]: 1,
  [ProgressPeriod.THREE_MONTHS]: 3,
  [ProgressPeriod.SIX_MONTHS]: 6,
};

export enum ProgressAggregation {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
}

export const INSUFFICIENT_DATA_MESSAGE = 'Insufficient data for trend analysis';

export const IMBALANCE_THRESHOLD = 1.5;
export const INSIGHTS_TOP_LIMIT = 10;
