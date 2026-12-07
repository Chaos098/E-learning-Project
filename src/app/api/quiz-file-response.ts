import type { QuizFileDownload } from "@/server/quizzes/service";

/** Đổi kết quả tải file quiz thành Response (file không phục vụ tĩnh, NFR-05). */
export function fileResponse(result: QuizFileDownload): Response {
  if (result.status !== "ok") {
    return result.status === "forbidden"
      ? new Response("Bạn không có quyền tải file này.", { status: 403 })
      : new Response("Không có file.", { status: 404 });
  }
  return new Response(new Uint8Array(result.file.data), {
    headers: {
      "Content-Type": result.file.contentType,
      "Content-Disposition": `attachment; filename="file"; filename*=UTF-8''${encodeURIComponent(result.file.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
