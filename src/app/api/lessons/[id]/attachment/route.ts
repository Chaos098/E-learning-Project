import { idParam } from "@/lib/params";
import { getActor } from "@/server/auth/session";
import { downloadLessonAttachment } from "@/server/courses/service";

/**
 * FR-2.4, NFR-05: tải file đính kèm của bài học.
 * File không được phục vụ như file tĩnh; mọi lượt tải đều qua lớp nghiệp vụ để kiểm tra quyền.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/lessons/[id]/attachment">) {
  const lessonId = idParam((await ctx.params).id);
  if (!lessonId) return new Response("Không tìm thấy.", { status: 404 });

  const result = await downloadLessonAttachment(await getActor(), lessonId);
  switch (result.status) {
    case "unauthenticated":
      return new Response("Bạn cần đăng nhập.", { status: 401 });
    case "forbidden":
      return new Response("Bạn không có quyền tải file này.", { status: 403 });
    case "missing":
      return new Response("Bài học không có file đính kèm.", { status: 404 });
    case "ok":
      return new Response(new Uint8Array(result.file.data), {
        headers: {
          "Content-Type": result.file.contentType,
          "Content-Disposition": `attachment; filename="${result.file.fileName}"; filename*=UTF-8''${encodeURIComponent(result.file.fileName)}`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
  }
}
