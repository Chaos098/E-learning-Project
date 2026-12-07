import { idParam } from "@/lib/params";
import { getActor } from "@/server/auth/session";
import { downloadQuizAttachment } from "@/server/quizzes/service";

import { fileResponse } from "../../../quiz-file-response";

/** US-41, NFR-05: tải file đề của quiz nộp file (giảng viên đứng lớp, học viên của lớp). */
export async function GET(_request: Request, ctx: RouteContext<"/api/quizzes/[id]/attachment">) {
  const id = idParam((await ctx.params).id);
  if (!id) return new Response("Không tìm thấy.", { status: 404 });
  return fileResponse(await downloadQuizAttachment(await getActor(), id));
}
