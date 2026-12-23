-- CreateEnum
CREATE TYPE "request_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "feedback_status" AS ENUM ('PENDING', 'RESOLVED', 'REJECTED');

-- CreateTable
CREATE TABLE "class_decline_request" (
    "request_id" SERIAL NOT NULL,
    "class_id" INTEGER NOT NULL,
    "teacher_id" INTEGER NOT NULL,
    "admin_id" INTEGER,
    "reason" TEXT NOT NULL,
    "status" "request_status" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ(6),

    CONSTRAINT "class_decline_request_pkey" PRIMARY KEY ("request_id")
);

-- CreateTable
CREATE TABLE "quiz_feedback" (
    "feedback_id" SERIAL NOT NULL,
    "quiz_id" INTEGER NOT NULL,
    "teacher_id" INTEGER NOT NULL,
    "admin_id" INTEGER,
    "content" TEXT NOT NULL,
    "status" "feedback_status" NOT NULL DEFAULT 'PENDING',
    "admin_note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(6),

    CONSTRAINT "quiz_feedback_pkey" PRIMARY KEY ("feedback_id")
);

-- CreateIndex
CREATE INDEX "class_decline_request_class_id_idx" ON "class_decline_request"("class_id");

-- CreateIndex
CREATE INDEX "class_decline_request_teacher_id_idx" ON "class_decline_request"("teacher_id");

-- CreateIndex
CREATE INDEX "class_decline_request_status_idx" ON "class_decline_request"("status");

-- CreateIndex
CREATE INDEX "quiz_feedback_quiz_id_idx" ON "quiz_feedback"("quiz_id");

-- CreateIndex
CREATE INDEX "quiz_feedback_teacher_id_idx" ON "quiz_feedback"("teacher_id");

-- CreateIndex
CREATE INDEX "quiz_feedback_status_idx" ON "quiz_feedback"("status");

-- AddForeignKey
ALTER TABLE "class_decline_request" ADD CONSTRAINT "class_decline_request_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("class_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_decline_request" ADD CONSTRAINT "class_decline_request_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "class_decline_request" ADD CONSTRAINT "class_decline_request_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_feedback" ADD CONSTRAINT "quiz_feedback_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "quiz"("quiz_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_feedback" ADD CONSTRAINT "quiz_feedback_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_feedback" ADD CONSTRAINT "quiz_feedback_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- US-14: mỗi lớp chỉ có 1 đề xuất không dạy đang chờ (từ điển dữ liệu mục 2.3).
CREATE UNIQUE INDEX "class_decline_request_one_pending" ON "class_decline_request" ("class_id") WHERE "status" = 'PENDING';
-- Đề xuất đã xử lý thì có người duyệt và thời điểm duyệt; đang chờ thì chưa có.
ALTER TABLE "class_decline_request" ADD CONSTRAINT "class_decline_request_review_check"
  CHECK (("status" = 'PENDING') = ("admin_id" IS NULL) AND ("admin_id" IS NULL) = ("reviewed_at" IS NULL));
ALTER TABLE "quiz_feedback" ADD CONSTRAINT "quiz_feedback_resolve_check"
  CHECK (("status" = 'PENDING') = ("admin_id" IS NULL) AND ("admin_id" IS NULL) = ("resolved_at" IS NULL));
