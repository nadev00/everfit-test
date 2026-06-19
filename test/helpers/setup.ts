import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../src/app.module';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter';
import { Kysely } from 'kysely';
import { Database } from '../../src/database/types';

let app: INestApplication;
let db: Kysely<Database>;

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.init();

  db = moduleRef.get<Kysely<Database>>('KyselyModuleConnectionToken');

  return app;
}

export function getDb(): Kysely<Database> {
  return db;
}

export async function cleanWorkoutData(): Promise<void> {
  await db.deleteFrom('workout_sets').execute();
  await db.deleteFrom('workouts').execute();
}

export async function closeTestApp(): Promise<void> {
  if (app) await app.close();
}
