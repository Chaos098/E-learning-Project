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
  Same<Db.EnrollmentStatus, Domain.EnrollmentStatus>,
  Same<Db.CourseDetailStatus, Domain.CourseDetailStatus>,
  Same<Db.PaymentType, Domain.PaymentType>,
  Same<Db.PaymentMethod, Domain.PaymentMethod>,
  Same<Db.PaymentStatus, Domain.PaymentStatus>,
  Same<Db.PaymentPlan, Domain.PaymentPlan>,
  Same<Db.DiscountSource, Domain.DiscountSource>,
  Same<Db.DiscountType, Domain.DiscountType>,
  Same<Db.PromotionStatus, Domain.PromotionStatus>,
  Same<Db.VoucherScope, Domain.VoucherScope>,
  Same<Db.VoucherSource, Domain.VoucherSource>,
  Same<Db.VoucherStatus, Domain.VoucherStatus>,
  Same<Db.StudentVoucherStatus, Domain.StudentVoucherStatus>,
  Same<Db.ExpenseStatus, Domain.ExpenseStatus>,
  Same<Db.ImportStatus, Domain.ImportStatus>,
] = [
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
  true,
];
