import request from 'supertest';
import { createTestApp, closeTestApp } from '../helpers/setup';
import { INestApplication } from '@nestjs/common';

interface ExerciseItem {
  name: string;
  primaryMuscleGroup: string;
}

interface ExercisesResponse {
  data: ExerciseItem[];
}

describe('Exercises (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe('GET /api/v1/exercises', () => {
    it('returns seeded exercises', async () => {
      const res = await request(app.getHttpServer() as object)
        .get('/api/v1/exercises')
        .expect(200);

      const body = res.body as ExercisesResponse;
      expect(body.data).toBeInstanceOf(Array);
      expect(body.data.length).toBeGreaterThan(0);
      expect(body.data[0]).toHaveProperty('name');
      expect(body.data[0]).toHaveProperty('primaryMuscleGroup');
    });

    it('filters by search term (partial match)', async () => {
      const res = await request(app.getHttpServer() as object)
        .get('/api/v1/exercises?search=bench')
        .expect(200);

      const body = res.body as ExercisesResponse;
      expect(body.data.length).toBeGreaterThanOrEqual(1);
      body.data.forEach((e) => {
        expect(e.name.toLowerCase()).toContain('bench');
      });
    });

    it('filters by muscle group', async () => {
      const res = await request(app.getHttpServer() as object)
        .get('/api/v1/exercises?muscleGroup=chest')
        .expect(200);

      const body = res.body as ExercisesResponse;
      expect(body.data.length).toBeGreaterThanOrEqual(1);
      body.data.forEach((e) => {
        expect(e.primaryMuscleGroup).toBe('chest');
      });
    });

    it('returns empty array for no match', async () => {
      const res = await request(app.getHttpServer() as object)
        .get('/api/v1/exercises?search=nonexistent_exercise_xyz')
        .expect(200);

      const body = res.body as ExercisesResponse;
      expect(body.data).toEqual([]);
    });
  });
});
