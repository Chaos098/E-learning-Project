import { conn } from "@/server/data/client";

/** Phiên bản PostgreSQL, đọc bằng một truy vấn chỉ đọc. */
export async function readServerVersion(): Promise<string | null> {
  const rows = await conn().$queryRaw<
    { version: string }[]
  >`SELECT current_setting('server_version') AS version`;
  return rows[0]?.version ?? null;
}
