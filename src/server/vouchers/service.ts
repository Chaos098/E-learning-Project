// Lớp nghiệp vụ — quản lý voucher: tạo, huỷ mẫu, tặng cho học viên (US-54).
// Dùng voucher khi đăng ký và trả voucher khi huỷ nằm ở phân hệ đăng ký (US-56, US-58).
import { randomBytes } from "node:crypto";

import { type Actor, assertRole } from "@/server/auth/roles";
import { DuplicateKeyError } from "@/server/data/errors";
import { type DbContext, withTransaction } from "@/server/data/client";
import { BusinessError, NotFoundError } from "@/server/errors";
import * as promotions from "@/server/promotions/repository";
import type { GrantResult, VoucherRecord } from "@/server/vouchers/dto";
import * as vouchers from "@/server/vouchers/repository";
import {
  grantVoucherSchema,
  type GrantVoucherInput,
  voucherIdSchema,
  voucherSchema,
  type VoucherInput,
} from "@/server/vouchers/schemas";

function randomCode(): string {
  return `VC-${randomBytes(4).toString("hex").toUpperCase()}`;
}

/** US-54: Admin tạo mẫu voucher môn hoặc voucher hoá đơn. Mã bỏ trống thì hệ thống sinh mã. */
export async function createVoucher(
  actor: Actor | null,
  input: VoucherInput,
  now: Date = new Date(),
  tx?: DbContext,
): Promise<VoucherRecord> {
  assertRole(actor, "ADMIN");
  const data = voucherSchema.parse(input);
  if (data.validTo.getTime() <= now.getTime()) {
    throw new BusinessError("Hạn dùng phải sau thời điểm hiện tại.");
  }
  const courseIds = data.scope === "COURSE" ? data.courseIds : [];
  if (courseIds.length > 0) {
    const known = new Set((await promotions.listCourseOptions(tx)).map((course) => course.id));
    if (courseIds.some((id) => !known.has(id))) {
      throw new BusinessError("Có môn học không tồn tại hoặc đã ngừng.");
    }
  }
  const fields = {
    code: data.code || randomCode(),
    name: data.name,
    scope: data.scope,
    discountType: data.discountType,
    discountValue: data.discountValue,
    maxDiscount: data.maxDiscount,
    minOrderValue: data.scope === "ORDER" ? data.minOrderValue : null,
    validFrom: data.validFrom,
    validTo: data.validTo,
  };
  try {
    return await withTransaction(tx, (ctx) => vouchers.createVoucher(ctx, actor.id, fields, courseIds));
  } catch (error) {
    if (error instanceof DuplicateKeyError) {
      throw new BusinessError(`Mã voucher "${fields.code}" đã tồn tại. Hãy đặt mã khác.`);
    }
    throw error;
  }
}

/** US-54: huỷ mẫu voucher chưa ai dùng. Voucher đã tặng mà chưa dùng thì không dùng được nữa (vẫn hiện trong ví). */
export async function cancelVoucher(
  actor: Actor | null,
  voucherId: number | string,
  tx?: DbContext,
): Promise<void> {
  assertRole(actor, "ADMIN");
  const id = voucherIdSchema.parse(voucherId);
  await withTransaction(tx, async (ctx) => {
    await vouchers.lockVoucher(ctx, id);
    const voucher = await vouchers.findVoucher(id, ctx);
    if (!voucher) throw new NotFoundError("Không tìm thấy voucher.");
    if (voucher.status === "CANCELLED") throw new BusinessError("Voucher đã huỷ trước đó.");
    if (voucher.usedCount > 0) {
      throw new BusinessError(
        `Voucher đã được dùng ${voucher.usedCount} lần, không huỷ được. Voucher sẽ tự hết hiệu lực khi tới hạn.`,
      );
    }
    await vouchers.setVoucherStatus(ctx, id, "CANCELLED");
  });
}

/**
 * US-54: tặng voucher cho một hoặc nhiều học viên (chọn trong danh sách hoặc dán email).
 * Học viên đã có voucher này thì bỏ qua; email không phải học viên đang hoạt động thì báo lại.
 */
export async function grantVoucher(
  actor: Actor | null,
  voucherId: number | string,
  input: GrantVoucherInput,
  now: Date = new Date(),
  tx?: DbContext,
): Promise<GrantResult> {
  assertRole(actor, "ADMIN");
  const id = voucherIdSchema.parse(voucherId);
  const data = grantVoucherSchema.parse(input);
  return withTransaction(tx, async (ctx) => {
    await vouchers.lockVoucher(ctx, id);
    const voucher = await vouchers.findVoucher(id, ctx);
    if (!voucher) throw new NotFoundError("Không tìm thấy voucher.");
    if (voucher.status === "CANCELLED") throw new BusinessError("Voucher đã huỷ, không tặng được.");
    if (voucher.validTo.getTime() <= now.getTime()) {
      throw new BusinessError("Voucher đã hết hạn, không tặng được.");
    }
    const students = await vouchers.findActiveStudents(data.studentIds, data.emails, ctx);
    const skipped: string[] = [];
    const foundEmails = new Set(students.map((student) => student.email.toLowerCase()));
    for (const email of data.emails) {
      if (!foundEmails.has(email)) skipped.push(`${email} (không phải học viên đang hoạt động)`);
    }
    const foundIds = new Set(students.map((student) => student.id));
    const missingIds = data.studentIds.filter((studentId) => !foundIds.has(studentId));
    if (missingIds.length > 0) skipped.push(`${missingIds.length} học viên không còn hoạt động`);

    const holders = await vouchers.findHolderIds(
      ctx,
      id,
      students.map((student) => student.id),
    );
    const receivers = students.filter((student) => !holders.has(student.id));
    for (const student of students) {
      if (holders.has(student.id)) skipped.push(`${student.name} (đã có voucher này)`);
    }
    const granted = await vouchers.grantVoucher(
      ctx,
      id,
      receivers.map((student) => student.id),
      actor.id,
      now,
    );
    return { granted, skipped };
  });
}
