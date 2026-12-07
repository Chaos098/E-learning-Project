import { idParam } from "@/lib/params";
import { getActor } from "@/server/auth/session";
import { downloadQuizSubmission } from "@/server/quizzes/service";

import { fileResponse } from "../../../quiz-file-response";

/** US-42, US-43, NFR-05: tải file bài nộp (học viên nộp bài, giảng viên đứng lớp). */
export async function GET(_request: Request, ctx: RouteContext<"/api/quiz-results/[id]/file">) {
  const id = idParam((await ctx.params).id);
  if (!id) return new Response("Không tìm thấy.", { status: 404 });
  return fileResponse(await downloadQuizSubmission(await getActor(), id));
}
