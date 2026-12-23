import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { ExamPreviewList } from "@/components/exam-preview";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { previewExam } from "@/server/exams/queries";

export const metadata: Metadata = { title: "Xem trước đề thi" };

/** US-32: xem trước đề thi kèm đáp án đúng. */
export default async function ExamPreviewPage({ params }: PageProps<"/teacher/classes/[id]/exam/preview">) {
  const actor = await requireActor("TEACHER");
  const id = idParam((await params).id);
  if (!id) notFound();
  const preview = await previewExam(actor, id).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  return (
    <>
      <PageHeader
        title={`Xem trước: ${preview.examName ?? "Đề thi cuối kỳ"}`}
        description={`Lớp ${preview.className} · ${preview.questionCount} câu · đáp án đúng chỉ Admin và giảng viên thấy`}
        actions={
          <Link href={`/teacher/classes/${id}/exam`} className="text-brand-text text-sm font-semibold">
            ← Quay lại
          </Link>
        }
      />
      <ExamPreviewList preview={preview} />
    </>
  );
}
