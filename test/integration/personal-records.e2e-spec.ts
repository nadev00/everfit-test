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

interface PRsBody {
  data: {
    unit: string;
    heaviestSet: { weight: number; reps: number; achievedAt: string } | null;
    highestVolume: {
      weight: number;
      reps: number;
      volume: number;
      achievedAt: string;
    } | null;
    bestEstimated1RM: {
      weight: number;
      reps: number;
      estimated1RM: number;
      achievedAt: string;
    } | null;
    comparison?: {
      currentPeriod: unknown;
      previousPeriod: unknown;
    };
  };
}

describe('GET /api/v1/personal-records (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await closeTestApp();
  });

  beforeEach(async () => {
    await cleanWorkoutData();
    const db = getDb();
    const benchId = await getExerciseIdByName(db, 'Bench Press');

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-01'),
      sets: [
        { reps: 3, weight: 100, weightUnit: 'kg', weightKg: 100 },
        { reps: 10, weight: 80, weightUnit: 'kg', weightKg: 80 },
      ],
    });

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-15'),
      sets: [{ reps: 5, weight: 90, weightUnit: 'kg', weightKg: 90 }],
    });
  });

  it('returns heaviest set', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/personal-records?userId=${USER_ID}&exerciseName=Bench Press`,
      )
      .expect(200);

    const body = res.body as PRsBody;
    expect(body.data.heaviestSet?.weight).toBe(100);
    expect(body.data.heaviestSet?.reps).toBe(3);
  });

  it('returns highest volume set (reps * weight)', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/personal-records?userId=${USER_ID}&exerciseName=Bench Press`,
      )
      .expect(200);

    const body = res.body as PRsBody;
    // 10 * 80 = 800 > 3 * 100 = 300 > 5 * 90 = 450
    expect(body.data.highestVolume?.volume).toBe(800);
    expect(body.data.highestVolume?.reps).toBe(10);
    expect(body.data.highestVolume?.weight).toBe(80);
  });

  it('returns best estimated 1RM using Epley formula', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/personal-records?userId=${USER_ID}&exerciseName=Bench Press`,
      )
      .expect(200);

    const body = res.body as PRsBody;
    // Epley: weight * (1 + reps/30)
    // 100 * (1 + 3/30) = 110
    // 80 * (1 + 10/30) = 106.67
    // 90 * (1 + 5/30) = 105
    expect(body.data.bestEstimated1RM?.estimated1RM).toBeCloseTo(110, 0);
  });

  it('converts to requested unit', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/personal-records?userId=${USER_ID}&exerciseName=Bench Press&unit=lb`,
      )
      .expect(200);

    const body = res.body as PRsBody;
    expect(body.data.unit).toBe('lb');
    expect(body.data.heaviestSet?.weight).toBeCloseTo(220.46, 0);
  });

  it('returns comparison when periods provided', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/personal-records?userId=${USER_ID}&exerciseName=Bench Press` +
          `&currentFrom=2026-06-10&currentTo=2026-06-30` +
          `&previousFrom=2026-05-25&previousTo=2026-06-09`,
      )
      .expect(200);

    const body = res.body as PRsBody;
    expect(body.data.comparison).toBeDefined();
    expect(body.data.comparison?.currentPeriod).toBeDefined();
    expect(body.data.comparison?.previousPeriod).toBeDefined();
  });

  it('requires userId and exerciseName', async () => {
    await request(app.getHttpServer() as object)
      .get('/api/v1/personal-records')
      .expect(400);
  });
});
