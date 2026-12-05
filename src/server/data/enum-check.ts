// Kiểm tra lúc biên dịch (`npm run typecheck`): kiểu liệt kê của nghiệp vụ phải trùng với enum trong CSDL.
// Đổi enum ở `schema.prisma` mà quên sửa `src/server/shared/enums.ts` thì typecheck báo lỗi ở đây.
import type * as Db from "@/generated/prisma/client";
import type * as Domain from "@/server/shared/enums";

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

export const enumsMatch: [
  Same<Db.UserRole, Domain.UserRole>,
  Same<Db.UserStatus, Domain.UserStatus>,
  Same<Db.CourseStatus, Domain.CourseStatus>,
  Same<Db.ClassStatus, Domain.ClassStatus>,
  Same<Db.ExamStatus, Domain.ExamStatus>,
] = [true, true, true, true, true];
