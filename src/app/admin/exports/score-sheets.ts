import { statusLabel } from "@/components/status-badge";
import { defineSheet, type ExcelSheet } from "@/lib/excel";
import type { ClassScores, ScoreRow } from "@/server/exports/dto";

function attemptSheet(name: string, titleHeader: string, rows: ScoreRow[]): ExcelSheet {
  return defineSheet(
    name,
    [
      { header: titleHeader, width: 28, value: (r) => r.title },
      { header: "Học viên", width: 26, value: (r) => r.studentName },
      { header: "Email", width: 30, value: (r) => r.studentEmail },
      { header: "Lần làm", type: "int", value: (r) => r.attemptNo },
      { header: "Điểm", value: (r) => r.score },
      { header: "Trạng thái", value: (r) => statusLabel(r.status) },
      { header: "Nộp lúc", type: "datetime", width: 18, value: (r) => r.submittedAt },
    ],
    rows,
  );
}

/** Các sheet điểm của một lớp (Q-71), dùng cho cả Admin và giảng viên. Chỉ xuất, không nạp lại. */
export function scoreSheets(scores: ClassScores): ExcelSheet[] {
  return [
    defineSheet(
      "Bảng điểm",
      [
        { header: "Học viên", width: 26, value: (r) => r.name },
        { header: "Email", width: 30, value: (r) => r.email },
        { header: "Trạng thái", value: (r) => statusLabel(r.status) },
        { header: "Tiến độ (%)", value: (r) => r.courseProcess },
        { header: "Điểm quá trình", value: (r) => r.middleExamPoint },
        { header: "Điểm cuối kỳ", value: (r) => r.lastExamPoint },
      ],
      scores.gradebook,
    ),
    attemptSheet("Bài thi cuối kỳ", "Đề thi", scores.exams),
    attemptSheet("Quiz", "Quiz", scores.quizzes),
  ];
}
