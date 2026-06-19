CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateTable
CREATE TABLE "exercises" (
    "id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "primary_muscle_group" VARCHAR(100),
    "secondary_muscle_groups" TEXT[],
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workouts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "exercise_id" UUID NOT NULL,
    "performed_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_sets" (
    "id" UUID NOT NULL,
    "workout_id" UUID NOT NULL,
    "set_order" SMALLINT NOT NULL,
    "reps" INTEGER NOT NULL,
    "weight" DECIMAL(10,2) NOT NULL,
    "weight_unit" VARCHAR(10) NOT NULL,
    "weight_kg" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workout_sets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "exercises_name_key" ON "exercises"("name");

-- CreateIndex
CREATE INDEX "idx_workouts_user_performed" ON "workouts"("user_id", "performed_at" DESC);

-- CreateIndex
CREATE INDEX "idx_workouts_user_exercise" ON "workouts"("user_id", "exercise_id");

-- CreateIndex
CREATE INDEX "idx_sets_workout" ON "workout_sets"("workout_id");

-- CreateIndex
CREATE INDEX "idx_sets_weight_kg" ON "workout_sets"("workout_id", "weight_kg" DESC);

-- AddForeignKey
ALTER TABLE "workouts" ADD CONSTRAINT "workouts_exercise_id_fkey" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_workout_id_fkey" FOREIGN KEY ("workout_id") REFERENCES "workouts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "workout_sets" ADD CONSTRAINT chk_reps_positive CHECK (reps > 0);
ALTER TABLE "workout_sets" ADD CONSTRAINT chk_weight_non_negative CHECK (weight >= 0);
ALTER TABLE "workout_sets" ADD CONSTRAINT chk_weight_kg_non_negative CHECK (weight_kg >= 0);

CREATE INDEX idx_exercises_name_trgm ON exercises USING gin(name gin_trgm_ops);
