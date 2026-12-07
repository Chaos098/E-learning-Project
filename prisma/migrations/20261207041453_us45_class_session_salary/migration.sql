-- CreateEnum
CREATE TYPE "session_status" AS ENUM ('SCHEDULED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "salary_status" AS ENUM ('DRAFT', 'APPROVED', 'PAID');

-- CreateTable
CREATE TABLE "class_session" (
    "session_id" SERIAL NOT NULL,
    "class_id" INTEGER NOT NULL,
    "teacher_id" INTEGER NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "session_status" NOT NULL DEFAULT 'SCHEDULED',
    "check_in_at" TIMESTAMPTZ(6),
    "check_out_at" TIMESTAMPTZ(6),
    "adjusted_by" INTEGER,
    "adjust_reason" TEXT,
    "adjusted_at" TIMESTAMPTZ(6),

    CONSTRAINT "class_session_pkey" PRIMARY KEY ("session_id")
);

-- CreateTable
CREATE TABLE "salary_config" (
    "config_id" SERIAL NOT NULL,
    "admin_id" INTEGER NOT NULL,
    "effective_from" DATE NOT NULL,
    "hourly_rate" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "salary_config_pkey" PRIMARY KEY ("config_id")
);

-- CreateTable
CREATE TABLE "salary" (
    "salary_id" SERIAL NOT NULL,
    "teacher_id" INTEGER NOT NULL,
    "admin_id" INTEGER NOT NULL,
    "month" DATE NOT NULL,
    "salary_coefficient" DECIMAL(4,2) NOT NULL,
    "total_minutes" INTEGER NOT NULL,
    "hourly_rate" INTEGER NOT NULL,
    "total_amount" INTEGER NOT NULL,
    "status" "salary_status" NOT NULL DEFAULT 'DRAFT',
    "date_created" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "salary_pkey" PRIMARY KEY ("salary_id")
);

-- CreateIndex
CREATE INDEX "class_session_class_id_starts_at_idx" ON "class_session"("class_id", "starts_at");

-- CreateIndex
CREATE INDEX "class_session_teacher_id_starts_at_idx" ON "class_session"("teacher_id", "starts_at");

-- CreateIndex
CREATE INDEX "class_session_adjusted_by_idx" ON "class_session"("adjusted_by");

-- CreateIndex
CREATE UNIQUE INDEX "salary_config_effective_from_key" ON "salary_config"("effective_from");

-- CreateIndex
CREATE INDEX "salary_config_admin_id_idx" ON "salary_config"("admin_id");

-- CreateIndex
CREATE INDEX "salary_admin_id_idx" ON "salary"("admin_id");

-- CreateIndex
CREATE INDEX "salary_month_status_idx" ON "salary"("month", "status");

-- CreateIndex
CREATE UNIQUE INDEX "salary_teacher_id_month_key" ON "salary"("teacher_id", "month");

-- AddForeignKey
ALTER TABLE "class_session" ADD CONSTRAINT "class_session_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("class_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_session" ADD CONSTRAINT "class_session_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_session" ADD CONSTRAINT "class_session_adjusted_by_fkey" FOREIGN KEY ("adjusted_by") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary_config" ADD CONSTRAINT "salary_config_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary" ADD CONSTRAINT "salary_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "salary" ADD CONSTRAINT "salary_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------- Ràng buộc theo từ điển dữ liệu mục 2.3 (ERD v1.3, Q-95) ----------
ALTER TABLE "class_session" ADD CONSTRAINT "class_session_time_check" CHECK ("ends_at" > "starts_at");
ALTER TABLE "class_session" ADD CONSTRAINT "class_session_checkout_check"
  CHECK ("check_out_at" IS NULL OR ("check_in_at" IS NOT NULL AND "check_out_at" >= "check_in_at"));
-- Sửa chấm công phải có lý do, người sửa và thời điểm sửa (đề xuất 6 của Q-95).
ALTER TABLE "class_session" ADD CONSTRAINT "class_session_adjust_check"
  CHECK (("adjusted_by" IS NULL) = ("adjust_reason" IS NULL) AND ("adjusted_by" IS NULL) = ("adjusted_at" IS NULL));
ALTER TABLE "salary_config" ADD CONSTRAINT "salary_config_rate_check" CHECK ("hourly_rate" > 0);
ALTER TABLE "salary" ADD CONSTRAINT "salary_amount_check"
  CHECK ("total_minutes" >= 0 AND "hourly_rate" > 0 AND "total_amount" >= 0 AND "salary_coefficient" > 0);
ALTER TABLE "salary" ADD CONSTRAINT "salary_month_check" CHECK (EXTRACT(DAY FROM "month") = 1);
