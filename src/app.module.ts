import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { KyselyModule } from 'nestjs-kysely';
import { PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import { AppController } from './app.controller';
import { ExercisesModule } from './exercises/exercises.module';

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
      }),
    }),
    ExercisesModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
