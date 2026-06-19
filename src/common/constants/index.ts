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
