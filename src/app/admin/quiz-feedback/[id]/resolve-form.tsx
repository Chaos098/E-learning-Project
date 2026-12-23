"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ActionState } from "@/server/action-state";
import type { QuizResultRow } from "@/server/quizzes/dto";

/** US-50: điều chỉnh điểm bài làm (ô trống = giữ nguyên) và ghi cách xử lý; hoặc từ chối. */
export function ResolveForm({
  action,
  results,
  maxScore,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  results: QuizResultRow[];
  maxScore: number;
}) {
  const [state, formAction] = useActionState(action, {});
  const graded = results.filter((result) => result.status === "GRADED");
  return (
    <form action={formAction} className="grid gap-3" aria-label="Xử lý báo sai sót">
      {graded.length === 0 ? <p className="text-subtle text-sm">Chưa có bài làm đã có điểm.</p> : null}
      <ul className="grid gap-2">
        {graded.map((result) => (
          <li
            key={result.id}
            className="flex flex-wrap items-center gap-3 text-sm"
            data-testid="adjust-result"
          >
            <input type="hidden" name="resultId" value={result.id} />
            <span className="min-w-56">
              {result.studentName} · lần {result.attemptNo}: <b>{result.score}</b> / {maxScore}
            </span>
            <label className="flex items-center gap-2 text-xs font-semibold">
              Điểm mới của {result.studentName} lần {result.attemptNo}
              <Input name="score" inputMode="decimal" className="w-20" />
            </label>
          </li>
        ))}
      </ul>
      <label className="grid gap-1 text-sm font-medium">
        Cách xử lý (ghi vào bài làm được điều chỉnh)
        <Textarea name="adminNote" rows={2} defaultValue={state.values?.adminNote ?? ""} />
      </label>
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton name="decision" value="RESOLVED">
          Điều chỉnh điểm và đóng
        </SubmitButton>
        <SubmitButton name="decision" value="REJECTED" variant="outline">
          Từ chối
        </SubmitButton>
      </div>
    </form>
  );
}
