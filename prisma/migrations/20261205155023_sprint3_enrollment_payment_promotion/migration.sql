-- CreateEnum
CREATE TYPE "enrollment_status" AS ENUM ('PENDING_PAYMENT', 'DEPOSITED', 'PAID', 'CANCELLED');

-- CreateEnum
CREATE TYPE "course_detail_status" AS ENUM ('PENDING', 'STUDYING', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "payment_type" AS ENUM ('DEPOSIT', 'REMAINDER', 'FULL', 'REFUND');

-- CreateEnum
CREATE TYPE "payment_method" AS ENUM ('STRIPE', 'SIMULATED');

-- CreateEnum
CREATE TYPE "payment_status" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED');

-- CreateEnum
CREATE TYPE "payment_plan" AS ENUM ('FULL', 'DEPOSIT');

-- CreateEnum
CREATE TYPE "discount_source" AS ENUM ('NONE', 'PROMOTION', 'VOUCHER');

-- CreateEnum
CREATE TYPE "discount_type" AS ENUM ('PERCENT', 'AMOUNT');

-- CreateEnum
CREATE TYPE "promotion_status" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');

-- CreateTable
CREATE TABLE "enrollment" (
    "enrollment_id" SERIAL NOT NULL,
    "student_id" INTEGER NOT NULL,
    "tuition" INTEGER NOT NULL,
    "deposit" INTEGER NOT NULL,
    "status" "enrollment_status" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "date_course_enroll" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payment_plan" "payment_plan" NOT NULL DEFAULT 'FULL',
    "original_total" INTEGER NOT NULL,
    "discount_total" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "enrollment_pkey" PRIMARY KEY ("enrollment_id")
);

-- CreateTable
CREATE TABLE "student_courses_detail" (
    "st_course_id" SERIAL NOT NULL,
    "enrollment_id" INTEGER NOT NULL,
    "student_id" INTEGER NOT NULL,
    "class_id" INTEGER NOT NULL,
    "tuition_fee" INTEGER NOT NULL,
    "course_process" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "middle_exam_point" DECIMAL(5,2),
    "last_exam_point" DECIMAL(5,2),
    "status" "course_detail_status" NOT NULL DEFAULT 'PENDING',
    "deposit_fee" INTEGER NOT NULL,
    "discount_amount" INTEGER NOT NULL DEFAULT 0,
    "discount_source" "discount_source" NOT NULL DEFAULT 'NONE',
    "promotion_id" INTEGER,
    "final_fee" INTEGER NOT NULL,

    CONSTRAINT "student_courses_detail_pkey" PRIMARY KEY ("st_course_id")
);

-- CreateTable
CREATE TABLE "study" (
    "student_id" INTEGER NOT NULL,
    "class_id" INTEGER NOT NULL,

    CONSTRAINT "study_pkey" PRIMARY KEY ("student_id","class_id")
);

-- CreateTable
CREATE TABLE "payment" (
    "payment_id" SERIAL NOT NULL,
    "enrollment_id" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "payment_type" "payment_type" NOT NULL,
    "method" "payment_method" NOT NULL,
    "transaction_code" VARCHAR(255),
    "status" "payment_status" NOT NULL DEFAULT 'PENDING',
    "paid_at" TIMESTAMPTZ(6),
    "description" TEXT,

    CONSTRAINT "payment_pkey" PRIMARY KEY ("payment_id")
);

-- CreateTable
CREATE TABLE "lesson_progress" (
    "progress_id" SERIAL NOT NULL,
    "st_course_id" INTEGER NOT NULL,
    "lesson_id" INTEGER NOT NULL,
    "completed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lesson_progress_pkey" PRIMARY KEY ("progress_id")
);

-- CreateTable
CREATE TABLE "promotion" (
    "promotion_id" SERIAL NOT NULL,
    "admin_id" INTEGER NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "discount_type" "discount_type" NOT NULL,
    "discount_value" INTEGER NOT NULL,
    "max_discount" INTEGER,
    "start_at" TIMESTAMPTZ(6) NOT NULL,
    "end_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "promotion_status" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promotion_pkey" PRIMARY KEY ("promotion_id")
);

-- CreateTable
CREATE TABLE "promotion_course" (
    "promotion_id" INTEGER NOT NULL,
    "course_id" INTEGER NOT NULL,

    CONSTRAINT "promotion_course_pkey" PRIMARY KEY ("promotion_id","course_id")
);

-- CreateIndex
CREATE INDEX "enrollment_student_id_status_idx" ON "enrollment"("student_id", "status");

-- CreateIndex
CREATE INDEX "student_courses_detail_enrollment_id_idx" ON "student_courses_detail"("enrollment_id");

-- CreateIndex
CREATE INDEX "student_courses_detail_class_id_idx" ON "student_courses_detail"("class_id");

-- CreateIndex
CREATE INDEX "student_courses_detail_promotion_id_idx" ON "student_courses_detail"("promotion_id");

-- CreateIndex
CREATE INDEX "study_class_id_idx" ON "study"("class_id");

-- CreateIndex
CREATE UNIQUE INDEX "payment_transaction_code_key" ON "payment"("transaction_code");

-- CreateIndex
CREATE INDEX "payment_enrollment_id_idx" ON "payment"("enrollment_id");

-- CreateIndex
CREATE INDEX "payment_status_idx" ON "payment"("status");

-- CreateIndex
CREATE INDEX "lesson_progress_lesson_id_idx" ON "lesson_progress"("lesson_id");

-- CreateIndex
CREATE UNIQUE INDEX "lesson_progress_st_course_id_lesson_id_key" ON "lesson_progress"("st_course_id", "lesson_id");

-- CreateIndex
CREATE INDEX "promotion_admin_id_idx" ON "promotion"("admin_id");

-- CreateIndex
CREATE INDEX "promotion_status_start_at_end_at_idx" ON "promotion"("status", "start_at", "end_at");

-- CreateIndex
CREATE INDEX "promotion_course_course_id_idx" ON "promotion_course"("course_id");

-- AddForeignKey
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_courses_detail" ADD CONSTRAINT "student_courses_detail_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollment"("enrollment_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_courses_detail" ADD CONSTRAINT "student_courses_detail_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_courses_detail" ADD CONSTRAINT "student_courses_detail_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("class_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_courses_detail" ADD CONSTRAINT "student_courses_detail_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion"("promotion_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study" ADD CONSTRAINT "study_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "study" ADD CONSTRAINT "study_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("class_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment" ADD CONSTRAINT "payment_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollment"("enrollment_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_st_course_id_fkey" FOREIGN KEY ("st_course_id") REFERENCES "student_courses_detail"("st_course_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lesson"("lesson_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion" ADD CONSTRAINT "promotion_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_course" ADD CONSTRAINT "promotion_course_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion"("promotion_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_course" ADD CONSTRAINT "promotion_course_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Ràng buộc viết tay theo docs/database/data-dictionary.md v1.2 (Prisma không khai báo được)
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_money_check" CHECK ("tuition" >= 0 AND "deposit" >= 0 AND "deposit" <= "tuition" AND "original_total" >= 0 AND "discount_total" >= 0 AND "discount_total" <= "original_total");
ALTER TABLE "student_courses_detail" ADD CONSTRAINT "scd_money_check" CHECK ("tuition_fee" >= 0 AND "deposit_fee" >= 0 AND "deposit_fee" <= "tuition_fee" AND "discount_amount" >= 0 AND "discount_amount" <= "tuition_fee" AND "final_fee" = "tuition_fee" - "discount_amount");
ALTER TABLE "student_courses_detail" ADD CONSTRAINT "scd_course_process_check" CHECK ("course_process" >= 0 AND "course_process" <= 100);
ALTER TABLE "student_courses_detail" ADD CONSTRAINT "scd_points_check" CHECK (("middle_exam_point" IS NULL OR "middle_exam_point" BETWEEN 0 AND 10) AND ("last_exam_point" IS NULL OR "last_exam_point" BETWEEN 0 AND 10));
ALTER TABLE "student_courses_detail" ADD CONSTRAINT "scd_promotion_check" CHECK (("discount_source" = 'PROMOTION') = ("promotion_id" IS NOT NULL));
-- BR-21: mỗi học viên chỉ có một đăng ký còn hiệu lực cho mỗi lớp; vẫn đăng ký lại được sau khi đơn cũ bị huỷ
CREATE UNIQUE INDEX "scd_student_class_active_key" ON "student_courses_detail"("student_id", "class_id") WHERE "status" <> 'CANCELLED';
ALTER TABLE "payment" ADD CONSTRAINT "payment_amount_check" CHECK ("amount" > 0);
ALTER TABLE "promotion" ADD CONSTRAINT "promotion_value_check" CHECK ("discount_value" > 0 AND ("discount_type" <> 'PERCENT' OR "discount_value" <= 100) AND ("max_discount" IS NULL OR "max_discount" > 0));
ALTER TABLE "promotion" ADD CONSTRAINT "promotion_dates_check" CHECK ("end_at" > "start_at");
