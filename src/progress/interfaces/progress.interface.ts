export interface DataPoint {
  date: string;
  bestWeight: number;
  totalVolume: number;
  setCount: number;
}

export interface ProgressTrend {
  weightChange: number;
  weightChangePercent: number;
  volumeChange: number;
  volumeChangePercent: number;
}

export interface ProgressDateRange {
  from: string;
  to: string;
}

export interface ProgressResult {
  exerciseName: string;
  unit: string;
  aggregation: string;
  period: ProgressDateRange;
  dataPoints: DataPoint[];
  trend: ProgressTrend | null;
  message: string | null;
}

export interface RawDataPoint {
  bucket: Date;
  best_weight_kg: string;
  total_volume_kg: string;
  set_count: string;
}
