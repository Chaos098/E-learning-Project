"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { ActionState } from "@/server/action-state";
import type { AttemptQuestion } from "@/server/exams/dto";

type Props = {
  answerId: number;
  deadline: number;
  questions: AttemptQuestion[];
  save: (
    answerId: number,
    questionId: number,
    value: { optionId: number | null } | { text: string },
  ) => Promise<ActionState>;
  submit: (answerId: number) => Promise<ActionState>;
};

function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * US-34: làm bài — mỗi câu được lưu ngay khi chọn / gõ (tải lại trang vẫn giữ bài), đồng hồ đếm ngược và tự nộp khi
 * hết giờ. Server vẫn kiểm tra giờ (BR-25) và tự nộp bài quá hạn (G-11).
 */
export function AttemptRunner({ answerId, deadline, questions, save, submit }: Props) {
  const router = useRouter();
  const [remaining, setRemaining] = useState<number | null>(null);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const submitted = useRef(false);

  function finish(auto: boolean) {
    if (submitted.current) return;
    submitted.current = true;
    startTransition(async () => {
      const result = await submit(answerId);
      if (!result.ok && result.message) setError(result.message);
      setStatus(auto ? "Hết giờ: bài đã được tự nộp." : "Đã nộp bài.");
      router.refresh();
    });
  }

  useEffect(() => {
    const tick = () => {
      const left = deadline - Date.now();
      setRemaining(left);
      if (left <= 0) finish(true);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline]);

  async function persist(questionId: number, value: { optionId: number | null } | { text: string }) {
    setStatus("Đang lưu…");
    const result = await save(answerId, questionId, value);
    if (result.ok) {
      setStatus("Đã lưu");
      setError(null);
    } else {
      setError(result.message ?? "Không lưu được câu trả lời.");
      router.refresh();
    }
  }

  function persistLater(questionId: number, text: string) {
    const existing = timers.current.get(questionId);
    if (existing) clearTimeout(existing);
    setStatus("Chưa lưu…");
    timers.current.set(
      questionId,
      setTimeout(() => void persist(questionId, { text }), 800),
    );
  }

  return (
    <div className="grid gap-4">
      <div
        className="border-line sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white px-4 py-2"
        role="timer"
        aria-live="off"
      >
        <span className="text-sm">
          Thời gian còn lại:{" "}
          <b
            className={remaining !== null && remaining < 5 * 60_000 ? "text-er" : undefined}
            data-testid="exam-timer"
          >
            {remaining === null ? "…" : clock(remaining)}
          </b>
        </span>
        <span className="text-subtle text-xs" aria-live="polite" data-testid="save-status">
          {status}
        </span>
        <Button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm("Nộp bài? Sau khi nộp không sửa được nữa.")) finish(false);
          }}
        >
          {pending ? "Đang nộp…" : "Nộp bài"}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="border-er-line bg-er-wash rounded-lg border px-3 py-2 text-sm">
          ⚠ {error}
        </p>
      ) : null}
      <ol className="grid gap-4">
        {questions.map((question) => (
          <li
            key={question.questionId}
            className="border-line rounded-lg border bg-white p-4"
            data-testid="exam-question"
          >
            <p className="mb-2 text-sm font-semibold">
              Câu {question.orderNo} ({question.point} điểm) ·{" "}
              {question.type === "SINGLE" ? "Trắc nghiệm" : "Tự luận"}
            </p>
            <p className="mb-3 text-sm whitespace-pre-line">{question.description}</p>
            {question.type === "SINGLE" ? (
              <fieldset className="grid gap-2">
                <legend className="sr-only">Chọn phương án câu {question.orderNo}</legend>
                {question.options.map((option, index) => (
                  <label key={option.id} className="flex items-start gap-2 text-sm">
                    <input
                      type="radio"
                      name={`q-${question.questionId}`}
                      defaultChecked={question.chosenOptionId === option.id}
                      onChange={() => void persist(question.questionId, { optionId: option.id })}
                      className="mt-0.5 size-4"
                    />
                    <span>
                      {String.fromCharCode(65 + index)}. {option.content}
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : (
              <textarea
                aria-label={`Bài làm câu ${question.orderNo}`}
                defaultValue={question.answerText ?? ""}
                rows={6}
                onChange={(event) => persistLater(question.questionId, event.target.value)}
                onBlur={(event) => void persist(question.questionId, { text: event.target.value })}
                className="border-line w-full rounded-lg border p-2 text-sm"
              />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
