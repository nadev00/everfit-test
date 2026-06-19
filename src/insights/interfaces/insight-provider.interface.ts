export interface InsightResult {
  type: string;
  data: unknown;
}

export interface InsightProvider {
  readonly type: string;
  generate(userId: string, from: Date, to: Date): Promise<InsightResult>;
}

export const INSIGHT_PROVIDERS = 'INSIGHT_PROVIDERS';
