import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { StatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/format";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { resolveQuizFeedbackAction } from "@/server/quizzes/actions";
import { adminGetQuizFeedback } from "@/server/quizzes/queries";

import { ResolveForm } from "./resolve-form";

export const metadata: Metadata = { title: "Xử lý báo sai sót" };

/** US-50: Admin điều chỉnh điểm các bài làm bị ảnh hưởng (ghi chú), điểm quá trình được tính lại. */
export default async function QuizFeedbackDetailPage({ params }: PageProps<"/admin/quiz-feedback/[id]">) {
  const actor = await requireActor("ADMIN");
  const feedback = await adminGetQuizFeedback(actor, (await params).id).catch((error: unknown) => {
    if (error instanceof NotFoundError || (error instanceof Error && error.name === "ZodError")) notFound();
    throw error;
  });
  return (
    <>
      <PageHeader
        title={`Báo sai sót: ${feedback.quizTitle}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={feedback.status === "PENDING" ? "WAITING" : feedback.status} /> Lớp{" "}
            {feedback.className}· {feedback.teacherName} · {formatDateTime(feedback.createdAt)}
          </span>
        }
        actions={
          <Link href="/admin/quiz-feedback" className="text-brand-text text-sm font-semibold">
            ← Danh sách
          </Link>
        }
      />
      <p className="border-line rounded-lg border bg-white p-3 text-sm whitespace-pre-line">
        {feedback.content}
      </p>
      {feedback.status === "PENDING" ? (
        <ResolveForm
          action={resolveQuizFeedbackAction.bind(null, feedback.id)}
          results={feedback.results}
          maxScore={feedback.maxScore}
        />
      ) : (
        <p className="text-sm">
          Đã xử lý {feedback.resolvedAt ? formatDateTime(feedback.resolvedAt) : ""} bởi {feedback.adminName}:{" "}
          {feedback.adminNote}
        </p>
      )}
    </>
  );
}
