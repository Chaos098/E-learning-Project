// Lớp nghiệp vụ — nạp Excel khuyến mãi, voucher, tham số lương (US-63, Q-71).
import { formatDate, formatDateTime, formatVnd } from "@/lib/format";
import * as courses from "@/server/courses/repository";
import type { DbContext } from "@/server/data/client";
import { BusinessError, NotFoundError } from "@/server/errors";
import {
  added,
  diffShown,
  optionalCell,
  parseIdList,
  parseLabel,
  type RowHandler,
  type Shown,
  text,
} from "@/server/imports/handlers/common";
import { normalizeDateCell, normalizeDateTimeCell, rowKeySchema } from "@/server/imports/schemas";
import * as promotions from "@/server/promotions/repository";
import { promotionSchema } from "@/server/promotions/schemas";
import { createPromotion, updatePromotion } from "@/server/promotions/service";
import * as salary from "@/server/salary/repository";
import { salaryConfigSchema } from "@/server/salary/schemas";
import { createSalaryConfig } from "@/server/salary/service";
import type { DiscountType, VoucherScope, VoucherStatus } from "@/server/shared/enums";
import * as vouchers from "@/server/vouchers/repository";
import { voucherSchema } from "@/server/vouchers/schemas";
import { cancelVoucher, createVoucher } from "@/server/vouchers/service";

const DISCOUNT_BY_LABEL: Record<string, DiscountType> = {
  "phần trăm": "PERCENT",
  "%": "PERCENT",
  "số tiền": "AMOUNT",
};
const DISCOUNT_LABEL: Record<DiscountType, string> = { PERCENT: "Phần trăm", AMOUNT: "Số tiền" };

function discountText(type: DiscountType, value: number): string {
  return type === "PERCENT" ? `${value}%` : formatVnd(value);
}

const moneyText = (value: number | null) => (value === null ? null : formatVnd(value));
const listText = (ids: number[]) => text([...ids].sort((a, b) => a - b).join(", "));

/** Mã môn trong file phải có thật: báo lỗi rõ thay vì lỗi khoá ngoại của CSDL. */
async function courseIdsOf(cell: string, ctx: DbContext): Promise<number[]> {
  const ids = parseIdList(cell, "Mã các môn");
  for (const id of ids) {
    if (!(await courses.findCourse(id, ctx))) throw new NotFoundError(`Không tìm thấy môn học mã ${id}.`);
  }
  return ids;
}

// ---------- Khuyến mãi ----------

type PromotionView = {
  name: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  startAt: Date;
  endAt: Date;
};

export const importPromotion: RowHandler = async (ctx, actor, cells, now) => {
  const id = rowKeySchema("Mã chương trình").parse(cells["Mã chương trình"] ?? "");
  const before = id === null ? null : await promotions.findPromotion(id, ctx);
  if (id !== null && !before) throw new NotFoundError(`Không tìm thấy chương trình khuyến mãi mã ${id}.`);
  const discountType = parseLabel(cells["Hình thức"] ?? "", DISCOUNT_BY_LABEL, "Hình thức");
  if (!discountType) throw new BusinessError("Thiếu hình thức giảm (Phần trăm hoặc Số tiền).");
  const courseIds = await courseIdsOf(cells["Mã các môn"] ?? "", ctx);
  const input = {
    name: cells["Tên chương trình"] ?? "",
    description: optionalCell(cells, "Mô tả", before?.description),
    discountType,
    discountValue: cells["Mức giảm"] ?? "",
    maxDiscount: optionalCell(cells, "Giảm tối đa", before?.maxDiscount?.toString()),
    startAt: normalizeDateTimeCell(cells["Bắt đầu"] ?? ""),
    endAt: normalizeDateTimeCell(cells["Kết thúc"] ?? ""),
    courseIds,
  };
  const show = (p: PromotionView, ids: number[]): Shown => [
    ["Tên chương trình", p.name],
    ["Mô tả", text(p.description)],
    ["Hình thức", DISCOUNT_LABEL[p.discountType]],
    ["Mức giảm", discountText(p.discountType, p.discountValue)],
    ["Giảm tối đa", moneyText(p.maxDiscount)],
    ["Bắt đầu", formatDateTime(p.startAt)],
    ["Kết thúc", formatDateTime(p.endAt)],
    ["Mã các môn", listText(ids)],
  ];
  if (!before) {
    const created = await createPromotion(actor, input, ctx);
    return {
      action: "ADD",
      key: `Khuyến mãi #${created.id}`,
      fields: added(show(created, courseIds)),
    };
  }
  const parsed = promotionSchema.parse(input);
  const currentIds = before.courses.map((course) => course.id);
  const fields = diffShown(show(before, currentIds), show(parsed, courseIds));
  if (fields.length === 0) return { action: "SAME", key: `Khuyến mãi #${before.id}`, fields };
  await updatePromotion(actor, before.id, input, now, ctx);
  return { action: "UPDATE", key: `Khuyến mãi #${before.id}`, fields };
};

// ---------- Voucher ----------

const SCOPE_BY_LABEL: Record<string, VoucherScope> = {
  "hoá đơn": "ORDER",
  "hóa đơn": "ORDER",
  "môn học": "COURSE",
};
const SCOPE_LABEL: Record<VoucherScope, string> = { ORDER: "Hoá đơn", COURSE: "Môn học" };
const VOUCHER_STATUS_BY_LABEL: Record<string, VoucherStatus> = {
  "hoạt động": "ACTIVE",
  "đã huỷ": "CANCELLED",
  "đã hủy": "CANCELLED",
};

type VoucherView = {
  name: string;
  scope: VoucherScope;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minOrderValue: number | null;
  validFrom: Date;
  validTo: Date;
};

export const importVoucher: RowHandler = async (ctx, actor, cells, now) => {
  const code = (cells["Mã voucher"] ?? "").trim().toUpperCase();
  const voucherId = code ? await vouchers.findVoucherIdByCode(code, ctx) : null;
  const before = voucherId === null ? null : await vouchers.findVoucher(voucherId, ctx);
  const scope = parseLabel(cells["Loại"] ?? "", SCOPE_BY_LABEL, "Loại voucher");
  if (!scope) throw new BusinessError("Thiếu loại voucher (Hoá đơn hoặc Môn học).");
  const discountType = parseLabel(cells["Hình thức"] ?? "", DISCOUNT_BY_LABEL, "Hình thức");
  if (!discountType) throw new BusinessError("Thiếu hình thức giảm (Phần trăm hoặc Số tiền).");
  const status = parseLabel(cells["Trạng thái"] ?? "", VOUCHER_STATUS_BY_LABEL, "Trạng thái");
  const currentIds = before?.courses.map((course) => course.id) ?? [];
  const courseIds = await courseIdsOf(optionalCell(cells, "Mã các môn", currentIds.join(",")), ctx);
  const input = {
    code,
    name: cells["Tên voucher"] ?? "",
    scope,
    discountType,
    discountValue: cells["Mức giảm"] ?? "",
    maxDiscount: optionalCell(cells, "Giảm tối đa", before?.maxDiscount?.toString()),
    minOrderValue: optionalCell(cells, "Đơn tối thiểu", before?.minOrderValue?.toString()),
    validFrom: normalizeDateTimeCell(cells["Dùng từ"] ?? ""),
    validTo: normalizeDateTimeCell(cells["Hạn dùng"] ?? ""),
    courseIds,
  };
  const show = (v: VoucherView, ids: number[]): Shown => [
    ["Tên voucher", v.name],
    ["Loại", SCOPE_LABEL[v.scope]],
    ["Hình thức", DISCOUNT_LABEL[v.discountType]],
    ["Mức giảm", discountText(v.discountType, v.discountValue)],
    ["Giảm tối đa", moneyText(v.maxDiscount)],
    ["Đơn tối thiểu", moneyText(v.minOrderValue)],
    ["Dùng từ", formatDateTime(v.validFrom)],
    ["Hạn dùng", formatDateTime(v.validTo)],
    ["Mã các môn", listText(ids)],
  ];
  if (!before) {
    if (status === "CANCELLED") throw new BusinessError("Voucher mới không thể ở trạng thái Đã huỷ.");
    const created = await createVoucher(actor, input, now, ctx);
    return {
      action: "ADD",
      key: `Voucher ${created.code}`,
      fields: added([["Mã voucher", created.code], ...show(created, courseIds)]),
    };
  }
  const key = `Voucher ${before.code}`;
  // Giao diện không có chức năng sửa voucher (học viên có thể đã giữ voucher), nên file nạp cũng không sửa được.
  if (diffShown(show(before, currentIds), show(voucherSchema.parse(input), courseIds)).length > 0) {
    throw new BusinessError(
      `Voucher ${before.code} đã tạo nên không sửa được nội dung, chỉ huỷ được (Trạng thái: Đã huỷ). Hãy tạo voucher mới.`,
    );
  }
  if (status === null || status === before.status) return { action: "SAME", key, fields: [] };
  if (status === "ACTIVE") throw new BusinessError(`Voucher ${before.code} đã huỷ, không mở lại được.`);
  await cancelVoucher(actor, before.id, ctx);
  return {
    action: "UPDATE",
    key,
    fields: [{ field: "Trạng thái", before: "Hoạt động", after: "Đã huỷ" }],
  };
};

// ---------- Tham số lương ----------

export const importSalaryConfig: RowHandler = async (ctx, actor, cells) => {
  const input = {
    effectiveFrom: normalizeDateCell(cells["Ngày hiệu lực"] ?? ""),
    hourlyRate: cells["Lương theo giờ"] ?? "",
  };
  const data = salaryConfigSchema.parse(input);
  const day = formatDate(data.effectiveFrom);
  const key = `Mức lương từ ${day}`;
  // Mức đã có thì không sửa, để không đổi lương các tháng trước (Q-83): khác số tiền thì service báo lỗi.
  if ((await salary.findConfigRate(data.effectiveFrom, ctx)) === data.hourlyRate) {
    return { action: "SAME", key, fields: [] };
  }
  await createSalaryConfig(actor, input, ctx);
  return {
    action: "ADD",
    key,
    fields: added([
      ["Ngày hiệu lực", day],
      ["Lương theo giờ", formatVnd(data.hourlyRate)],
    ]),
  };
};
