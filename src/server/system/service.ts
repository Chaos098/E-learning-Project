import { readServerVersion } from "@/server/system/repository";

export type DatabaseHealth = { ok: true; version: string } | { ok: false; error: string };

/** Kiểm tra kết nối CSDL cho trang chủ và `/api/health`. */
export async function checkDatabase(): Promise<DatabaseHealth> {
  try {
    return { ok: true, version: (await readServerVersion()) ?? "không rõ" };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Lỗi không xác định" };
  }
}
