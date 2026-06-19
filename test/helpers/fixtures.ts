import { Kysely } from 'kysely';
import { DB } from '../../src/database/types';

export async function insertWorkout(
  db: Kysely<DB>,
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
      userId: data.userId,
      exerciseId: data.exerciseId,
      performedAt: data.performedAt,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .execute();

  for (let i = 0; i < data.sets.length; i++) {
    const s = data.sets[i];
    await db
      .insertInto('workoutSets')
      .values({
        id: crypto.randomUUID(),
        workoutId: workoutId,
        setOrder: i + 1,
        reps: s.reps,
        weight: String(s.weight),
        weightUnit: s.weightUnit,
        weightKg: String(s.weightKg),
        createdAt: new Date(),
      })
      .execute();
  }

  return workoutId;
}

export async function getExerciseIdByName(
  db: Kysely<DB>,
  name: string,
): Promise<string> {
  const row = await db
    .selectFrom('exercises')
    .select('id')
    .where('name', '=', name)
    .executeTakeFirstOrThrow();
  return row.id;
}
