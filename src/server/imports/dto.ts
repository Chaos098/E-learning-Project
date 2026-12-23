// Đối tượng dữ liệu (DTO) của chức năng nạp Excel và lịch sử nạp (US-63, US-64).
import type { ImportStatus } from "@/server/shared/enums";

export type ImportKind =
  | "accounts"
  | "courses"
  | "lessons"
  | "classes"
  | "questions"
  | "promotions"
  | "vouchers"
  | "voucher-grants"
  | "expenses"
  | "salary-config";

/** Giá trị trước / sau của một ô bị sửa (Q-74). `null`: chưa có (dòng thêm mới). */
export type FieldChange = { field: string; before: string | null; after: string | null };

export type RowChange = {
  /** Số dòng trong file (dòng tiêu đề là dòng 1). */
  line: number;
  action: "ADD" | "UPDATE";
  /** Mã dòng dữ liệu bị thêm / sửa, ví dụ "Lớp #12". */
  key: string;
  fields: FieldChange[];
};

export type RowError = {
  /** 0: lỗi của cả file (sai định dạng, thiếu cột). */
  line: number;
  message: string;
};

export type ImportResult = {
  kind: ImportKind;
  fileName: string;
  rowCount: number;
  added: number;
  updated: number;
  /** Dòng không đổi gì so với dữ liệu hiện có. */
  unchanged: number;
  errors: RowError[];
  changes: RowChange[];
  /** `true`: đã ghi vào CSDL; `false`: mới xem trước hoặc bị từ chối. */
  applied: boolean;
  /** Lần nạp được ghi lịch sử (áp dụng thành công hoặc thất bại); xem trước hợp lệ thì không ghi. */
  logId: number | null;
};

export type NewImportLog = {
  adminId: number;
  dataType: ImportKind;
  fileName: string;
  rowCount: number;
  rowsAdded: number;
  rowsUpdated: number;
  status: ImportStatus;
  errors: RowError[];
  changes: RowChange[];
};

export type ImportLogItem = {
  id: number;
  adminName: string;
  dataType: string;
  fileName: string;
  rowCount: number;
  rowsAdded: number;
  rowsUpdated: number;
  status: ImportStatus;
  errorCount: number;
  createdAt: Date;
};

export type ImportLogDetail = ImportLogItem & { errors: RowError[]; changes: RowChange[] };

export type ImportLogFilter = { dataType: ImportKind | null; from: Date | null; to: Date | null };
