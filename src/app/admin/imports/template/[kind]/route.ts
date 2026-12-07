import { buildWorkbook, defineSheet, excelResponse } from "@/lib/excel";
import { getActor } from "@/server/auth/session";
import { BusinessError, ForbiddenError } from "@/server/errors";
import { importTemplate } from "@/server/imports/queries";

/** US-63: file mẫu của một loại dữ liệu: sheet "Dữ liệu" (tiêu đề + dòng ví dụ) và sheet "Hướng dẫn". */
export async function GET(_request: Request, ctx: RouteContext<"/admin/imports/template/[kind]">) {
  const { kind } = await ctx.params;
  const actor = await getActor();
  try {
    const info = await importTemplate(actor, kind);
    const data = await buildWorkbook(
      [
        defineSheet(
          "Dữ liệu",
          info.columns.map((column) => ({
            header: column.header,
            width: Math.max(16, column.header.length + 6),
            value: (row: Record<string, string>) => row[column.header] ?? "",
          })),
          info.examples,
        ),
        defineSheet(
          "Hướng dẫn",
          [
            { header: "Cột", width: 22, value: (row: (typeof info.columns)[number]) => row.header },
            {
              header: "Bắt buộc",
              width: 18,
              value: (row: (typeof info.columns)[number]) =>
                row.required === "always" ? "Có" : row.required === "new" ? "Khi thêm mới" : "Không",
            },
            { header: "Ghi chú", width: 70, value: (row: (typeof info.columns)[number]) => row.hint },
          ],
          info.columns,
        ),
      ],
      { title: `Mẫu nạp ${info.label}`, author: actor?.name ?? "E-Learning" },
    );
    return excelResponse(data, `mau-nap-${info.kind}.xlsx`);
  } catch (error) {
    if (error instanceof ForbiddenError) return new Response("Chỉ Admin được tải file mẫu.", { status: 403 });
    if (error instanceof BusinessError || (error instanceof Error && error.name === "ZodError")) {
      return new Response("Không có loại dữ liệu này.", { status: 404 });
    }
    throw error;
  }
}
