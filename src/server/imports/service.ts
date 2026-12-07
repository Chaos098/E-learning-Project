// Lớp nghiệp vụ — nạp Excel dữ liệu gốc (US-63) và ghi lịch sử nạp (US-64).
// Mỗi dòng gọi đúng hàm nghiệp vụ dùng khi nhập trên giao diện (mở lớp, tạo tài khoản, ghi khoản chi, tặng voucher)
// nên mọi quy tắc nghiệp vụ được áp dụng như nhau (BR-33). Cả file chạy trong một transaction: xem trước thì luôn
// huỷ ở cuối; áp dụng thì chỉ commit khi không dòng nào lỗi (Q-72).
import { z } from "zod";

import { MAX_IMPORT_ROWS, readTable, type Table, TableReadError, type TableRow } from "@/lib/excel";
import { formatDate, formatVnd } from "@/lib/format";
import * as accountsRepo from "@/server/accounts/repository";
import {
  createStudent,
  createTeacher,
  renameUser,
  setUserStatus,
  updateSalaryCoefficient,
} from "@/server/accounts/service";
import { type Actor, assertRole } from "@/server/auth/roles";
import * as classesRepo from "@/server/classes/repository";
import { updateClassSchema } from "@/server/classes/schemas";
import { openClass, updateClass } from "@/server/classes/service";
import { type DbContext, runLongTransaction } from "@/server/data/client";
import { DuplicateKeyError } from "@/server/data/errors";
import { BusinessError, NotFoundError } from "@/server/errors";
import * as expensesRepo from "@/server/expenses/repository";
import { expenseSchema } from "@/server/expenses/schemas";
import { createExpense, updateExpense } from "@/server/expenses/service";
import type { FieldChange, ImportKind, ImportResult, RowChange, RowError } from "@/server/imports/dto";
import * as imports from "@/server/imports/repository";
import { importKindInfo, importKindSchema, normalizeDateCell, rowKeySchema } from "@/server/imports/schemas";
import type { UserRole, UserStatus } from "@/server/shared/enums";
import * as vouchersRepo from "@/server/vouchers/repository";
import { grantVoucher } from "@/server/vouchers/service";

export type ImportFile = { name: string; data: Uint8Array };

type RowOutcome = { action: "ADD" | "UPDATE" | "SAME"; key: string; fields: FieldChange[] };

type RowHandler = (
  ctx: DbContext,
  actor: Actor,
  cells: Record<string, string>,
  now: Date,
) => Promise<RowOutcome>;

/** Các cặp (tên ô, trước, sau) → chỉ giữ ô có giá trị khác nhau. */
function diff(pairs: [string, string | null, string | null][]): FieldChange[] {
  return pairs
    .filter(([, before, after]) => before !== after)
    .map(([field, before, after]) => ({ field, before, after }));
}

function added(pairs: [string, string | null][]): FieldChange[] {
  return diff(pairs.map(([field, after]) => [field, null, after]));
}

const text = (value: string | null | undefined) =>
  value === undefined || value === null || value === "" ? null : value;

// ---------- Khoản chi ----------

const importExpense: RowHandler = async (ctx, actor, cells) => {
  const id = rowKeySchema("Mã khoản chi").parse(cells["Mã khoản chi"] ?? "");
  const input = {
    expenseDate: normalizeDateCell(cells["Ngày chi"] ?? ""),
    category: cells["Loại chi"] ?? "",
    amount: cells["Số tiền"] ?? "",
    note: cells["Ghi chú"] ?? "",
  };
  const show = (e: { expenseDate: Date; category: string; amount: number; note: string | null }) =>
    [
      ["Ngày chi", formatDate(e.expenseDate)],
      ["Loại chi", e.category],
      ["Số tiền", formatVnd(e.amount)],
      ["Ghi chú", text(e.note)],
    ] as [string, string | null][];
  if (id === null) {
    const created = await createExpense(actor, input, ctx);
    return { action: "ADD", key: `Khoản chi #${created.id}`, fields: added(show(created)) };
  }
  const before = await expensesRepo.findExpense(id, ctx);
  if (!before) throw new NotFoundError(`Không tìm thấy khoản chi mã ${id}.`);
  const parsed = expenseSchema.parse(input);
  const fields = diff(show(before).map(([field, value], index) => [field, value, show(parsed)[index]![1]]));
  if (fields.length === 0) return { action: "SAME", key: `Khoản chi #${id}`, fields };
  await updateExpense(actor, id, input, ctx);
  return { action: "UPDATE", key: `Khoản chi #${id}`, fields };
};

// ---------- Lớp học ----------

async function teacherIdByEmail(email: string, ctx: DbContext): Promise<number> {
  if (!email.trim()) throw new BusinessError("Thiếu email giảng viên.");
  const id = await imports.findUserIdByEmail(email, "TEACHER", ctx);
  if (id === null) throw new BusinessError(`Không có giảng viên với email ${email.trim()}.`);
  return id;
}

const importClass: RowHandler = async (ctx, actor, cells, now) => {
  const id = rowKeySchema("Mã lớp").parse(cells["Mã lớp"] ?? "");
  const courseCell = (cells["Mã môn"] ?? "").trim();
  const teacherEmail = (cells["Email giảng viên"] ?? "").trim().toLowerCase();
  const input = {
    teacherId: String(await teacherIdByEmail(teacherEmail, ctx)),
    name: cells["Tên lớp"] ?? "",
    tuitionFee: cells["Học phí"] ?? "",
    depositAmount: cells["Tiền cọc"] ?? "",
    minStudents: cells["Sĩ số tối thiểu"] ?? "",
    maxStudents: cells["Sĩ số tối đa"] ?? "",
    startDate: normalizeDateCell(cells["Ngày khai giảng"] ?? ""),
    endDate: normalizeDateCell(cells["Ngày kết thúc"] ?? ""),
  };
  const show = (c: {
    name: string;
    tuitionFee: number;
    depositAmount: number;
    minStudents: number;
    maxStudents: number;
    startDate: Date;
    endDate: Date;
  }) =>
    [
      ["Tên lớp", c.name],
      ["Học phí", formatVnd(c.tuitionFee)],
      ["Tiền cọc", formatVnd(c.depositAmount)],
      ["Sĩ số tối thiểu", String(c.minStudents)],
      ["Sĩ số tối đa", String(c.maxStudents)],
      ["Ngày khai giảng", formatDate(c.startDate)],
      ["Ngày kết thúc", formatDate(c.endDate)],
    ] as [string, string | null][];
  if (id === null) {
    if (!courseCell) throw new BusinessError("Lớp mới phải có mã môn.");
    const created = await openClass(actor, { ...input, courseId: courseCell }, now, ctx);
    return {
      action: "ADD",
      key: `Lớp #${created.id}`,
      fields: added([
        ["Mã môn", String(created.courseId)],
        ["Email giảng viên", teacherEmail],
        ...show(created),
      ]),
    };
  }
  const before = await classesRepo.findClass(id, ctx);
  if (!before) throw new NotFoundError(`Không tìm thấy lớp mã ${id}.`);
  if (courseCell && courseCell !== String(before.courseId)) {
    throw new BusinessError(`Lớp ${before.name} thuộc môn mã ${before.courseId}, không đổi môn được.`);
  }
  const parsed = updateClassSchema.parse(input);
  const fields = diff([
    ["Email giảng viên", await imports.findUserEmail(before.teacherId, ctx), teacherEmail],
    ...show(before).map(([field, value], index): [string, string | null, string | null] => [
      field,
      value,
      show(parsed)[index]![1],
    ]),
  ]);
  if (fields.length === 0) return { action: "SAME", key: `Lớp #${id}`, fields };
  await updateClass(actor, id, input, now, ctx);
  return { action: "UPDATE", key: `Lớp #${id}`, fields };
};

// ---------- Tài khoản giảng viên / học viên ----------

const ROLE_BY_LABEL: Record<string, UserRole> = {
  "giảng viên": "TEACHER",
  "giang vien": "TEACHER",
  teacher: "TEACHER",
  "học viên": "STUDENT",
  "hoc vien": "STUDENT",
  student: "STUDENT",
};

const STATUS_BY_LABEL: Record<string, UserStatus> = {
  "hoạt động": "ACTIVE",
  "hoat dong": "ACTIVE",
  active: "ACTIVE",
  "đã khoá": "LOCKED",
  "đã khóa": "LOCKED",
  khoá: "LOCKED",
  khóa: "LOCKED",
  "da khoa": "LOCKED",
  locked: "LOCKED",
};

const STATUS_LABEL: Record<UserStatus, string> = { ACTIVE: "Hoạt động", LOCKED: "Đã khoá" };
const ROLE_LABEL: Record<UserRole, string> = { ADMIN: "Admin", TEACHER: "Giảng viên", STUDENT: "Học viên" };

function parseLabel<T extends string>(value: string, map: Record<string, T>, label: string): T | null {
  const key = value.trim().toLowerCase();
  if (!key) return null;
  const result = map[key.normalize("NFC")];
  if (!result) throw new BusinessError(`${label} "${value.trim()}" không hợp lệ.`);
  return result;
}

function coefficientText(value: number | null): string | null {
  return value === null ? null : String(value).replace(".", ",");
}

const importAccount: RowHandler = async (ctx, actor, cells) => {
  const id = rowKeySchema("Mã tài khoản").parse(cells["Mã tài khoản"] ?? "");
  const role = parseLabel(cells["Vai trò"] ?? "", ROLE_BY_LABEL, "Vai trò");
  const status = parseLabel(cells["Trạng thái"] ?? "", STATUS_BY_LABEL, "Trạng thái");
  const name = cells["Họ tên"] ?? "";
  const email = (cells["Email"] ?? "").trim().toLowerCase();
  const coefficient = (cells["Hệ số lương"] ?? "").trim();

  if (id === null) {
    if (!role) throw new BusinessError("Tài khoản mới phải có vai trò (Giảng viên hoặc Học viên).");
    const password = cells["Mật khẩu ban đầu"] ?? "";
    if (role === "STUDENT" && coefficient) throw new BusinessError("Học viên không có hệ số lương.");
    const created =
      role === "TEACHER"
        ? await createTeacher(actor, { name, email, password, salaryCoefficient: coefficient || "1" }, ctx)
        : await createStudent(actor, { name, email, password }, ctx);
    if (status === "LOCKED") await setUserStatus(actor, { userId: created.id, status: "LOCKED" }, ctx);
    return {
      action: "ADD",
      key: `Tài khoản #${created.id}`,
      fields: added([
        ["Vai trò", ROLE_LABEL[role]],
        ["Họ tên", created.name],
        ["Email", created.email],
        ["Hệ số lương", role === "TEACHER" ? coefficient || "1" : null],
        ["Trạng thái", STATUS_LABEL[status ?? "ACTIVE"]],
      ]),
    };
  }

  const before = await accountsRepo.findAccount(id, ctx);
  if (!before) throw new NotFoundError(`Không tìm thấy tài khoản mã ${id}.`);
  if (before.role === "ADMIN") throw new BusinessError("Không sửa tài khoản Admin bằng file nạp.");
  if (role && role !== before.role) throw new BusinessError("Không đổi được vai trò của tài khoản đã có.");
  if (email && email !== before.email.toLowerCase()) {
    throw new BusinessError(`Không đổi email bằng file nạp (tài khoản mã ${id} đang dùng ${before.email}).`);
  }
  if (before.role === "STUDENT" && coefficient) throw new BusinessError("Học viên không có hệ số lương.");
  const nextName = name.trim();
  if (nextName !== before.name) await renameUser(actor, { userId: id, name: nextName }, ctx);
  let nextCoefficient = before.salaryCoefficient;
  if (before.role === "TEACHER" && coefficient) {
    await updateSalaryCoefficient(actor, { userId: id, salaryCoefficient: coefficient }, ctx);
    nextCoefficient = (await accountsRepo.findAccount(id, ctx))!.salaryCoefficient;
  }
  const nextStatus = status ?? before.status;
  if (nextStatus !== before.status) await setUserStatus(actor, { userId: id, status: nextStatus }, ctx);
  const fields = diff([
    ["Họ tên", before.name, nextName],
    ["Hệ số lương", coefficientText(before.salaryCoefficient), coefficientText(nextCoefficient)],
    ["Trạng thái", STATUS_LABEL[before.status], STATUS_LABEL[nextStatus]],
  ]);
  return { action: fields.length ? "UPDATE" : "SAME", key: `Tài khoản #${id}`, fields };
};

// ---------- Danh sách tặng voucher ----------

const importVoucherGrant: RowHandler = async (ctx, actor, cells, now) => {
  const code = (cells["Mã voucher"] ?? "").trim().toUpperCase();
  const email = (cells["Email học viên"] ?? "").trim().toLowerCase();
  if (!code) throw new BusinessError("Thiếu mã voucher.");
  if (!email) throw new BusinessError("Thiếu email học viên.");
  const voucherId = await vouchersRepo.findVoucherIdByCode(code, ctx);
  if (voucherId === null) throw new NotFoundError(`Không có voucher mã ${code}.`);
  const result = await grantVoucher(actor, voucherId, { studentIds: [], emails: email }, now, ctx);
  const key = `${code} → ${email}`;
  if (result.granted === 1)
    return {
      action: "ADD",
      key,
      fields: added([
        ["Voucher", code],
        ["Học viên", email],
      ]),
    };
  if (result.skipped.some((reason) => reason.includes("đã có voucher")))
    return { action: "SAME", key, fields: [] };
  throw new BusinessError(`Không tặng được: ${result.skipped.join("; ") || email}.`);
};

const HANDLERS: Record<ImportKind, RowHandler> = {
  expenses: importExpense,
  classes: importClass,
  accounts: importAccount,
  "voucher-grants": importVoucherGrant,
};

// ---------- Chạy cả file ----------

function errorMessage(error: unknown): string {
  if (error instanceof z.ZodError) return [...new Set(error.issues.map((issue) => issue.message))].join(" ");
  if (error instanceof BusinessError) return error.message;
  if (error instanceof DuplicateKeyError) return "Dữ liệu trùng với một dòng đã có.";
  return "Dòng này gây lỗi hệ thống, hãy kiểm tra lại dữ liệu.";
}

/** Thiếu cột bắt buộc → lỗi của cả file. */
function missingColumns(kind: ImportKind, table: Table): string[] {
  const present = new Set(table.headers);
  return importKindInfo(kind)
    .columns.filter(
      (column) => column.required !== "never" || column.header === importKindInfo(kind).keyHeader,
    )
    .map((column) => column.header)
    .filter((header) => !present.has(header));
}

type Processed = Pick<ImportResult, "added" | "updated" | "unchanged" | "errors" | "changes">;

async function processRows(
  ctx: DbContext,
  actor: Actor,
  kind: ImportKind,
  rows: TableRow[],
  now: Date,
): Promise<Processed> {
  const handler = HANDLERS[kind];
  const result: Processed = { added: 0, updated: 0, unchanged: 0, errors: [], changes: [] };
  // Tuần tự, không Promise.all: các dòng dùng chung một transaction và phụ thuộc nhau (email trùng trong cùng file).
  for (const row of rows) {
    await imports.savepoint(ctx);
    try {
      const outcome = await handler(ctx, actor, row.cells, now);
      await imports.releaseSavepoint(ctx);
      if (outcome.action === "SAME") {
        result.unchanged += 1;
      } else {
        if (outcome.action === "ADD") result.added += 1;
        else result.updated += 1;
        const change: RowChange = {
          line: row.line,
          action: outcome.action,
          key: outcome.key,
          fields: outcome.fields,
        };
        result.changes.push(change);
      }
    } catch (error) {
      await imports.rollbackToSavepoint(ctx);
      result.errors.push({ line: row.line, message: errorMessage(error) });
    }
  }
  return result;
}

/** Ném ra để huỷ transaction mà vẫn mang kết quả ra ngoài. */
class Rollback extends Error {
  constructor(readonly processed: Processed) {
    super("rollback");
  }
}

async function logAttempt(
  actor: Actor,
  kind: ImportKind,
  fileName: string,
  rowCount: number,
  processed: Processed,
  status: "SUCCEEDED" | "FAILED",
  ctx?: DbContext,
): Promise<number> {
  return imports.createImportLog(
    {
      adminId: actor.id,
      dataType: kind,
      fileName,
      rowCount,
      rowsAdded: status === "SUCCEEDED" ? processed.added : 0,
      rowsUpdated: status === "SUCCEEDED" ? processed.updated : 0,
      status,
      errors: processed.errors,
      changes: processed.changes,
    },
    ctx,
  );
}

function emptyProcessed(errors: RowError[]): Processed {
  return { added: 0, updated: 0, unchanged: 0, errors, changes: [] };
}

async function readFile(kind: ImportKind, file: ImportFile): Promise<{ table: Table } | { error: string }> {
  try {
    const table = await readTable(file.data, file.name);
    const missing = missingColumns(kind, table);
    if (missing.length > 0) return { error: `Thiếu cột: ${missing.join(", ")}. Hãy dùng file mẫu.` };
    if (table.rows.length === 0) return { error: "File không có dòng dữ liệu nào." };
    return { table };
  } catch (error) {
    if (error instanceof TableReadError) return { error: error.message };
    throw error;
  }
}

/**
 * US-63: nạp file. `apply = false`: xem trước (chạy thử mọi dòng rồi huỷ); `apply = true`: ghi khi cả file hợp lệ.
 * Lần nạp có lỗi (xem trước hoặc áp dụng) và lần áp dụng thành công đều được ghi lịch sử (US-64).
 */
async function run(
  actor: Actor | null,
  kindInput: string,
  file: ImportFile,
  apply: boolean,
  now: Date,
): Promise<ImportResult> {
  assertRole(actor, "ADMIN");
  const kind = importKindSchema.parse(kindInput);
  const fileName = file.name || "khong-ten";
  const base = { kind, fileName, applied: false };
  const read = await readFile(kind, file);
  if ("error" in read) {
    const processed = emptyProcessed([{ line: 0, message: read.error }]);
    const logId = await logAttempt(actor, kind, fileName, 0, processed, "FAILED");
    return { ...base, ...processed, rowCount: 0, logId };
  }
  const rows = read.table.rows.slice(0, MAX_IMPORT_ROWS);
  const rowCount = rows.length;
  try {
    const result = await runLongTransaction(async (ctx) => {
      const processed = await processRows(ctx, actor, kind, rows, now);
      if (!apply || processed.errors.length > 0) {
        // Transaction bị huỷ nên mã vừa cấp cho dòng thêm mới không còn: ghi "mới" thay cho mã tạm.
        const changes = processed.changes.map((change) =>
          change.action === "ADD" ? { ...change, key: change.key.replace(/#\d+$/, "mới") } : change,
        );
        throw new Rollback({ ...processed, changes });
      }
      const logId = await logAttempt(actor, kind, fileName, rowCount, processed, "SUCCEEDED", ctx);
      return { ...base, ...processed, rowCount, applied: true, logId };
    });
    return result;
  } catch (error) {
    if (!(error instanceof Rollback)) throw error;
    const processed = error.processed;
    if (processed.errors.length === 0) return { ...base, ...processed, rowCount, logId: null };
    const logId = await logAttempt(actor, kind, fileName, rowCount, processed, "FAILED");
    return { ...base, ...processed, rowCount, logId };
  }
}

/** US-63: xem trước số dòng thêm / sửa và lỗi theo từng dòng; không ghi dữ liệu. */
export async function previewImport(
  actor: Actor | null,
  kind: string,
  file: ImportFile,
  now: Date = new Date(),
): Promise<ImportResult> {
  return run(actor, kind, file, false, now);
}

/** US-63: áp dụng file trong một transaction; còn dòng lỗi thì không ghi gì (Q-72, BR-33). */
export async function applyImport(
  actor: Actor | null,
  kind: string,
  file: ImportFile,
  now: Date = new Date(),
): Promise<ImportResult> {
  return run(actor, kind, file, true, now);
}
