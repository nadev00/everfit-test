import { Kysely } from 'kysely';
import { Database } from '../../src/database/types';

export async function insertWorkout(
  db: Kysely<Database>,
  data: {
    userId: string;
    exerciseId: string;
    performedAt: Date;
    sets: Array<{
      reps: number;
      weight: number;
      weightUnit: string;
      weightKg: number;
    }>;
  },
): Promise<string> {
  const workoutId = crypto.randomUUID();
  await db
    .insertInto('workouts')
    .values({
      id: workoutId,
      user_id: data.userId,
      exercise_id: data.exerciseId,
      performed_at: data.performedAt,
      created_at: new Date(),
      updated_at: new Date(),
    })
    .execute();

  for (let i = 0; i < data.sets.length; i++) {
    const s = data.sets[i];
    await db
      .insertInto('workout_sets')
      .values({
        id: crypto.randomUUID(),
        workout_id: workoutId,
        set_order: i + 1,
        reps: s.reps,
        weight: String(s.weight),
        weight_unit: s.weightUnit,
        weight_kg: String(s.weightKg),
        created_at: new Date(),
      })
      .execute();
  }

  return workoutId;
}

export async function getExerciseIdByName(
  db: Kysely<Database>,
  name: string,
): Promise<string> {
  const row = await db
    .selectFrom('exercises')
    .select('id')
    .where('name', '=', name)
    .executeTakeFirstOrThrow();
  return row.id;
}
