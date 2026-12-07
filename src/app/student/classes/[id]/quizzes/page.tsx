import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app-shell";
import { DataTable, DataTableBody, DataTableHead, EmptyRow, Td, Th, Tr } from "@/components/data-table";
import { formatDateTime } from "@/lib/format";
import { idParam } from "@/lib/params";
import { requireActor } from "@/server/auth/session";
import { NotFoundError } from "@/server/errors";
import { studentQuizList } from "@/server/quizzes/queries";

export const metadata: Metadata = { title: "Quiz theo chương" };

/** US-42, US-44: quiz đã publish của lớp, điểm từng quiz (lần sau cùng) và điểm quá trình. */
export default async function StudentQuizzesPage({ params }: PageProps<"/student/classes/[id]/quizzes">) {
  const actor = await requireActor("STUDENT");
  const id = idParam((await params).id);
  if (!id) notFound();
  const view = await studentQuizList(actor, id).catch((error: unknown) => {
    if (error instanceof NotFoundError) notFound();
    throw error;
  });
  return (
    <>
      <nav aria-label="Đường dẫn" className="text-subtle text-xs font-semibold">
        <Link href={`/student/classes/${id}`} className="hover:underline">
          {view.courseName} · Lớp {view.className}
        </Link>{" "}
        / <span className="text-neutral-800">Quiz theo chương</span>
      </nav>
      <PageHeader title="Quiz theo chương" />
      <p className="text-lg font-bold" data-testid="process-score">
        Điểm quá trình: {view.processScore === null ? "chưa có" : `${view.processScore} / 10`}
      </p>
      <DataTable>
        <DataTableHead>
          <Th>Chương</Th>
          <Th>Quiz</Th>
          <Th>Dạng</Th>
          <Th>Lượt</Th>
          <Th>Điểm</Th>
        </DataTableHead>
        <DataTableBody>
          {view.quizzes.length === 0 ? <EmptyRow colSpan={5}>Lớp chưa có quiz nào.</EmptyRow> : null}
          {view.quizzes.map((quiz) => (
            <Tr key={quiz.quizId} data-testid="student-quiz">
              <Td label="Chương">
                {quiz.sectionOrder}. {quiz.sectionName}
              </Td>
              <Td label="Quiz">
                <Link href={`/student/quizzes/${quiz.quizId}`} className="text-brand-text font-semibold">
                  {quiz.title}
                </Link>
              </Td>
              <Td label="Dạng">
                {quiz.type === "MCQ"
                  ? `Trắc nghiệm ${quiz.timeLimit} phút`
                  : `Nộp file, hạn ${quiz.dueAt ? formatDateTime(quiz.dueAt) : "—"}`}
              </Td>
              <Td label="Lượt">
                {quiz.attemptsUsed} / {quiz.maxAttempts}
              </Td>
              <Td label="Điểm">{quiz.score === null ? "—" : `${quiz.score} / ${quiz.maxScore}`}</Td>
            </Tr>
          ))}
        </DataTableBody>
      </DataTable>
    </>
  );
}
