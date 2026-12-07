"use client";

import { useActionState, useMemo, useState } from "react";

import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/server/action-state";

/** US-54: tặng voucher cho một hoặc nhiều học viên — chọn trong danh sách và / hoặc dán email. */
export function GrantForm({
  action,
  students,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  students: { id: number; name: string; email: string; holding: boolean }[];
}) {
  const [state, formAction] = useActionState(action, {});
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? students.filter((student) => `${student.name} ${student.email}`.toLowerCase().includes(q))
      : students;
  }, [query, students]);
  return (
    <form action={formAction} className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="student-search">Chọn học viên</Label>
        <Input
          id="student-search"
          type="search"
          placeholder="Tìm theo tên hoặc email"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div
        className="border-line grid max-h-64 gap-1 overflow-y-auto rounded-md border p-2"
        role="group"
        aria-label="Danh sách học viên"
      >
        {students.length === 0 ? <p className="text-subtle text-sm">Chưa có học viên nào.</p> : null}
        {students.map((student) => (
          <label
            key={student.id}
            className={`flex items-center gap-2 text-sm ${shown.includes(student) ? "" : "hidden"}`}
          >
            <input type="checkbox" name="studentIds" value={student.id} disabled={student.holding} />
            <span>
              {student.name} <span className="text-subtle">· {student.email}</span>
              {student.holding ? <span className="text-subtle"> · đã có</span> : null}
            </span>
          </label>
        ))}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="grant-emails">Hoặc dán danh sách email (mỗi dòng một email)</Label>
        <Textarea id="grant-emails" name="emails" rows={3} defaultValue={state.values?.emails ?? ""} />
        <p className="text-subtle text-xs">
          Danh sách dài hơn thì dùng mục Nạp dữ liệu → &quot;Tặng voucher&quot; với file Excel.
        </p>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-fit" pendingText="Đang tặng…">
        Tặng voucher
      </SubmitButton>
    </form>
  );
}
