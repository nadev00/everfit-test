import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import {
  createTestApp,
  closeTestApp,
  cleanWorkoutData,
  getDb,
} from '../helpers/setup';
import { insertWorkout, getExerciseIdByName } from '../helpers/fixtures';

const USER_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

interface WorkoutSet {
  setOrder: number;
  reps: number;
  weight: number;
  unit: string;
}

interface WorkoutHistoryItem {
  id: string;
  exerciseName: string;
  muscleGroup: string | null;
  performedAt: string;
  sets: WorkoutSet[];
}

interface PaginationMeta {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

interface PaginatedBody {
  data: WorkoutHistoryItem[];
  pagination: PaginationMeta;
}

describe('GET /api/v1/workouts (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await closeTestApp();
  });

  beforeEach(async () => {
    await cleanWorkoutData();
  });

  it('returns workout history for a user', async () => {
    const db = getDb();
    const benchId = await getExerciseIdByName(db, 'Bench Press');
    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-19'),
      sets: [{ reps: 8, weight: 100, weightUnit: 'kg', weightKg: 100 }],
    });

    const res = await request(app.getHttpServer() as object)
      .get(`/api/v1/workouts?userId=${USER_ID}`)
      .expect(200);

    const body = res.body as PaginatedBody;
    expect(body.data).toHaveLength(1);
    expect(body.data[0].exerciseName).toBe('Bench Press');
    expect(body.data[0].sets).toHaveLength(1);
    expect(body.pagination).toBeDefined();
  });

  it('requires userId', async () => {
    await request(app.getHttpServer() as object)
      .get('/api/v1/workouts')
      .expect(400);
  });

  it('filters by exercise name (partial match)', async () => {
    const db = getDb();
    const benchId = await getExerciseIdByName(db, 'Bench Press');
    const squatId = await getExerciseIdByName(db, 'Squat');

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-19'),
      sets: [{ reps: 5, weight: 100, weightUnit: 'kg', weightKg: 100 }],
    });
    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: squatId,
      performedAt: new Date('2026-06-19'),
      sets: [{ reps: 5, weight: 120, weightUnit: 'kg', weightKg: 120 }],
    });

    const res = await request(app.getHttpServer() as object)
      .get(`/api/v1/workouts?userId=${USER_ID}&exercise=bench`)
      .expect(200);

    const body = res.body as PaginatedBody;
    expect(body.data).toHaveLength(1);
    expect(body.data[0].exerciseName).toBe('Bench Press');
  });

  it('filters by date range', async () => {
    const db = getDb();
    const benchId = await getExerciseIdByName(db, 'Bench Press');

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-01'),
      sets: [{ reps: 5, weight: 100, weightUnit: 'kg', weightKg: 100 }],
    });
    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-15'),
      sets: [{ reps: 5, weight: 105, weightUnit: 'kg', weightKg: 105 }],
    });

    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/workouts?userId=${USER_ID}&startDate=2026-06-10&endDate=2026-06-20`,
      )
      .expect(200);

    const body = res.body as PaginatedBody;
    expect(body.data).toHaveLength(1);
  });

  it('paginates with cursor', async () => {
    const db = getDb();
    const benchId = await getExerciseIdByName(db, 'Bench Press');

    for (let i = 1; i <= 5; i++) {
      await insertWorkout(db, {
        userId: USER_ID,
        exerciseId: benchId,
        performedAt: new Date(`2026-06-${String(i).padStart(2, '0')}`),
        sets: [{ reps: 5, weight: 100, weightUnit: 'kg', weightKg: 100 }],
      });
    }

    const page1Res = await request(app.getHttpServer() as object)
      .get(`/api/v1/workouts?userId=${USER_ID}&limit=2`)
      .expect(200);

    const page1 = page1Res.body as PaginatedBody;
    expect(page1.data).toHaveLength(2);
    expect(page1.pagination.hasMore).toBe(true);

    const page2Res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/workouts?userId=${USER_ID}&limit=2&cursor=${page1.pagination.nextCursor ?? ''}`,
      )
      .expect(200);

    const page2 = page2Res.body as PaginatedBody;
    expect(page2.data).toHaveLength(2);
    expect(page2.data[0].id).not.toBe(page1.data[0].id);
  });

  it('returns empty for date range with no data', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/workouts?userId=${USER_ID}&startDate=2020-01-01&endDate=2020-01-31`,
      )
      .expect(200);

    const body = res.body as PaginatedBody;
    expect(body.data).toEqual([]);
  });

  it('converts units when requested', async () => {
    const db = getDb();
    const benchId = await getExerciseIdByName(db, 'Bench Press');
    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-19'),
      sets: [{ reps: 5, weight: 100, weightUnit: 'kg', weightKg: 100 }],
    });

    const res = await request(app.getHttpServer() as object)
      .get(`/api/v1/workouts?userId=${USER_ID}&unit=lb`)
      .expect(200);

    const body = res.body as PaginatedBody;
    expect(body.data[0].sets[0].unit).toBe('lb');
    expect(body.data[0].sets[0].weight).toBeCloseTo(220.46, 0);
  });
});
