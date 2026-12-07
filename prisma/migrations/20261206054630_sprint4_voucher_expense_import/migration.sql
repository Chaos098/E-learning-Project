-- CreateEnum
CREATE TYPE "voucher_scope" AS ENUM ('COURSE', 'ORDER');

-- CreateEnum
CREATE TYPE "voucher_source" AS ENUM ('MANUAL', 'REFERRAL');

-- CreateEnum
CREATE TYPE "voucher_status" AS ENUM ('ACTIVE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "student_voucher_status" AS ENUM ('AVAILABLE', 'USED');

-- CreateEnum
CREATE TYPE "expense_status" AS ENUM ('ACTIVE', 'VOID');

-- CreateEnum
CREATE TYPE "import_status" AS ENUM ('SUCCEEDED', 'FAILED');

-- CreateTable
CREATE TABLE "voucher" (
    "voucher_id" SERIAL NOT NULL,
    "admin_id" INTEGER,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "scope" "voucher_scope" NOT NULL,
    "discount_type" "discount_type" NOT NULL,
    "discount_value" INTEGER NOT NULL,
    "max_discount" INTEGER,
    "min_order_value" INTEGER,
    "valid_from" TIMESTAMPTZ(6) NOT NULL,
    "valid_to" TIMESTAMPTZ(6) NOT NULL,
    "source" "voucher_source" NOT NULL DEFAULT 'MANUAL',
    "status" "voucher_status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "voucher_pkey" PRIMARY KEY ("voucher_id")
);

-- CreateTable
CREATE TABLE "voucher_course" (
    "voucher_id" INTEGER NOT NULL,
    "course_id" INTEGER NOT NULL,

    CONSTRAINT "voucher_course_pkey" PRIMARY KEY ("voucher_id","course_id")
);

-- CreateTable
CREATE TABLE "student_voucher" (
    "student_voucher_id" SERIAL NOT NULL,
    "voucher_id" INTEGER NOT NULL,
    "student_id" INTEGER NOT NULL,
    "granted_by" INTEGER,
    "granted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "student_voucher_status" NOT NULL DEFAULT 'AVAILABLE',
    "used_enrollment_id" INTEGER,
    "used_at" TIMESTAMPTZ(6),

    CONSTRAINT "student_voucher_pkey" PRIMARY KEY ("student_voucher_id")
);

-- CreateTable
CREATE TABLE "expense" (
    "expense_id" SERIAL NOT NULL,
    "admin_id" INTEGER NOT NULL,
    "expense_date" DATE NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "amount" INTEGER NOT NULL,
    "note" TEXT,
    "status" "expense_status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "expense_pkey" PRIMARY KEY ("expense_id")
);

-- CreateTable
CREATE TABLE "import_log" (
    "import_id" SERIAL NOT NULL,
    "admin_id" INTEGER NOT NULL,
    "data_type" VARCHAR(50) NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "row_count" INTEGER NOT NULL DEFAULT 0,
    "rows_added" INTEGER NOT NULL DEFAULT 0,
    "rows_updated" INTEGER NOT NULL DEFAULT 0,
    "status" "import_status" NOT NULL,
    "errors" JSONB,
    "changes" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_log_pkey" PRIMARY KEY ("import_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "voucher_code_key" ON "voucher"("code");

-- CreateIndex
CREATE INDEX "voucher_admin_id_idx" ON "voucher"("admin_id");

-- CreateIndex
CREATE INDEX "voucher_status_valid_to_idx" ON "voucher"("status", "valid_to");

-- CreateIndex
CREATE INDEX "voucher_course_course_id_idx" ON "voucher_course"("course_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_voucher_used_enrollment_id_key" ON "student_voucher"("used_enrollment_id");

-- CreateIndex
CREATE INDEX "student_voucher_student_id_status_idx" ON "student_voucher"("student_id", "status");

-- CreateIndex
CREATE INDEX "student_voucher_voucher_id_idx" ON "student_voucher"("voucher_id");

-- CreateIndex
CREATE INDEX "expense_expense_date_status_idx" ON "expense"("expense_date", "status");

-- CreateIndex
CREATE INDEX "expense_admin_id_idx" ON "expense"("admin_id");

-- CreateIndex
CREATE INDEX "import_log_data_type_created_at_idx" ON "import_log"("data_type", "created_at");

-- CreateIndex
CREATE INDEX "import_log_admin_id_idx" ON "import_log"("admin_id");

-- AddForeignKey
ALTER TABLE "voucher" ADD CONSTRAINT "voucher_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voucher_course" ADD CONSTRAINT "voucher_course_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "voucher"("voucher_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voucher_course" ADD CONSTRAINT "voucher_course_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_voucher" ADD CONSTRAINT "student_voucher_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "voucher"("voucher_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_voucher" ADD CONSTRAINT "student_voucher_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_voucher" ADD CONSTRAINT "student_voucher_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_voucher" ADD CONSTRAINT "student_voucher_used_enrollment_id_fkey" FOREIGN KEY ("used_enrollment_id") REFERENCES "enrollment"("enrollment_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expense" ADD CONSTRAINT "expense_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_log" ADD CONSTRAINT "import_log_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Ràng buộc theo từ điển dữ liệu mục 2.7, 2.8 (Prisma không sinh CHECK; viết tay)
ALTER TABLE "voucher"
  ADD CONSTRAINT "voucher_discount_value_check" CHECK (
    "discount_value" > 0 AND ("discount_type" <> 'PERCENT' OR "discount_value" <= 100)
  ),
  ADD CONSTRAINT "voucher_max_discount_check" CHECK ("max_discount" IS NULL OR "max_discount" > 0),
  ADD CONSTRAINT "voucher_min_order_value_check" CHECK ("min_order_value" IS NULL OR "min_order_value" >= 0),
  ADD CONSTRAINT "voucher_valid_range_check" CHECK ("valid_to" > "valid_from");

-- Đã dùng khi và chỉ khi có đơn đã dùng
ALTER TABLE "student_voucher"
  ADD CONSTRAINT "student_voucher_used_check" CHECK (
    ("status" = 'USED') = ("used_enrollment_id" IS NOT NULL)
  );

ALTER TABLE "expense"
  ADD CONSTRAINT "expense_amount_check" CHECK ("amount" > 0);

ALTER TABLE "import_log"
  ADD CONSTRAINT "import_log_counts_check" CHECK (
    "row_count" >= 0 AND "rows_added" >= 0 AND "rows_updated" >= 0
  );
