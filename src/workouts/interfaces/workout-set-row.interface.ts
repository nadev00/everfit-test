export interface WorkoutSetRow {
  id: string;
  workout_id: string;
  set_order: number;
  reps: number;
  weight: string;
  weight_unit: string;
  weight_kg: string;
  created_at: Date;
}
