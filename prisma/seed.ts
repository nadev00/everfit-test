import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';

const EXERCISES = [
  { name: 'Bench Press', primary_muscle_group: 'chest', secondary_muscle_groups: ['triceps', 'shoulders'] },
  { name: 'Incline Bench Press', primary_muscle_group: 'chest', secondary_muscle_groups: ['triceps', 'shoulders'] },
  { name: 'Dumbbell Fly', primary_muscle_group: 'chest', secondary_muscle_groups: [] },
  { name: 'Squat', primary_muscle_group: 'legs', secondary_muscle_groups: ['glutes', 'core'] },
  { name: 'Leg Press', primary_muscle_group: 'legs', secondary_muscle_groups: ['glutes'] },
  { name: 'Romanian Deadlift', primary_muscle_group: 'legs', secondary_muscle_groups: ['back', 'glutes'] },
  { name: 'Leg Curl', primary_muscle_group: 'legs', secondary_muscle_groups: [] },
  { name: 'Leg Extension', primary_muscle_group: 'legs', secondary_muscle_groups: [] },
  { name: 'Deadlift', primary_muscle_group: 'back', secondary_muscle_groups: ['legs', 'core', 'glutes'] },
  { name: 'Barbell Row', primary_muscle_group: 'back', secondary_muscle_groups: ['biceps'] },
  { name: 'Pull Up', primary_muscle_group: 'back', secondary_muscle_groups: ['biceps', 'core'] },
  { name: 'Lat Pulldown', primary_muscle_group: 'back', secondary_muscle_groups: ['biceps'] },
  { name: 'Overhead Press', primary_muscle_group: 'shoulders', secondary_muscle_groups: ['triceps'] },
  { name: 'Lateral Raise', primary_muscle_group: 'shoulders', secondary_muscle_groups: [] },
  { name: 'Face Pull', primary_muscle_group: 'shoulders', secondary_muscle_groups: ['back'] },
  { name: 'Barbell Curl', primary_muscle_group: 'biceps', secondary_muscle_groups: [] },
  { name: 'Hammer Curl', primary_muscle_group: 'biceps', secondary_muscle_groups: [] },
  { name: 'Tricep Pushdown', primary_muscle_group: 'triceps', secondary_muscle_groups: [] },
  { name: 'Skull Crusher', primary_muscle_group: 'triceps', secondary_muscle_groups: [] },
  { name: 'Plank', primary_muscle_group: 'core', secondary_muscle_groups: [] },
  { name: 'Cable Crunch', primary_muscle_group: 'core', secondary_muscle_groups: [] },
  { name: 'Calf Raise', primary_muscle_group: 'calves', secondary_muscle_groups: [] },
];

async function seed() {
  const db = new Kysely<any>({
    dialect: new PostgresDialect({
      pool: new Pool({ connectionString: process.env.DATABASE_URL }),
    }),
  });

  for (const exercise of EXERCISES) {
    await db
      .insertInto('exercises')
      .values({
        id: crypto.randomUUID(),
        name: exercise.name,
        primary_muscle_group: exercise.primary_muscle_group,
        secondary_muscle_groups: exercise.secondary_muscle_groups,
        created_at: new Date(),
      })
      .onConflict((oc) => oc.column('name').doNothing())
      .execute();
  }

  await db.destroy();
  console.log(`Seeded ${EXERCISES.length} exercises`);
}

seed().catch(console.error);
