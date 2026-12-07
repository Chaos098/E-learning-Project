import type { FieldChange } from "@/server/imports/dto";

/** Danh sách ô bị thêm / sửa: "Tên ô: trước → sau" (US-64, Q-74). */
export function ChangeFields({ fields }: { fields: FieldChange[] }) {
  if (fields.length === 0) return <span className="text-subtle">—</span>;
  return (
    <ul className="grid gap-0.5 text-[13px]">
      {fields.map((field) => (
        <li key={field.field}>
          <span className="text-subtle">{field.field}: </span>
          {field.before === null ? null : (
            <>
              <span className="line-through decoration-neutral-400">{field.before}</span>
              <span aria-label="thành"> → </span>
            </>
          )}
          <b className="text-ink font-semibold">{field.after ?? "(trống)"}</b>
        </li>
      ))}
    </ul>
  );
}
