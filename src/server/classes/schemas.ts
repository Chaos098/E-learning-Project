import { z } from "zod";

import { dateInput, money } from "@/lib/validation";

const count = (label: string) =>
  z.coerce
    .number({ error: `${label} phải là số.` })
    .int({ error: `${label} phải là số nguyên.` })
    .min(1, { error: `${label} tối thiểu là 1.` })
    .max(1000, { error: `${label} tối đa là 1000.` });

const date = dateInput;

const classFields = z.object({
  teacherId: z.coerce
    .number({ error: "Hãy chọn giảng viên." })
    .int()
    .positive({ error: "Hãy chọn giảng viên." }),
  name: z
    .string()
    .trim()
    .min(2, { error: "Tên lớp tối thiểu 2 ký tự." })
    .max(100, { error: "Tên lớp tối đa 100 ký tự." }),
  tuitionFee: money("Học phí"),
  depositAmount: money("Tiền cọc"),
  minStudents: count("Sĩ số tối thiểu"),
  maxStudents: count("Sĩ số tối đa"),
  startDate: date("Ngày khai giảng"),
  endDate: date("Ngày kết thúc"),
});

function refineClass<T extends z.infer<typeof classFields>>(data: T, ctx: z.RefinementCtx) {
  if (data.depositAmount > data.tuitionFee) {
    ctx.addIssue({
      code: "custom",
      path: ["depositAmount"],
      message: "Tiền cọc không được lớn hơn học phí.",
    });
  }
  if (data.maxStudents < data.minStudents) {
    ctx.addIssue({
      code: "custom",
      path: ["maxStudents"],
      message: "Sĩ số tối đa phải lớn hơn hoặc bằng sĩ số tối thiểu.",
    });
  }
  if (data.endDate.getTime() <= data.startDate.getTime()) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "Ngày kết thúc phải sau ngày khai giảng." });
  }
}

/** US-12: mở lớp. */
export const openClassSchema = classFields
  .extend({
    courseId: z.coerce.number({ error: "Hãy chọn môn học." }).int().positive({ error: "Hãy chọn môn học." }),
  })
  .superRefine(refineClass);

/** Sửa thông tin lớp khi lớp còn `UPCOMING` (không đổi môn học). */
export const updateClassSchema = classFields.superRefine(refineClass);

/** Mã lớp nhận từ form hoặc đường dẫn; không hợp lệ thì báo lỗi dữ liệu, không để lọt lỗi CSDL. */
export const classIdSchema = z.coerce.number({ error: "Mã lớp không hợp lệ." }).int().positive();

export const changeTeacherSchema = z.object({
  classId: classIdSchema,
  teacherId: z.coerce
    .number({ error: "Hãy chọn giảng viên." })
    .int()
    .positive({ error: "Hãy chọn giảng viên." }),
});

export type OpenClassInput = z.input<typeof openClassSchema>;
export type UpdateClassInput = z.input<typeof updateClassSchema>;
