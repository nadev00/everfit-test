import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '../../src/app.module';
import { AllExceptionsFilter } from '../../src/common/filters/all-exceptions.filter';
import { Kysely } from 'kysely';
import { DB } from '../../src/database/types';

let app: INestApplication;
let db: Kysely<DB>;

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

  db = moduleRef.get<Kysely<DB>>('KyselyModuleConnectionToken');

  return app;
}

export function getDb(): Kysely<DB> {
  return db;
}

export async function cleanWorkoutData(): Promise<void> {
  await db.deleteFrom('workoutSets').execute();
  await db.deleteFrom('workouts').execute();
}

export async function closeTestApp(): Promise<void> {
  if (app) await app.close();
}
