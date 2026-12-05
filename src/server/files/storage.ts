// Lớp truy cập dữ liệu cho file: đọc, ghi, xoá file trong thư mục `uploads/` (NFR-05).
// Chỉ lớp nghiệp vụ gọi các hàm này; lớp trình bày dùng `rules.ts` hoặc gọi service.
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { BusinessError } from "@/server/errors";
import { contentTypeOf, displayFileName, safeFileName, validateUpload } from "@/server/files/rules";

export function uploadRoot(): string {
  return path.resolve(process.env.UPLOAD_DIR ?? "./uploads");
}

/**
 * Lưu file vào `uploads/<folder>/` với tên do hệ thống sinh: `<uuid>__<tên gốc đã làm sạch>`.
 * Trả về đường dẫn tương đối để ghi vào CSDL.
 */
export async function saveUpload(folder: string, file: File): Promise<string> {
  validateUpload(file);
  const relative = path.posix.join(folder, `${randomUUID()}__${safeFileName(file.name)}`);
  const absolute = resolveUploadPath(relative);
  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, Buffer.from(await file.arrayBuffer()));
  return relative;
}

/** Đổi đường dẫn tương đối thành tuyệt đối; chặn đường dẫn thoát ra ngoài thư mục uploads. */
export function resolveUploadPath(relative: string): string {
  const root = uploadRoot();
  const absolute = path.resolve(root, relative);
  if (absolute !== root && !absolute.startsWith(root + path.sep)) {
    throw new BusinessError("Đường dẫn file không hợp lệ.");
  }
  return absolute;
}

export async function deleteUpload(relative: string | null | undefined): Promise<void> {
  if (!relative) return;
  await rm(resolveUploadPath(relative), { force: true });
}

export type StoredFile = { data: Buffer; fileName: string; contentType: string };

export async function readUpload(relative: string): Promise<StoredFile> {
  const data = await readFile(resolveUploadPath(relative));
  return { data, fileName: displayFileName(relative), contentType: contentTypeOf(relative) };
}
