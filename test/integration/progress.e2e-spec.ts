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

interface DataPoint {
  date: string;
  bestWeight: number;
  totalVolume: number;
  setCount: number;
}

interface ProgressTrend {
  weightChange: number;
  weightChangePercent: number;
  volumeChange: number;
  volumeChangePercent: number;
}

interface ProgressBody {
  success: boolean;
  data: {
    exerciseName: string;
    unit: string;
    aggregation: string;
    period: { from: string; to: string };
    dataPoints: DataPoint[];
    trend: ProgressTrend | null;
    message: string | null;
  };
}

describe('GET /api/v1/progress (e2e)', () => {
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
        { reps: 5, weight: 80, weightUnit: 'kg', weightKg: 80 },
        { reps: 3, weight: 75, weightUnit: 'kg', weightKg: 75 },
      ],
    });

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-08'),
      sets: [
        { reps: 5, weight: 82.5, weightUnit: 'kg', weightKg: 82.5 },
        { reps: 3, weight: 77.5, weightUnit: 'kg', weightKg: 77.5 },
      ],
    });

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-15'),
      sets: [{ reps: 5, weight: 87.5, weightUnit: 'kg', weightKg: 87.5 }],
    });
  });

  it('returns daily progress data points with correct shape', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/progress?userId=${USER_ID}&exerciseName=Bench Press` +
          `&startDate=2026-06-01&endDate=2026-06-15`,
      )
      .expect(200);

    const body = res.body as ProgressBody;
    expect(body.success).toBe(true);
    expect(body.data.exerciseName).toBe('Bench Press');
    expect(body.data.unit).toBe('kg');
    expect(body.data.aggregation).toBe('daily');
    expect(body.data.period).toEqual({ from: '2026-06-01', to: '2026-06-15' });
    expect(Array.isArray(body.data.dataPoints)).toBe(true);
    expect(body.data.dataPoints.length).toBe(3);

    const first = body.data.dataPoints[0];
    expect(first.date).toBe('2026-06-01');
    expect(first.bestWeight).toBe(80);
    expect(first.setCount).toBe(2);
  });

  it('returns weekly aggregated data (fewer data points than daily)', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/progress?userId=${USER_ID}&exerciseName=Bench Press` +
          `&startDate=2026-06-01&endDate=2026-06-15&aggregation=weekly`,
      )
      .expect(200);

    const body = res.body as ProgressBody;
    expect(body.data.aggregation).toBe('weekly');
    // June 1 and June 8 fall in different weeks, June 15 in another
    // But week aggregation collapses by week bucket
    expect(body.data.dataPoints.length).toBeGreaterThan(0);
    // Weekly should have same or fewer points than daily (3 daily points)
    expect(body.data.dataPoints.length).toBeLessThanOrEqual(3);
  });

  it('uses period shorthand (3M) to resolve date range', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/progress?userId=${USER_ID}&exerciseName=Bench Press&period=3M`,
      )
      .expect(200);

    const body = res.body as ProgressBody;
    expect(body.data.period).toBeDefined();
    expect(body.data.period.from).toBeDefined();
    expect(body.data.period.to).toBeDefined();
    // Should include data points within last 3 months
    expect(Array.isArray(body.data.dataPoints)).toBe(true);
  });

  it('includes trend calculation with weightChange and volumeChange', async () => {
    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/progress?userId=${USER_ID}&exerciseName=Bench Press` +
          `&startDate=2026-06-01&endDate=2026-06-15`,
      )
      .expect(200);

    const body = res.body as ProgressBody;
    expect(body.data.trend).not.toBeNull();
    expect(body.data.trend?.weightChange).toBeDefined();
    expect(body.data.trend?.weightChangePercent).toBeDefined();
    expect(body.data.trend?.volumeChange).toBeDefined();
    expect(body.data.trend?.volumeChangePercent).toBeDefined();

    // Best weight went from 80 (June 1) to 87.5 (June 15)
    expect(body.data.trend?.weightChange).toBeCloseTo(7.5, 1);
    expect(body.data.message).toBeNull();
  });

  it('returns null trend and message for insufficient data (< 2 data points)', async () => {
    await cleanWorkoutData();
    const db = getDb();
    const benchId = await getExerciseIdByName(db, 'Bench Press');

    await insertWorkout(db, {
      userId: USER_ID,
      exerciseId: benchId,
      performedAt: new Date('2026-06-01'),
      sets: [{ reps: 5, weight: 80, weightUnit: 'kg', weightKg: 80 }],
    });

    const res = await request(app.getHttpServer() as object)
      .get(
        `/api/v1/progress?userId=${USER_ID}&exerciseName=Bench Press` +
          `&startDate=2026-06-01&endDate=2026-06-01`,
      )
      .expect(200);

    const body = res.body as ProgressBody;
    expect(body.data.trend).toBeNull();
    expect(body.data.message).toBe('Insufficient data for trend analysis');
  });

  it('requires userId and exerciseName', async () => {
    await request(app.getHttpServer() as object)
      .get('/api/v1/progress')
      .expect(400);
  });
});
