import type { ColumnType } from "kysely";
export type Generated<T> = T extends ColumnType<infer S, infer I, infer U>
  ? ColumnType<S, I | undefined, U>
  : ColumnType<T, T | undefined, T>;
export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export type Exercise = {
    id: string;
    name: string;
    primary_muscle_group: string | null;
    secondary_muscle_groups: string[];
    created_at: Generated<Timestamp>;
};
export type Workout = {
    id: string;
    user_id: string;
    exercise_id: string;
    performed_at: Timestamp;
    created_at: Generated<Timestamp>;
    updated_at: Generated<Timestamp>;
};
export type WorkoutSet = {
    id: string;
    workout_id: string;
    set_order: number;
    reps: number;
    weight: string;
    weight_unit: string;
    weight_kg: string;
    created_at: Generated<Timestamp>;
};
export type DB = {
    exercises: Exercise;
    workout_sets: WorkoutSet;
    workouts: Workout;
};

export type Database = DB;
