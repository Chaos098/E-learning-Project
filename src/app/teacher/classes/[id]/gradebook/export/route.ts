import { scoreSheets } from "@/app/admin/exports/score-sheets";
import { buildWorkbook, excelResponse } from "@/lib/excel";
import { toDateInputValue, todayDate } from "@/lib/format";
import { idParam } from "@/lib/params";
import { getActor } from "@/server/auth/session";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { exportClassScores } from "@/server/exports/queries";

/** US-39, US-62: giảng viên tải bảng điểm lớp mình dạy ra Excel (BR-20). */
export async function GET(_request: Request, ctx: RouteContext<"/teacher/classes/[id]/gradebook/export">) {
  const id = idParam((await ctx.params).id);
  if (!id) return new Response("Không tìm thấy lớp học.", { status: 404 });
  const actor = await getActor();
  try {
    const scores = await exportClassScores(actor, id);
    const data = await buildWorkbook(scoreSheets(scores), {
      title: `Điểm lớp ${scores.className}`,
      author: actor?.name ?? "E-Learning",
    });
    return excelResponse(data, `diem-${scores.className}-${toDateInputValue(todayDate())}.xlsx`);
  } catch (error) {
    if (error instanceof ForbiddenError) return new Response("Bạn không có quyền.", { status: 403 });
    if (error instanceof NotFoundError) return new Response(error.message, { status: 404 });
    throw error;
  }
}
