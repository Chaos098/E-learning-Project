// Các loại dữ liệu nạp được bằng Excel (US-63, Q-71) và cột của file mẫu. Tên cột trùng với file xuất (US-62) để tải về,
// sửa rồi nạp lại được (Q-70).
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
  /** Tên sheet chứa loại dữ liệu này trong file xuất nhiều sheet; không có thì đọc sheet đầu tiên. */
  sheetName: string;
  /** Cột mã: trống là dòng mới, có mã là sửa dòng đã có. */
  keyHeader: string | null;
  description: string;
  columns: ImportColumn[];
  /** Dòng ví dụ trong file mẫu. */
  examples: Record<string, string>[];
};

/** Số cột phương án của câu trắc nghiệm, bằng số ô trên form soạn câu hỏi. */
const QUESTION_OPTION_COLUMNS = 6;

export const QUESTION_OPTION_HEADERS = Array.from(
  { length: QUESTION_OPTION_COLUMNS },
  (_, index) => `Phương án ${index + 1}`,
);

export const IMPORT_KINDS: ImportKindInfo[] = [
  {
    kind: "accounts",
    label: "Tài khoản giảng viên / học viên",
    sheetName: "Tài khoản",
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
    kind: "courses",
    label: "Môn học",
    sheetName: "Môn học",
    keyHeader: "Mã môn",
    description:
      "Thêm môn học mới hoặc sửa thông tin môn đã có (US-07). Muốn ngừng môn thì đổi trạng thái, không xoá.",
    columns: [
      { header: "Mã môn", required: "never", hint: "Để trống khi thêm mới; ghi mã để sửa môn đã có." },
      { header: "Tên môn", required: "always", hint: "3 – 200 ký tự." },
      { header: "Mô tả", required: "never", hint: "Giới thiệu môn học." },
      { header: "Trạng thái", required: "never", hint: "Nháp, Đang mở hoặc Ngừng (mặc định Nháp)." },
      { header: "Ngày ngừng", required: "never", hint: "dd/mm/yyyy, ngày ngừng mở lớp mới." },
    ],
    examples: [
      {
        "Mã môn": "",
        "Tên môn": "Lập trình Java cơ bản",
        "Mô tả": "Dành cho người mới bắt đầu",
        "Trạng thái": "Nháp",
        "Ngày ngừng": "",
      },
    ],
  },
  {
    kind: "lessons",
    label: "Chương và bài học",
    sheetName: "Chương - bài học",
    keyHeader: "Mã bài",
    description:
      "Thêm hoặc sửa bài học, thêm chương (US-08, US-09). Mỗi dòng một bài học; chương chưa có trong môn thì được thêm. Dòng để trống Mã bài và Tên bài học dùng để thêm hoặc đổi tên chương. File đính kèm thì tải lên ở trang bài học.",
    columns: [
      { header: "Mã bài", required: "never", hint: "Để trống khi thêm mới; ghi mã để sửa bài đã có." },
      { header: "Mã môn", required: "new", hint: "Bắt buộc khi thêm mới mà không ghi mã chương." },
      {
        header: "Mã chương",
        required: "never",
        hint: "Ghi mã để thêm bài vào chương đã có hoặc đổi tên chương.",
      },
      { header: "Tên chương", required: "new", hint: "Chương chưa có trong môn thì được thêm vào cuối môn." },
      {
        header: "Tên bài học",
        required: "new",
        hint: "Tối đa 200 ký tự; để trống nếu dòng chỉ thêm / sửa chương.",
      },
      { header: "Mô tả", required: "never", hint: "Mô tả ngắn của bài học." },
      { header: "Video", required: "never", hint: "Link https của YouTube hoặc Google Drive." },
      { header: "Nội dung", required: "never", hint: "Nội dung văn bản của bài học." },
    ],
    examples: [
      {
        "Mã bài": "",
        "Mã môn": "1",
        "Mã chương": "",
        "Tên chương": "Chương 1. Nhập môn",
        "Tên bài học": "Cài đặt môi trường",
        "Mô tả": "",
        Video: "",
        "Nội dung": "Các bước cài đặt trên máy tính.",
      },
    ],
  },
  {
    kind: "classes",
    label: "Lớp học",
    sheetName: "Lớp học",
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
    kind: "questions",
    label: "Ngân hàng câu hỏi",
    sheetName: "Câu hỏi",
    keyHeader: "Mã câu hỏi",
    description:
      "Thêm hoặc sửa câu hỏi của môn (US-26 → US-28). Giảng viên đứng tên phải đang dạy môn; câu đã có trong bài làm chỉ ẩn được, không sửa (BR-23).",
    columns: [
      { header: "Mã câu hỏi", required: "never", hint: "Để trống khi thêm mới; ghi mã để sửa câu đã có." },
      { header: "Mã môn", required: "new", hint: "Câu đã có không đổi môn được." },
      { header: "Email giảng viên", required: "new", hint: "Người soạn, phải dạy ít nhất một lớp của môn." },
      { header: "Loại", required: "new", hint: "Trắc nghiệm hoặc Tự luận." },
      { header: "Nội dung", required: "always", hint: "5 – 5000 ký tự." },
      ...QUESTION_OPTION_HEADERS.map((header, index) => ({
        header,
        required: "never" as const,
        hint: index < 2 ? "Bắt buộc với câu trắc nghiệm." : "Chỉ câu trắc nghiệm, để trống nếu không dùng.",
      })),
      { header: "Đáp án đúng", required: "never", hint: "Câu trắc nghiệm: số thứ tự (1, 2, …) hoặc A, B, …" },
      { header: "Trạng thái", required: "never", hint: "Hoạt động hoặc Đã ẩn (mặc định Hoạt động)." },
    ],
    examples: [
      {
        "Mã câu hỏi": "",
        "Mã môn": "1",
        "Email giảng viên": "gv.lec@elearning.local",
        Loại: "Trắc nghiệm",
        "Nội dung": "Hàm nào in ra màn hình trong Python?",
        "Phương án 1": "print()",
        "Phương án 2": "echo()",
        "Phương án 3": "write()",
        "Đáp án đúng": "1",
        "Trạng thái": "Hoạt động",
      },
    ],
  },
  {
    kind: "promotions",
    label: "Khuyến mãi",
    sheetName: "Khuyến mãi",
    keyHeader: "Mã chương trình",
    description:
      "Thêm chương trình khuyến mãi (ở trạng thái Nháp, công bố trên trang Khuyến mãi) hoặc sửa chương trình đã có (US-51). Chương trình đã bắt đầu thì không đổi được mức giảm và thời gian.",
    columns: [
      { header: "Mã chương trình", required: "never", hint: "Để trống khi thêm mới; ghi mã để sửa." },
      { header: "Tên chương trình", required: "always", hint: "3 – 200 ký tự." },
      { header: "Mô tả", required: "never", hint: "Nội dung giới thiệu." },
      { header: "Hình thức", required: "always", hint: "Phần trăm hoặc Số tiền." },
      { header: "Mức giảm", required: "always", hint: "1 – 100 nếu theo phần trăm, hoặc số đồng." },
      { header: "Giảm tối đa", required: "never", hint: "Số đồng, chỉ dùng khi giảm theo phần trăm." },
      { header: "Bắt đầu", required: "always", hint: "dd/mm/yyyy hh:mm; không ghi giờ thì tính từ 00:00." },
      { header: "Kết thúc", required: "always", hint: "dd/mm/yyyy hh:mm; không ghi giờ thì tính tới 00:00." },
      { header: "Mã các môn", required: "always", hint: "Cách nhau bằng dấu phẩy, ví dụ 1, 2, 5." },
    ],
    examples: [
      {
        "Mã chương trình": "",
        "Tên chương trình": "Ưu đãi đầu năm",
        "Mô tả": "",
        "Hình thức": "Phần trăm",
        "Mức giảm": "20",
        "Giảm tối đa": "500000",
        "Bắt đầu": "01/01/2027 00:00",
        "Kết thúc": "15/01/2027 23:59",
        "Mã các môn": "1, 2",
      },
    ],
  },
  {
    kind: "vouchers",
    label: "Voucher",
    sheetName: "Voucher",
    keyHeader: "Mã voucher",
    description:
      "Thêm mẫu voucher hoặc huỷ voucher chưa ai dùng (US-54). Voucher đã tạo thì không sửa nội dung, giống trên giao diện.",
    columns: [
      {
        header: "Mã voucher",
        required: "never",
        hint: "3 – 50 ký tự A–Z, 0–9, gạch ngang; để trống thì hệ thống sinh mã.",
      },
      { header: "Tên voucher", required: "always", hint: "3 – 200 ký tự." },
      { header: "Loại", required: "always", hint: "Hoá đơn hoặc Môn học." },
      { header: "Hình thức", required: "always", hint: "Phần trăm hoặc Số tiền." },
      { header: "Mức giảm", required: "always", hint: "1 – 100 nếu theo phần trăm, hoặc số đồng." },
      { header: "Giảm tối đa", required: "never", hint: "Số đồng, chỉ dùng khi giảm theo phần trăm." },
      { header: "Đơn tối thiểu", required: "never", hint: "Số đồng, chỉ dùng với voucher hoá đơn." },
      { header: "Dùng từ", required: "always", hint: "dd/mm/yyyy hh:mm." },
      { header: "Hạn dùng", required: "always", hint: "dd/mm/yyyy hh:mm, sau thời điểm hiện tại." },
      { header: "Mã các môn", required: "never", hint: "Bắt buộc với voucher môn học, ví dụ 1, 2." },
      { header: "Trạng thái", required: "never", hint: "Hoạt động hoặc Đã huỷ (ghi Đã huỷ để huỷ voucher)." },
    ],
    examples: [
      {
        "Mã voucher": "TET-2027",
        "Tên voucher": "Voucher Tết 2027",
        Loại: "Hoá đơn",
        "Hình thức": "Số tiền",
        "Mức giảm": "200000",
        "Giảm tối đa": "",
        "Đơn tối thiểu": "1000000",
        "Dùng từ": "01/01/2027 00:00",
        "Hạn dùng": "28/02/2027 23:59",
        "Mã các môn": "",
        "Trạng thái": "Hoạt động",
      },
    ],
  },
  {
    kind: "voucher-grants",
    label: "Danh sách tặng voucher",
    sheetName: "Danh sách tặng",
    keyHeader: null,
    description:
      "Tặng voucher cho học viên (US-54): mỗi dòng một mã voucher và một email học viên. Học viên đã có voucher thì bỏ qua.",
    columns: [
      { header: "Mã voucher", required: "always", hint: "Voucher đang hiệu lực, chưa hết hạn." },
      { header: "Email học viên", required: "always", hint: "Học viên đang hoạt động." },
    ],
    examples: [{ "Mã voucher": "TRIAN-300K", "Email học viên": "hv01@elearning.local" }],
  },
  {
    kind: "expenses",
    label: "Khoản chi",
    sheetName: "Khoản chi",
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
    kind: "salary-config",
    label: "Tham số lương",
    sheetName: "Tham số lương",
    keyHeader: null,
    description:
      "Thêm mức lương theo giờ chung có ngày hiệu lực (US-45). Mức đã có thì không sửa để không đổi lương các tháng trước. Hệ số lương của từng giảng viên nạp ở loại Tài khoản.",
    columns: [
      { header: "Ngày hiệu lực", required: "always", hint: "dd/mm/yyyy, chưa có mức lương nào từ ngày này." },
      { header: "Lương theo giờ", required: "always", hint: "Số nguyên đồng, ví dụ 200000." },
    ],
    examples: [{ "Ngày hiệu lực": "01/01/2027", "Lương theo giờ": "220000" }],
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

/** Ô ngày giờ: "dd/mm/yyyy hh:mm" hoặc "yyyy-mm-dd hh:mm" → "yyyy-mm-ddThh:mm"; không ghi giờ thì là 00:00. */
export function normalizeDateTimeCell(value: string): string {
  const text = value.trim();
  const time = text.match(/[T ]+(\d{1,2}):(\d{2})(?::\d{2})?$/);
  const day = normalizeDateCell(time ? text.slice(0, time.index) : text);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return text;
  return `${day}T${time ? `${time[1]!.padStart(2, "0")}:${time[2]}` : "00:00"}`;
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
