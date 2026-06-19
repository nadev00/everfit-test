import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import {
  createTestApp,
  closeTestApp,
  cleanWorkoutData,
} from '../helpers/setup';

const TEST_USER_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

interface WorkoutEntry {
  id: string;
  exerciseName: string;
  date: string;
  setsCount: number;
}

interface WorkoutResponse {
  data: WorkoutEntry[];
  message: string;
}

interface ErrorResponse {
  message: string;
}

describe('POST /api/v1/workouts (e2e)', () => {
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

  it('logs a single workout entry', async () => {
    const res = await request(app.getHttpServer() as object)
      .post('/api/v1/workouts')
      .send({
        userId: TEST_USER_ID,
        entries: [
          {
            exerciseName: 'Bench Press',
            date: '2026-06-19',
            sets: [
              { reps: 8, weight: 135, unit: 'lb' },
              { reps: 6, weight: 155, unit: 'lb' },
            ],
          },
        ],
      })
      .expect(201);

    const body = res.body as WorkoutResponse;
    expect(body.data).toHaveLength(1);
    expect(body.data[0].exerciseName).toBe('Bench Press');
    expect(body.data[0].setsCount).toBe(2);
    expect(body.message).toContain('1 workout');
  });

  it('logs bulk workout entries', async () => {
    const res = await request(app.getHttpServer() as object)
      .post('/api/v1/workouts')
      .send({
        userId: TEST_USER_ID,
        entries: [
          {
            exerciseName: 'Bench Press',
            date: '2026-06-19',
            sets: [{ reps: 5, weight: 100, unit: 'kg' }],
          },
          {
            exerciseName: 'Squat',
            date: '2026-06-19',
            sets: [{ reps: 5, weight: 120, unit: 'kg' }],
          },
        ],
      })
      .expect(201);

    const body = res.body as WorkoutResponse;
    expect(body.data).toHaveLength(2);
    expect(body.message).toContain('2 workout');
  });

  it('rejects unknown exercise', async () => {
    const res = await request(app.getHttpServer() as object)
      .post('/api/v1/workouts')
      .send({
        userId: TEST_USER_ID,
        entries: [
          {
            exerciseName: 'Benchh Press',
            date: '2026-06-19',
            sets: [{ reps: 5, weight: 100, unit: 'kg' }],
          },
        ],
      })
      .expect(404);

    const body = res.body as ErrorResponse;
    expect(body.message).toContain('Unknown exercise');
  });

  it('rejects invalid unit', async () => {
    interface ValidationErrorResponse {
      message: string;
      details?: Array<{ message: string }>;
    }

    const res = await request(app.getHttpServer() as object)
      .post('/api/v1/workouts')
      .send({
        userId: TEST_USER_ID,
        entries: [
          {
            exerciseName: 'Bench Press',
            date: '2026-06-19',
            sets: [{ reps: 5, weight: 100, unit: 'stone' }],
          },
        ],
      })
      .expect(400);

    const body = res.body as ValidationErrorResponse;
    const allMessages = [
      body.message,
      ...(body.details?.map((d) => d.message) ?? []),
    ].join(' ');
    expect(allMessages).toMatch(/unit/i);
  });

  it('rejects negative weight', async () => {
    await request(app.getHttpServer() as object)
      .post('/api/v1/workouts')
      .send({
        userId: TEST_USER_ID,
        entries: [
          {
            exerciseName: 'Bench Press',
            date: '2026-06-19',
            sets: [{ reps: 5, weight: -10, unit: 'kg' }],
          },
        ],
      })
      .expect(400);
  });

  it('rejects empty sets array', async () => {
    await request(app.getHttpServer() as object)
      .post('/api/v1/workouts')
      .send({
        userId: TEST_USER_ID,
        entries: [
          {
            exerciseName: 'Bench Press',
            date: '2026-06-19',
            sets: [],
          },
        ],
      })
      .expect(400);
  });

  it('rejects zero reps', async () => {
    await request(app.getHttpServer() as object)
      .post('/api/v1/workouts')
      .send({
        userId: TEST_USER_ID,
        entries: [
          {
            exerciseName: 'Bench Press',
            date: '2026-06-19',
            sets: [{ reps: 0, weight: 100, unit: 'kg' }],
          },
        ],
      })
      .expect(400);
  });
});
