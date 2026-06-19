import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { KyselyModule } from 'nestjs-kysely';
import { CamelCasePlugin, PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import { AppController } from './app.controller';
import { ExercisesModule } from './exercises/exercises.module';
import { WorkoutsModule } from './workouts/workouts.module';
import { PersonalRecordsModule } from './personal-records/personal-records.module';
import { ProgressModule } from './progress/progress.module';
import { InsightsModule } from './insights/insights.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    KyselyModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        dialect: new PostgresDialect({
          pool: new Pool({
            connectionString: config.getOrThrow('DATABASE_URL'),
          }),
        }),
        plugins: [new CamelCasePlugin()],
      }),
    }),
    ExercisesModule,
    WorkoutsModule,
    PersonalRecordsModule,
    ProgressModule,
    InsightsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
