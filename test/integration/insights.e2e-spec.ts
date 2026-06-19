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

interface InsightResult {
  type: string;
  data: unknown;
}

interface InsightsBody {
  success: boolean;
  data: {
    period: { from: string; to: string };
    insights: InsightResult[];
  };
}

describe('GET /api/v1/insights (e2e)', () => {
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
    const squatId = await getExerciseIdByName(db, 'Squat');

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-01'),
      sets: [{ reps: 5, weight: 80, weightUnit: 'kg', weightKg: 80 }],
    });

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-08'),
      sets: [{ reps: 5, weight: 82.5, weightUnit: 'kg', weightKg: 82.5 }],
    });

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: squatId,
      performedAt: new Date('2026-06-05'),
      sets: [{ reps: 5, weight: 100, weightUnit: 'kg', weightKg: 100 }],
    });
  });

  it('returns all 4 insight types in response', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/insights?userId=${USER_ID}&startDate=2026-06-01&endDate=2026-06-30`,
      )
      .expect(200);

    const body = res.body as InsightsBody;
    expect(body.success).toBe(true);
    expect(body.data.period).toEqual({ from: '2026-06-01', to: '2026-06-30' });
    expect(Array.isArray(body.data.insights)).toBe(true);
    expect(body.data.insights).toHaveLength(4);

    const types = body.data.insights.map((i) => i.type);
    expect(types).toContain('most_trained_exercises');
    expect(types).toContain('training_frequency');
    expect(types).toContain('muscle_group_balance');
    expect(types).toContain('training_gaps');
  });

  it('most_trained shows correct top exercise by frequency', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/insights?userId=${USER_ID}&startDate=2026-06-01&endDate=2026-06-30`,
      )
      .expect(200);

    const body = res.body as InsightsBody;
    const mostTrained = body.data.insights.find(
      (i) => i.type === 'most_trained_exercises',
    );
    expect(mostTrained).toBeDefined();
    const data = mostTrained!.data as {
      byFrequency: Array<{ exerciseName: string; sessionCount: number }>;
    };
    expect(data.byFrequency.length).toBeGreaterThan(0);
    expect(data.byFrequency[0].exerciseName).toBe('Bench Press');
    expect(data.byFrequency[0].sessionCount).toBe(2);
  });

  it('training_frequency returns sessions per week > 0', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/insights?userId=${USER_ID}&startDate=2026-06-01&endDate=2026-06-30`,
      )
      .expect(200);

    const body = res.body as InsightsBody;
    const freq = body.data.insights.find(
      (i) => i.type === 'training_frequency',
    );
    expect(freq).toBeDefined();
    const data = freq!.data as {
      totalSessions: number;
      weeksInPeriod: number;
      sessionsPerWeek: number;
    };
    expect(data.totalSessions).toBeGreaterThan(0);
    expect(data.sessionsPerWeek).toBeGreaterThan(0);
  });

  it('muscle_group_balance returns distribution array', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/insights?userId=${USER_ID}&startDate=2026-06-01&endDate=2026-06-30`,
      )
      .expect(200);

    const body = res.body as InsightsBody;
    const balance = body.data.insights.find(
      (i) => i.type === 'muscle_group_balance',
    );
    expect(balance).toBeDefined();
    const data = balance!.data as {
      distribution: Array<{ muscleGroup: string; percentage: number }>;
    };
    expect(Array.isArray(data.distribution)).toBe(true);
    expect(data.distribution.length).toBeGreaterThan(0);
  });

  it('returns 400 when userId is missing', async () => {
    const res = await request(app.getHttpServer() as object)
      .get('/api/v1/insights')
      .expect(400);

    expect(res.body).toBeDefined();
  });
});
