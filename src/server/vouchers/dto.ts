// Đối tượng dữ liệu (DTO) của phân hệ voucher (E11, US-54 → US-56, US-58).
import type {
  DiscountType,
  StudentVoucherStatus,
  VoucherScope,
  VoucherSource,
  VoucherStatus,
} from "@/server/shared/enums";
import type { VoucherRule } from "@/server/shared/pricing";

export type VoucherRecord = {
  id: number;
  code: string;
  name: string;
  scope: VoucherScope;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minOrderValue: number | null;
  validFrom: Date;
  validTo: Date;
  source: VoucherSource;
  status: VoucherStatus;
  createdAt: Date;
  courses: { id: number; name: string }[];
};

export type VoucherListItem = VoucherRecord & { grantedCount: number; usedCount: number };

export type VoucherHolder = {
  studentVoucherId: number;
  studentId: number;
  name: string;
  email: string;
  status: StudentVoucherStatus;
  grantedAt: Date;
  usedEnrollmentId: number | null;
  usedAt: Date | null;
};

/** Một lượt tặng voucher trong file xuất (US-62). */
export type VoucherGrantRow = {
  code: string;
  studentName: string;
  studentEmail: string;
  status: StudentVoucherStatus;
  grantedAt: Date;
};

export type VoucherDetail = VoucherListItem & { holders: VoucherHolder[] };

/** Một voucher trong ví học viên (US-55). */
export type WalletVoucher = {
  studentVoucherId: number;
  status: StudentVoucherStatus;
  grantedAt: Date;
  usedEnrollmentId: number | null;
  usedAt: Date | null;
  voucher: VoucherRecord;
};

export type WalletGroups = {
  /** Còn dùng được (kể cả chưa tới ngày bắt đầu). */
  usable: WalletVoucher[];
  used: WalletVoucher[];
  /** Hết hạn hoặc mẫu voucher đã bị huỷ. */
  expired: WalletVoucher[];
};

/** Voucher trong ví kèm luật giảm, dùng khi tính giá đơn. */
export type OwnedVoucher = {
  studentVoucherId: number;
  studentId: number;
  status: StudentVoucherStatus;
  voucher: VoucherRecord;
  rule: VoucherRule;
};

export type VoucherFields = {
  code: string;
  name: string;
  scope: VoucherScope;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minOrderValue: number | null;
  validFrom: Date;
  validTo: Date;
};

export type GrantResult = { granted: number; skipped: string[] };

export type StudentOption = { id: number; name: string; email: string };
