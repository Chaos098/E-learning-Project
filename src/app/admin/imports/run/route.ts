import { revalidatePath } from "next/cache";

import { getActor } from "@/server/auth/session";
import { BusinessError, ForbiddenError } from "@/server/errors";
import { applyImport, previewImport } from "@/server/imports/service";

const REVALIDATE: Record<string, string[]> = {
  expenses: ["/admin/expenses", "/admin/reports"],
  classes: ["/admin/classes", "/"],
  accounts: ["/admin/users"],
  "voucher-grants": ["/admin/vouchers"],
};

/**
 * US-63: nhận file nạp (multipart) và trả kết quả JSON. Dùng Route Handler thay cho Server Action vì file tới 5 MB
 * (Server Action mặc định chỉ nhận 1 MB).
 */
export async function POST(request: Request) {
  const actor = await getActor();
  try {
    const form = await request.formData();
    const file = form.get("file");
    const kind = String(form.get("kind") ?? "");
    if (!(file instanceof File)) return Response.json({ error: "Hãy chọn file để nạp." }, { status: 400 });
    const data = new Uint8Array(await file.arrayBuffer());
    const input = { name: file.name, data };
    const result =
      form.get("mode") === "apply"
        ? await applyImport(actor, kind, input)
        : await previewImport(actor, kind, input);
    if (result.applied) {
      for (const path of REVALIDATE[result.kind] ?? []) revalidatePath(path);
    }
    revalidatePath("/admin/imports");
    return Response.json(result);
  } catch (error) {
    if (error instanceof ForbiddenError) return Response.json({ error: error.message }, { status: 403 });
    if (error instanceof BusinessError) return Response.json({ error: error.message }, { status: 400 });
    if (error instanceof Error && error.name === "ZodError") {
      return Response.json({ error: "Loại dữ liệu không hợp lệ." }, { status: 400 });
    }
    console.error(error);
    return Response.json({ error: "Đã có lỗi xảy ra, vui lòng thử lại." }, { status: 500 });
  }
}
