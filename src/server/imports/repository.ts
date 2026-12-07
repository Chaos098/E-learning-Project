// Lớp truy cập dữ liệu của chức năng nạp Excel: bảng `import_log` và điểm lưu (savepoint) trong transaction nạp.
import type { Prisma } from "@/generated/prisma/client";
import { conn, type DbContext } from "@/server/data/client";
import type {
  ImportLogDetail,
  ImportLogFilter,
  ImportLogItem,
  NewImportLog,
  RowChange,
  RowError,
} from "@/server/imports/dto";
import type { UserRole } from "@/server/shared/enums";

// Mỗi dòng của file chạy sau một SAVEPOINT: dòng lỗi thì quay lại điểm lưu để các dòng sau vẫn kiểm tra tiếp được
// (lỗi CSDL làm hỏng cả transaction nếu không quay lại). Cả file vẫn chỉ commit một lần (Q-72).
export async function savepoint(ctx: DbContext): Promise<void> {
  await ctx.$executeRawUnsafe("SAVEPOINT import_row");
}

export async function rollbackToSavepoint(ctx: DbContext): Promise<void> {
  await ctx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT import_row");
}

export async function releaseSavepoint(ctx: DbContext): Promise<void> {
  await ctx.$executeRawUnsafe("RELEASE SAVEPOINT import_row");
}

/** Id người dùng theo email (không phân biệt hoa / thường, BR-39) và vai trò. */
export async function findUserIdByEmail(
  email: string,
  role: UserRole,
  ctx?: DbContext,
): Promise<number | null> {
  const row = await conn(ctx).user.findFirst({
    where: { email: { equals: email.trim(), mode: "insensitive" }, role },
    select: { id: true },
  });
  return row?.id ?? null;
}

export async function findUserEmail(id: number, ctx?: DbContext): Promise<string | null> {
  const row = await conn(ctx).user.findUnique({ where: { id }, select: { email: true } });
  return row?.email ?? null;
}

export async function createImportLog(log: NewImportLog, ctx?: DbContext): Promise<number> {
  const row = await conn(ctx).importLog.create({
    data: {
      adminId: log.adminId,
      // Ghi thời điểm từ server thay cho DEFAULT now() của CSDL (TD-18).
      createdAt: new Date(),
      dataType: log.dataType,
      fileName: log.fileName.slice(0, 255),
      rowCount: log.rowCount,
      rowsAdded: log.rowsAdded,
      rowsUpdated: log.rowsUpdated,
      status: log.status,
      errors: log.errors.length > 0 ? (log.errors as unknown as Prisma.InputJsonValue) : undefined,
      changes: log.changes.length > 0 ? (log.changes as unknown as Prisma.InputJsonValue) : undefined,
    },
    select: { id: true },
  });
  return row.id;
}

const logInclude = { admin: { select: { user: { select: { name: true } } } } } as const;

type LogRow = Prisma.ImportLogGetPayload<{ include: typeof logInclude }>;

function asErrors(value: Prisma.JsonValue | null): RowError[] {
  return Array.isArray(value) ? (value as unknown as RowError[]) : [];
}

function asChanges(value: Prisma.JsonValue | null): RowChange[] {
  return Array.isArray(value) ? (value as unknown as RowChange[]) : [];
}

function toItem(row: LogRow): ImportLogItem {
  return {
    id: row.id,
    adminName: row.admin.user.name,
    dataType: row.dataType,
    fileName: row.fileName,
    rowCount: row.rowCount,
    rowsAdded: row.rowsAdded,
    rowsUpdated: row.rowsUpdated,
    status: row.status,
    errorCount: asErrors(row.errors).length,
    createdAt: row.createdAt,
  };
}

export async function listImportLogs(filter: ImportLogFilter): Promise<ImportLogItem[]> {
  const rows = await conn().importLog.findMany({
    where: {
      ...(filter.dataType ? { dataType: filter.dataType } : {}),
      ...(filter.from || filter.to
        ? {
            createdAt: {
              ...(filter.from ? { gte: filter.from } : {}),
              ...(filter.to ? { lt: filter.to } : {}),
            },
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 500,
    include: logInclude,
  });
  return rows.map(toItem);
}

export async function findImportLog(id: number): Promise<ImportLogDetail | null> {
  const row = await conn().importLog.findUnique({ where: { id }, include: logInclude });
  if (!row) return null;
  return { ...toItem(row), errors: asErrors(row.errors), changes: asChanges(row.changes) };
}
