// Lớp nghiệp vụ — đọc lịch sử nạp (US-64) và thông tin file mẫu (US-63).
import { type Actor, assertRole } from "@/server/auth/roles";
import { NotFoundError } from "@/server/errors";
import type { ImportLogDetail, ImportLogItem } from "@/server/imports/dto";
import * as imports from "@/server/imports/repository";
import {
  importKindInfo,
  type ImportKindInfo,
  importKindSchema,
  importLogFilterSchema,
  type ImportLogFilterInput,
  importLogIdSchema,
} from "@/server/imports/schemas";

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** US-64: lịch sử nạp, lọc theo loại dữ liệu và ngày nạp (giờ Việt Nam), mới nhất trước. */
export async function adminListImports(
  actor: Actor | null,
  input: ImportLogFilterInput,
): Promise<ImportLogItem[]> {
  assertRole(actor, "ADMIN");
  const filter = importLogFilterSchema.parse(input);
  return imports.listImportLogs({
    dataType: filter.dataType,
    from: filter.from ? new Date(filter.from.getTime() - VN_OFFSET_MS) : null,
    to: filter.to ? new Date(filter.to.getTime() + DAY_MS - VN_OFFSET_MS) : null,
  });
}

/** US-64: chi tiết một lần nạp, gồm lỗi theo dòng và giá trị trước / sau của từng ô bị sửa. */
export async function adminGetImport(actor: Actor | null, id: number | string): Promise<ImportLogDetail> {
  assertRole(actor, "ADMIN");
  const log = await imports.findImportLog(importLogIdSchema.parse(id));
  if (!log) throw new NotFoundError("Không tìm thấy lần nạp này.");
  return log;
}

/** US-63: cột và dòng ví dụ của file mẫu. */
export async function importTemplate(actor: Actor | null, kind: string): Promise<ImportKindInfo> {
  assertRole(actor, "ADMIN");
  return importKindInfo(importKindSchema.parse(kind));
}
