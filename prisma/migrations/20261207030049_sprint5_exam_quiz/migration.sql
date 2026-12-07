-- CreateEnum
CREATE TYPE "question_type" AS ENUM ('SINGLE', 'ESSAY');

-- CreateEnum
CREATE TYPE "question_status" AS ENUM ('ACTIVE', 'HIDDEN');

-- CreateEnum
CREATE TYPE "attempt_status" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'GRADED');

-- CreateEnum
CREATE TYPE "quiz_type" AS ENUM ('MCQ', 'FILE');

-- CreateEnum
CREATE TYPE "quiz_status" AS ENUM ('DRAFT', 'PUBLISHED', 'CLOSED');

-- AlterTable
ALTER TABLE "exam" ADD COLUMN     "answers_published_at" TIMESTAMPTZ(6),
ADD COLUMN     "close_at" TIMESTAMPTZ(6),
ADD COLUMN     "duration_minutes" INTEGER,
ADD COLUMN     "open_at" TIMESTAMPTZ(6),
ADD COLUMN     "question_count" INTEGER;

-- CreateTable
CREATE TABLE "questions" (
    "question_id" SERIAL NOT NULL,
    "course_id" INTEGER NOT NULL,
    "teacher_id" INTEGER NOT NULL,
    "question_type" "question_type" NOT NULL,
    "description" TEXT NOT NULL,
    "status" "question_status" NOT NULL DEFAULT 'ACTIVE',
    "date_question_created" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("question_id")
);

-- CreateTable
CREATE TABLE "question_option" (
    "option_id" SERIAL NOT NULL,
    "question_id" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL DEFAULT false,
    "order_no" INTEGER NOT NULL,

    CONSTRAINT "question_option_pkey" PRIMARY KEY ("option_id")
);

-- CreateTable
CREATE TABLE "exam_question" (
    "exam_question_id" SERIAL NOT NULL,
    "exam_id" INTEGER NOT NULL,
    "question_id" INTEGER NOT NULL,
    "order_no" INTEGER NOT NULL,

    CONSTRAINT "exam_question_pkey" PRIMARY KEY ("exam_question_id")
);

-- CreateTable
CREATE TABLE "answer" (
    "answer_id" SERIAL NOT NULL,
    "exam_id" INTEGER NOT NULL,
    "student_id" INTEGER NOT NULL,
    "graded_by" INTEGER,
    "attempt_no" INTEGER NOT NULL,
    "score" DECIMAL(5,2),
    "status" "attempt_status" NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_at" TIMESTAMPTZ(6),
    "graded_at" TIMESTAMPTZ(6),

    CONSTRAINT "answer_pkey" PRIMARY KEY ("answer_id")
);

-- CreateTable
CREATE TABLE "answer_detail" (
    "answer_detail_id" SERIAL NOT NULL,
    "answer_id" INTEGER NOT NULL,
    "question_id" INTEGER NOT NULL,
    "chosen_option_id" INTEGER,
    "answer_text" TEXT,
    "is_correct" BOOLEAN,
    "point_earned" DECIMAL(5,2),
    "teacher_comment" TEXT,

    CONSTRAINT "answer_detail_pkey" PRIMARY KEY ("answer_detail_id")
);

-- CreateTable
CREATE TABLE "quiz" (
    "quiz_id" SERIAL NOT NULL,
    "class_id" INTEGER NOT NULL,
    "section_id" INTEGER NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "quiz_type" "quiz_type" NOT NULL,
    "description" TEXT,
    "attachment_url" VARCHAR(500),
    "time_limit" INTEGER,
    "due_at" TIMESTAMPTZ(6),
    "max_attempts" INTEGER NOT NULL,
    "status" "quiz_status" NOT NULL DEFAULT 'DRAFT',
    "date_created" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMPTZ(6),

    CONSTRAINT "quiz_pkey" PRIMARY KEY ("quiz_id")
);

-- CreateTable
CREATE TABLE "quiz_question" (
    "quiz_question_id" SERIAL NOT NULL,
    "quiz_id" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "order_no" INTEGER NOT NULL,
    "point" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "quiz_question_pkey" PRIMARY KEY ("quiz_question_id")
);

-- CreateTable
CREATE TABLE "quiz_option" (
    "option_id" SERIAL NOT NULL,
    "quiz_question_id" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "is_correct" BOOLEAN NOT NULL DEFAULT false,
    "order_no" INTEGER NOT NULL,

    CONSTRAINT "quiz_option_pkey" PRIMARY KEY ("option_id")
);

-- CreateTable
CREATE TABLE "quiz_result" (
    "result_id" SERIAL NOT NULL,
    "quiz_id" INTEGER NOT NULL,
    "student_id" INTEGER NOT NULL,
    "attempt_no" INTEGER NOT NULL,
    "file_url" VARCHAR(500),
    "score" DECIMAL(5,2),
    "teacher_comment" TEXT,
    "adjust_note" TEXT,
    "status" "attempt_status" NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_at" TIMESTAMPTZ(6),
    "graded_at" TIMESTAMPTZ(6),

    CONSTRAINT "quiz_result_pkey" PRIMARY KEY ("result_id")
);

-- CreateTable
CREATE TABLE "quiz_result_detail" (
    "detail_id" SERIAL NOT NULL,
    "result_id" INTEGER NOT NULL,
    "quiz_question_id" INTEGER NOT NULL,
    "chosen_option_id" INTEGER,
    "is_correct" BOOLEAN,
    "point_earned" DECIMAL(5,2),

    CONSTRAINT "quiz_result_detail_pkey" PRIMARY KEY ("detail_id")
);

-- CreateIndex
CREATE INDEX "questions_course_id_status_question_type_idx" ON "questions"("course_id", "status", "question_type");

-- CreateIndex
CREATE INDEX "questions_teacher_id_idx" ON "questions"("teacher_id");

-- CreateIndex
CREATE INDEX "question_option_question_id_order_no_idx" ON "question_option"("question_id", "order_no");

-- CreateIndex
CREATE INDEX "exam_question_question_id_idx" ON "exam_question"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "exam_question_exam_id_question_id_key" ON "exam_question"("exam_id", "question_id");

-- CreateIndex
CREATE INDEX "answer_student_id_idx" ON "answer"("student_id");

-- CreateIndex
CREATE INDEX "answer_exam_id_status_idx" ON "answer"("exam_id", "status");

-- CreateIndex
CREATE INDEX "answer_graded_by_idx" ON "answer"("graded_by");

-- CreateIndex
CREATE UNIQUE INDEX "answer_exam_id_student_id_attempt_no_key" ON "answer"("exam_id", "student_id", "attempt_no");

-- CreateIndex
CREATE INDEX "answer_detail_question_id_idx" ON "answer_detail"("question_id");

-- CreateIndex
CREATE INDEX "answer_detail_chosen_option_id_idx" ON "answer_detail"("chosen_option_id");

-- CreateIndex
CREATE UNIQUE INDEX "answer_detail_answer_id_question_id_key" ON "answer_detail"("answer_id", "question_id");

-- CreateIndex
CREATE INDEX "quiz_section_id_idx" ON "quiz"("section_id");

-- CreateIndex
CREATE UNIQUE INDEX "quiz_class_id_section_id_key" ON "quiz"("class_id", "section_id");

-- CreateIndex
CREATE INDEX "quiz_question_quiz_id_order_no_idx" ON "quiz_question"("quiz_id", "order_no");

-- CreateIndex
CREATE INDEX "quiz_option_quiz_question_id_order_no_idx" ON "quiz_option"("quiz_question_id", "order_no");

-- CreateIndex
CREATE INDEX "quiz_result_student_id_idx" ON "quiz_result"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "quiz_result_quiz_id_student_id_attempt_no_key" ON "quiz_result"("quiz_id", "student_id", "attempt_no");

-- CreateIndex
CREATE INDEX "quiz_result_detail_quiz_question_id_idx" ON "quiz_result_detail"("quiz_question_id");

-- CreateIndex
CREATE INDEX "quiz_result_detail_chosen_option_id_idx" ON "quiz_result_detail"("chosen_option_id");

-- CreateIndex
CREATE UNIQUE INDEX "quiz_result_detail_result_id_quiz_question_id_key" ON "quiz_result_detail"("result_id", "quiz_question_id");

-- CreateIndex
CREATE INDEX "exam_status_open_at_idx" ON "exam"("status", "open_at");

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_option" ADD CONSTRAINT "question_option_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("question_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_question" ADD CONSTRAINT "exam_question_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exam"("exam_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_question" ADD CONSTRAINT "exam_question_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("question_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answer" ADD CONSTRAINT "answer_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exam"("exam_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answer" ADD CONSTRAINT "answer_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answer" ADD CONSTRAINT "answer_graded_by_fkey" FOREIGN KEY ("graded_by") REFERENCES "teacher"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answer_detail" ADD CONSTRAINT "answer_detail_answer_id_fkey" FOREIGN KEY ("answer_id") REFERENCES "answer"("answer_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answer_detail" ADD CONSTRAINT "answer_detail_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("question_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answer_detail" ADD CONSTRAINT "answer_detail_chosen_option_id_fkey" FOREIGN KEY ("chosen_option_id") REFERENCES "question_option"("option_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz" ADD CONSTRAINT "quiz_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("class_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz" ADD CONSTRAINT "quiz_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "section"("section_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_question" ADD CONSTRAINT "quiz_question_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "quiz"("quiz_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_option" ADD CONSTRAINT "quiz_option_quiz_question_id_fkey" FOREIGN KEY ("quiz_question_id") REFERENCES "quiz_question"("quiz_question_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_result" ADD CONSTRAINT "quiz_result_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "quiz"("quiz_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_result" ADD CONSTRAINT "quiz_result_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_result_detail" ADD CONSTRAINT "quiz_result_detail_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "quiz_result"("result_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_result_detail" ADD CONSTRAINT "quiz_result_detail_quiz_question_id_fkey" FOREIGN KEY ("quiz_question_id") REFERENCES "quiz_question"("quiz_question_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_result_detail" ADD CONSTRAINT "quiz_result_detail_chosen_option_id_fkey" FOREIGN KEY ("chosen_option_id") REFERENCES "quiz_option"("option_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------- Ràng buộc theo từ điển dữ liệu mục 2.5, 2.6 (không khai báo được trong schema.prisma) ----------

-- US-27: mỗi câu trắc nghiệm có đúng 1 phương án đúng (tối thiểu 2 phương án kiểm tra ở tầng ứng dụng).
ALTER TABLE "question_option" ADD CONSTRAINT "question_option_order_check" CHECK ("order_no" >= 1);
CREATE UNIQUE INDEX "question_option_one_correct" ON "question_option" ("question_id") WHERE "is_correct";

-- US-30, US-31: lịch thi và đề.
ALTER TABLE "exam" ADD CONSTRAINT "exam_question_count_check" CHECK ("question_count" IS NULL OR "question_count" >= 1);
ALTER TABLE "exam" ADD CONSTRAINT "exam_duration_check" CHECK ("duration_minutes" IS NULL OR "duration_minutes" > 0);
ALTER TABLE "exam" ADD CONSTRAINT "exam_window_check" CHECK ("open_at" IS NULL OR "close_at" IS NULL OR "close_at" > "open_at");
ALTER TABLE "exam_question" ADD CONSTRAINT "exam_question_order_check" CHECK ("order_no" >= 1);

-- US-34 → US-36: bài làm, điểm thang 10.
ALTER TABLE "answer" ADD CONSTRAINT "answer_attempt_check" CHECK ("attempt_no" >= 1);
ALTER TABLE "answer" ADD CONSTRAINT "answer_score_check" CHECK ("score" IS NULL OR ("score" >= 0 AND "score" <= 10));
ALTER TABLE "answer_detail" ADD CONSTRAINT "answer_detail_point_check" CHECK ("point_earned" IS NULL OR "point_earned" >= 0);

-- US-41 → US-43: quiz.
ALTER TABLE "quiz" ADD CONSTRAINT "quiz_time_limit_check" CHECK ("time_limit" IS NULL OR "time_limit" > 0);
ALTER TABLE "quiz" ADD CONSTRAINT "quiz_max_attempts_check" CHECK ("max_attempts" >= 1);
ALTER TABLE "quiz_question" ADD CONSTRAINT "quiz_question_order_check" CHECK ("order_no" >= 1);
ALTER TABLE "quiz_question" ADD CONSTRAINT "quiz_question_point_check" CHECK ("point" > 0);
ALTER TABLE "quiz_option" ADD CONSTRAINT "quiz_option_order_check" CHECK ("order_no" >= 1);
CREATE UNIQUE INDEX "quiz_option_one_correct" ON "quiz_option" ("quiz_question_id") WHERE "is_correct";
ALTER TABLE "quiz_result" ADD CONSTRAINT "quiz_result_attempt_check" CHECK ("attempt_no" >= 1);
ALTER TABLE "quiz_result" ADD CONSTRAINT "quiz_result_score_check" CHECK ("score" IS NULL OR "score" >= 0);
ALTER TABLE "quiz_result_detail" ADD CONSTRAINT "quiz_result_detail_point_check" CHECK ("point_earned" IS NULL OR "point_earned" >= 0);
