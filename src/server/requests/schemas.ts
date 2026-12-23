import { z } from "zod";

const id = (message: string) => z.coerce.number({ error: message }).int().positive({ error: message });

export const classIdSchema = id("Mã lớp không hợp lệ.");
export const requestIdSchema = id("Mã đề xuất không hợp lệ.");

/** US-14: lý do bắt buộc. */
export const declineSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, { error: "Hãy ghi lý do (tối thiểu 10 ký tự)." })
    .max(2000, { error: "Lý do tối đa 2000 ký tự." }),
});

/** US-15: duyệt thì phải chọn giảng viên khác cho lớp; từ chối thì giảng viên tiếp tục dạy. */
export const reviewSchema = z
  .object({
    decision: z.enum(["APPROVED", "REJECTED"], { error: "Hãy chọn duyệt hoặc từ chối." }),
    newTeacherId: z
      .string()
      .optional()
      .transform((value) => (value ? Number(value) : null)),
  })
  .superRefine((data, ctx) => {
    if (data.decision === "APPROVED" && !data.newTeacherId) {
      ctx.addIssue({
        code: "custom",
        path: ["newTeacherId"],
        message: "Duyệt đề xuất thì phải chọn giảng viên khác cho lớp.",
      });
    }
  });

export type ReviewInput = z.input<typeof reviewSchema>;
