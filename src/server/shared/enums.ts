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
