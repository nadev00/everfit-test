export interface WorkoutSetRow {
  id: string;
  workoutId: string;
  setOrder: number;
  reps: number;
  weight: string;
  weightUnit: string;
  weightKg: string;
  createdAt: Date;
}
