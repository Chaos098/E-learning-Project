// Lớp nghiệp vụ — các thao tác đọc của phân hệ voucher (US-54, US-55).
import { type Actor, assertRole } from "@/server/auth/roles";
import { NotFoundError } from "@/server/errors";
import { voucherUnusableReason } from "@/server/shared/pricing";
import type { StudentOption, VoucherDetail, VoucherListItem, WalletGroups } from "@/server/vouchers/dto";
import * as vouchers from "@/server/vouchers/repository";
import { voucherIdSchema } from "@/server/vouchers/schemas";

export async function adminListVouchers(actor: Actor | null): Promise<VoucherListItem[]> {
  assertRole(actor, "ADMIN");
  return vouchers.listVouchers();
}

export async function adminGetVoucher(
  actor: Actor | null,
  voucherId: number | string,
): Promise<VoucherDetail> {
  assertRole(actor, "ADMIN");
  const detail = await vouchers.findVoucherDetail(voucherIdSchema.parse(voucherId));
  if (!detail) throw new NotFoundError("Không tìm thấy voucher.");
  return detail;
}

/** Học viên đang hoạt động, để chọn người nhận voucher. */
export async function listGrantableStudents(actor: Actor | null): Promise<StudentOption[]> {
  assertRole(actor, "ADMIN");
  return vouchers.listStudentOptions();
}

/** US-55: ví voucher chia ba nhóm — còn dùng được, đã dùng, hết hạn (hoặc bị huỷ). */
export async function studentWallet(actor: Actor | null, now: Date = new Date()): Promise<WalletGroups> {
  assertRole(actor, "STUDENT");
  const groups: WalletGroups = { usable: [], used: [], expired: [] };
  for (const item of await vouchers.listWallet(actor.id)) {
    if (item.status === "USED") groups.used.push(item);
    else if (item.voucher.status === "CANCELLED" || now.getTime() >= item.voucher.validTo.getTime())
      groups.expired.push(item);
    else groups.usable.push(item);
  }
  return groups;
}

/** Voucher dùng được ngay lúc này của học viên (giỏ đăng ký). */
export async function studentUsableVouchers(actor: Actor | null, now: Date = new Date()) {
  assertRole(actor, "STUDENT");
  return (await vouchers.listWallet(actor.id)).filter(
    (item) => voucherUnusableReason(item.voucher, item, now) === null,
  );
}
