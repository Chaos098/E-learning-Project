import type { ExamPreview } from "@/server/exams/dto";

/** US-32: đề thi kèm đáp án đúng (dùng chung cho Admin và giảng viên). */
export function ExamPreviewList({ preview }: { preview: ExamPreview }) {
  if (preview.questions.length === 0) {
    return <p className="text-subtle text-sm">Đề chưa có câu hỏi (Admin chưa lên lịch và random đề).</p>;
  }
  return (
    <ol className="grid gap-3">
      {preview.questions.map((question) => (
        <li
          key={question.id}
          className="border-line rounded-lg border bg-white p-3 text-sm"
          data-testid="preview-question"
        >
          <p className="font-semibold">
            Câu {question.orderNo} ({preview.point} điểm) ·{" "}
            {question.type === "SINGLE" ? "Trắc nghiệm" : "Tự luận"}
          </p>
          <p className="mt-1 whitespace-pre-line">{question.description}</p>
          {question.options.length > 0 ? (
            <ul className="mt-2 grid gap-1">
              {question.options.map((option, index) => (
                <li key={option.id} className={option.isCorrect ? "text-ok font-semibold" : undefined}>
                  {String.fromCharCode(65 + index)}. {option.content}
                  {option.isCorrect ? " ✓ đáp án đúng" : ""}
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
