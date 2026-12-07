import { z } from "zod";

import { idList } from "@/lib/validation";

/** US-17: tạo đơn từ giỏ đăng ký. */
export const createEnrollmentSchema = z.object({
  classIds: idList("Giỏ đăng ký đang trống."),
  paymentPlan: z.enum(["FULL", "DEPOSIT"], { error: "Hãy chọn trả đủ hoặc đặt cọc." }),
  /** Voucher trong ví muốn dùng cho đơn (US-56); bỏ trống nếu không dùng. */
  studentVoucherId: z
    .union([z.literal(""), z.coerce.number({ error: "Voucher không hợp lệ." }).int().positive()])
    .optional()
    .transform((value) => (value === "" || value === undefined ? null : value)),
});

export type CreateEnrollmentInput = z.input<typeof createEnrollmentSchema>;

/** US-18: thanh toán giả lập. `expectedAmount` là số tiền học viên đã thấy trên màn hình (BR-29). */
export const payEnrollmentSchema = z.object({
  enrollmentId: z.coerce.number({ error: "Mã đơn không hợp lệ." }).int().positive(),
  expectedAmount: z.coerce.number({ error: "Số tiền không hợp lệ." }).int().min(0),
});

export type PayEnrollmentInput = z.input<typeof payEnrollmentSchema>;

/** US-20: huỷ đơn chưa thanh toán. */
export const enrollmentIdSchema = z.coerce.number({ error: "Mã đơn không hợp lệ." }).int().positive();
