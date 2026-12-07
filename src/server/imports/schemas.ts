// Các loại dữ liệu nạp được bằng Excel (US-63, Q-71) và cột của file mẫu. Phạm vi Sprint 4: khoản chi, lớp, tài khoản
// giảng viên / học viên, danh sách tặng voucher (câu hỏi, lương, môn + chương + bài để Sprint 5, TD-17).
import { z } from "zod";

import { parseDateInput } from "@/lib/format";
import type { ImportKind } from "@/server/imports/dto";

export type ImportColumn = {
  header: string;
  required: "always" | "new" | "never";
  hint: string;
};

export type ImportKindInfo = {
  kind: ImportKind;
  label: string;
  /** Cột mã: trống là dòng mới, có mã là sửa dòng đã có. */
  keyHeader: string | null;
  description: string;
  columns: ImportColumn[];
  /** Dòng ví dụ trong file mẫu. */
  examples: Record<string, string>[];
};

export const IMPORT_KINDS: ImportKindInfo[] = [
  {
    kind: "expenses",
    label: "Khoản chi",
    keyHeader: "Mã khoản chi",
    description: "Thêm khoản chi mới hoặc sửa khoản chi còn hiệu lực (US-59).",
    columns: [
      {
        header: "Mã khoản chi",
        required: "never",
        hint: "Để trống khi thêm mới; ghi mã để sửa khoản đã có.",
      },
      { header: "Ngày chi", required: "always", hint: "dd/mm/yyyy hoặc yyyy-mm-dd." },
      { header: "Loại chi", required: "always", hint: "Ví dụ: Mặt bằng, Điện nước, Quảng cáo." },
      { header: "Số tiền", required: "always", hint: "Số nguyên đồng, ví dụ 2000000." },
      { header: "Ghi chú", required: "never", hint: "Tối đa 1000 ký tự." },
    ],
    examples: [
      {
        "Mã khoản chi": "",
        "Ngày chi": "01/12/2026",
        "Loại chi": "Mặt bằng",
        "Số tiền": "15000000",
        "Ghi chú": "Tiền thuê tháng 12",
      },
    ],
  },
  {
    kind: "classes",
    label: "Lớp học",
    keyHeader: "Mã lớp",
    description:
      "Mở lớp mới hoặc sửa lớp đang nhận đăng ký (US-12). Ngày khai giảng cách hôm nay ít nhất 7 ngày (BR-35); môn đã ngừng không mở lớp mới (BR-34).",
    columns: [
      { header: "Mã lớp", required: "never", hint: "Để trống khi mở lớp mới; ghi mã để sửa lớp đã có." },
      { header: "Mã môn", required: "new", hint: "Bắt buộc khi mở lớp mới; lớp đã có không đổi môn được." },
      { header: "Email giảng viên", required: "always", hint: "Giảng viên đang hoạt động." },
      { header: "Tên lớp", required: "always", hint: "2 – 100 ký tự." },
      { header: "Học phí", required: "always", hint: "Số nguyên đồng." },
      { header: "Tiền cọc", required: "always", hint: "Không lớn hơn học phí." },
      { header: "Sĩ số tối thiểu", required: "always", hint: "1 – 1000." },
      {
        header: "Sĩ số tối đa",
        required: "always",
        hint: "Không nhỏ hơn sĩ số tối thiểu và số học viên đã có.",
      },
      { header: "Ngày khai giảng", required: "always", hint: "dd/mm/yyyy." },
      { header: "Ngày kết thúc", required: "always", hint: "Sau ngày khai giảng." },
    ],
    examples: [
      {
        "Mã lớp": "",
        "Mã môn": "1",
        "Email giảng viên": "gv.lec@elearning.local",
        "Tên lớp": "PY-05",
        "Học phí": "2000000",
        "Tiền cọc": "500000",
        "Sĩ số tối thiểu": "5",
        "Sĩ số tối đa": "30",
        "Ngày khai giảng": "05/01/2027",
        "Ngày kết thúc": "05/03/2027",
      },
    ],
  },
  {
    kind: "accounts",
    label: "Tài khoản giảng viên / học viên",
    keyHeader: "Mã tài khoản",
    description:
      "Tạo tài khoản giảng viên, học viên hoặc sửa họ tên, hệ số lương, trạng thái (US-05). Không đổi email, vai trò; không nạp tài khoản Admin.",
    columns: [
      {
        header: "Mã tài khoản",
        required: "never",
        hint: "Để trống khi tạo mới; ghi mã để sửa tài khoản đã có.",
      },
      { header: "Vai trò", required: "new", hint: "Giảng viên hoặc Học viên." },
      { header: "Họ tên", required: "always", hint: "2 – 100 ký tự." },
      {
        header: "Email",
        required: "always",
        hint: "Không trùng tài khoản khác; tài khoản đã có không đổi email.",
      },
      { header: "Hệ số lương", required: "never", hint: "Chỉ giảng viên, ví dụ 1,5 (mặc định 1)." },
      { header: "Trạng thái", required: "never", hint: "Hoạt động hoặc Đã khoá (mặc định Hoạt động)." },
      { header: "Mật khẩu ban đầu", required: "new", hint: "8 – 72 ký tự; chỉ dùng khi tạo mới." },
    ],
    examples: [
      {
        "Mã tài khoản": "",
        "Vai trò": "Học viên",
        "Họ tên": "Nguyễn Văn An",
        Email: "an.nguyen@example.com",
        "Hệ số lương": "",
        "Trạng thái": "Hoạt động",
        "Mật khẩu ban đầu": "MatKhau@123",
      },
    ],
  },
  {
    kind: "voucher-grants",
    label: "Danh sách tặng voucher",
    keyHeader: null,
    description:
      "Tặng voucher cho học viên (US-54): mỗi dòng một mã voucher và một email học viên. Học viên đã có voucher thì bỏ qua.",
    columns: [
      { header: "Mã voucher", required: "always", hint: "Voucher đang hiệu lực, chưa hết hạn." },
      { header: "Email học viên", required: "always", hint: "Học viên đang hoạt động." },
    ],
    examples: [{ "Mã voucher": "TRIAN-300K", "Email học viên": "hv01@elearning.local" }],
  },
];

export const IMPORT_KIND_VALUES = IMPORT_KINDS.map((info) => info.kind) as [ImportKind, ...ImportKind[]];

export const importKindSchema = z.enum(IMPORT_KIND_VALUES, { error: "Loại dữ liệu không hợp lệ." });

export function importKindInfo(kind: ImportKind): ImportKindInfo {
  return IMPORT_KINDS.find((info) => info.kind === kind)!;
}

export const importLogIdSchema = z.coerce.number({ error: "Mã lần nạp không hợp lệ." }).int().positive();

/** Ô mã dòng: trống → dòng mới; có → số nguyên dương. */
export const rowKeySchema = (header: string) =>
  z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (value === "") return null;
      if (!/^\d+$/.test(value) || Number(value) <= 0) {
        ctx.addIssue({
          code: "custom",
          message: `${header} "${value}" không hợp lệ (phải là số nguyên dương).`,
        });
        return z.NEVER;
      }
      return Number(value);
    });

/** Ô ngày trong file: "dd/mm/yyyy", "d/m/yyyy" hoặc "yyyy-mm-dd" → "yyyy-mm-dd" cho bộ kiểm tra ngày của form. */
export function normalizeDateCell(value: string): string {
  const text = value.trim();
  const vn = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (vn) return `${vn[3]}-${vn[2]!.padStart(2, "0")}-${vn[1]!.padStart(2, "0")}`;
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2]!.padStart(2, "0")}-${iso[3]!.padStart(2, "0")}`;
  return text;
}

/** Lọc lịch sử nạp: loại dữ liệu và khoảng ngày (theo giờ Việt Nam). */
export const importLogFilterSchema = z.object({
  dataType: z
    .string()
    .optional()
    .transform((value) =>
      (IMPORT_KIND_VALUES as string[]).includes(value ?? "") ? (value as ImportKind) : null,
    ),
  from: z
    .string()
    .optional()
    .transform((value) => (value ? parseDateInput(value) : null)),
  to: z
    .string()
    .optional()
    .transform((value) => (value ? parseDateInput(value) : null)),
});

export type ImportLogFilterInput = z.input<typeof importLogFilterSchema>;
