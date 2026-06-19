import type { ColumnType } from 'kysely';
export type Generated<T> =
  T extends ColumnType<infer S, infer I, infer U>
    ? ColumnType<S, I | undefined, U>
    : ColumnType<T, T | undefined, T>;
export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export type Exercise = {
  id: string;
  name: string;
  primaryMuscleGroup: string | null;
  secondaryMuscleGroups: string[];
  createdAt: Generated<Timestamp>;
};
export type Workout = {
  id: string;
  userId: string;
  exerciseId: string;
  performedAt: Timestamp;
  createdAt: Generated<Timestamp>;
  updatedAt: Generated<Timestamp>;
};
export type WorkoutSet = {
  id: string;
  workoutId: string;
  setOrder: number;
  reps: number;
  weight: string;
  weightUnit: string;
  weightKg: string;
  createdAt: Generated<Timestamp>;
};
export type DB = {
  exercises: Exercise;
  workoutSets: WorkoutSet;
  workouts: Workout;
};
