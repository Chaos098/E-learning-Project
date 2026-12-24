// Lớp nghiệp vụ — phần dùng chung của các bộ xử lý dòng khi nạp Excel (US-63).
import type { Actor } from "@/server/auth/roles";
import type { DbContext } from "@/server/data/client";
import { BusinessError } from "@/server/errors";
import type { FieldChange } from "@/server/imports/dto";

export type RowOutcome = { action: "ADD" | "UPDATE" | "SAME"; key: string; fields: FieldChange[] };

/** Xử lý một dòng: gọi đúng hàm nghiệp vụ của giao diện, trả về các ô đã đổi. */
export type RowHandler = (
  ctx: DbContext,
  actor: Actor,
  cells: Record<string, string>,
  now: Date,
) => Promise<RowOutcome>;

export type Shown = [field: string, value: string | null][];

/** Các cặp (tên ô, trước, sau) → chỉ giữ ô có giá trị khác nhau. */
export function diff(pairs: [string, string | null, string | null][]): FieldChange[] {
  return pairs
    .filter(([, before, after]) => before !== after)
    .map(([field, before, after]) => ({ field, before, after }));
}

/** So hai bản hiển thị có cùng danh sách ô. */
export function diffShown(before: Shown, after: Shown): FieldChange[] {
  return diff(before.map(([field, value], index) => [field, value, after[index]![1]]));
}

export function added(pairs: Shown): FieldChange[] {
  return diff(pairs.map(([field, after]) => [field, null, after]));
}

export const text = (value: string | null | undefined) =>
  value === undefined || value === null || value === "" ? null : value;

/** Ô của cột không bắt buộc: file không có cột đó thì giữ giá trị hiện có, có cột mà để trống thì là trống. */
export function optionalCell(
  cells: Record<string, string>,
  header: string,
  current: string | null | undefined,
): string {
  return cells[header] ?? current ?? "";
}

/** Nhãn tiếng Việt trong ô → giá trị nghiệp vụ; ô trống → `null`; nhãn lạ → báo lỗi. */
export function parseLabel<T extends string>(value: string, map: Record<string, T>, label: string): T | null {
  const key = value.trim().toLowerCase();
  if (!key) return null;
  const result = map[key.normalize("NFC")];
  if (!result) throw new BusinessError(`${label} "${value.trim()}" không hợp lệ.`);
  return result;
}

/** Danh sách mã cách nhau bằng dấu phẩy, chấm phẩy hoặc khoảng trắng: "1, 2; 5". */
export function parseIdList(value: string, label: string): number[] {
  const parts = value.split(/[\s,;]+/).filter(Boolean);
  const bad = parts.find((part) => !/^\d+$/.test(part) || Number(part) <= 0);
  if (bad) throw new BusinessError(`${label}: "${bad}" không phải là mã hợp lệ.`);
  return [...new Set(parts.map(Number))].sort((a, b) => a - b);
}
