// Kiểu liệt kê của nghiệp vụ (requirement.md mục 10.2). Lớp trình bày và lớp nghiệp vụ dùng các kiểu này,
// không import Prisma. `src/server/data/enum-check.ts` kiểm tra lúc biên dịch rằng chúng khớp với enum trong CSDL.

export const USER_ROLES = ["ADMIN", "TEACHER", "STUDENT"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["ACTIVE", "LOCKED"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const COURSE_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];

export const CLASS_STATUSES = ["UPCOMING", "ONGOING", "FINISHED", "CANCELLED"] as const;
export type ClassStatus = (typeof CLASS_STATUSES)[number];

export const EXAM_STATUSES = ["DISABLED", "SCHEDULED", "OPEN", "CLOSED"] as const;
export type ExamStatus = (typeof EXAM_STATUSES)[number];

export const ENROLLMENT_STATUSES = ["PENDING_PAYMENT", "DEPOSITED", "PAID", "CANCELLED"] as const;
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number];

export const COURSE_DETAIL_STATUSES = ["PENDING", "STUDYING", "COMPLETED", "CANCELLED"] as const;
export type CourseDetailStatus = (typeof COURSE_DETAIL_STATUSES)[number];

export const PAYMENT_TYPES = ["DEPOSIT", "REMAINDER", "FULL", "REFUND"] as const;
export type PaymentType = (typeof PAYMENT_TYPES)[number];

export const PAYMENT_METHODS = ["STRIPE", "SIMULATED"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ["PENDING", "SUCCEEDED", "FAILED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Cách trả chọn khi tạo đơn (v1.2): chỉ `FULL` được khuyến mãi (BR-27). */
export const PAYMENT_PLANS = ["FULL", "DEPOSIT"] as const;
export type PaymentPlan = (typeof PAYMENT_PLANS)[number];

export const DISCOUNT_SOURCES = ["NONE", "PROMOTION", "VOUCHER"] as const;
export type DiscountSource = (typeof DISCOUNT_SOURCES)[number];

export const DISCOUNT_TYPES = ["PERCENT", "AMOUNT"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const PROMOTION_STATUSES = ["DRAFT", "PUBLISHED", "CANCELLED"] as const;
export type PromotionStatus = (typeof PROMOTION_STATUSES)[number];

export const VOUCHER_SCOPES = ["COURSE", "ORDER"] as const;
export type VoucherScope = (typeof VOUCHER_SCOPES)[number];

export const VOUCHER_SOURCES = ["MANUAL", "REFERRAL"] as const;
export type VoucherSource = (typeof VOUCHER_SOURCES)[number];

export const VOUCHER_STATUSES = ["ACTIVE", "CANCELLED"] as const;
export type VoucherStatus = (typeof VOUCHER_STATUSES)[number];

export const STUDENT_VOUCHER_STATUSES = ["AVAILABLE", "USED"] as const;
export type StudentVoucherStatus = (typeof STUDENT_VOUCHER_STATUSES)[number];

export const EXPENSE_STATUSES = ["ACTIVE", "VOID"] as const;
export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number];

export const IMPORT_STATUSES = ["SUCCEEDED", "FAILED"] as const;
export type ImportStatus = (typeof IMPORT_STATUSES)[number];

// ---------- Sprint 5: câu hỏi, thi cuối kỳ, quiz ----------

export const QUESTION_TYPES = ["SINGLE", "ESSAY"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_STATUSES = ["ACTIVE", "HIDDEN"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

export const ATTEMPT_STATUSES = ["IN_PROGRESS", "SUBMITTED", "GRADED"] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];

export const QUIZ_TYPES = ["MCQ", "FILE"] as const;
export type QuizType = (typeof QUIZ_TYPES)[number];

export const QUIZ_STATUSES = ["DRAFT", "PUBLISHED", "CLOSED"] as const;
export type QuizStatus = (typeof QUIZ_STATUSES)[number];

// ---------- US-45: buổi học, bảng lương (ERD v1.3) ----------

export const SESSION_STATUSES = ["SCHEDULED", "CANCELLED"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const SALARY_STATUSES = ["DRAFT", "APPROVED", "PAID"] as const;
export type SalaryStatus = (typeof SALARY_STATUSES)[number];

// ---------- Sprint 6: đề xuất không dạy lớp, báo sai sót quiz ----------

export const REQUEST_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const FEEDBACK_STATUSES = ["PENDING", "RESOLVED", "REJECTED"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];
