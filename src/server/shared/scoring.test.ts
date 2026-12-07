// Unit test thuần: điểm đề thi, hạn làm bài, trạng thái đề, random, điểm quiz (US-31, US-34, US-35, US-38, US-44).
import { describe, expect, it } from "vitest";

import {
  attemptDeadline,
  bestScore,
  examLocked,
  examPhase,
  examScore,
  gradeChoice,
  isOverdue,
  latestScore,
  pointPerQuestion,
  processScore,
  quizMaxScore,
  sample,
  SUBMIT_GRACE_MS,
} from "@/server/shared/scoring";

const at = (iso: string) => new Date(iso);

describe("BR-14, G-12: điểm đề thi thang 10 chia đều", () => {
  it("điểm mỗi câu = 10 / số câu, làm tròn 2 chữ số", () => {
    expect(pointPerQuestion(20)).toBe(0.5);
    expect(pointPerQuestion(3)).toBe(3.33);
    expect(pointPerQuestion(0)).toBe(0);
  });

  it("tổng điểm không vượt 10 dù làm tròn từng câu", () => {
    expect(examScore([3.34, 3.34, 3.34])).toBe(10);
    expect(examScore([0.5, 0.5, 0])).toBe(1);
  });

  it("US-35: đúng khi chọn đúng phương án đúng; bỏ trống là sai", () => {
    expect(gradeChoice(5, 5, 0.5)).toEqual({ isCorrect: true, pointEarned: 0.5 });
    expect(gradeChoice(4, 5, 0.5)).toEqual({ isCorrect: false, pointEarned: 0 });
    expect(gradeChoice(null, 5, 0.5)).toEqual({ isCorrect: false, pointEarned: 0 });
    expect(gradeChoice(null, null, 0.5).isCorrect).toBe(false);
  });
});

describe("US-34, G-11: hạn làm bài và trạng thái đề", () => {
  const start = at("2026-12-07T02:00:00Z");

  it("hạn = sớm hơn giữa bắt đầu + thời lượng và giờ đóng đề", () => {
    expect(attemptDeadline(start, 60, at("2026-12-07T05:00:00Z"))).toEqual(at("2026-12-07T03:00:00Z"));
    expect(attemptDeadline(start, 60, at("2026-12-07T02:30:00Z"))).toEqual(at("2026-12-07T02:30:00Z"));
    expect(attemptDeadline(start, 15, null)).toEqual(at("2026-12-07T02:15:00Z"));
  });

  it("quá hạn sau thời gian cho phép trễ", () => {
    const deadline = at("2026-12-07T03:00:00Z");
    expect(isOverdue(deadline, new Date(deadline.getTime() + SUBMIT_GRACE_MS))).toBe(false);
    expect(isOverdue(deadline, new Date(deadline.getTime() + SUBMIT_GRACE_MS + 1))).toBe(true);
  });

  it("trạng thái đề tính theo giờ server: chưa có lịch / chưa mở / đang mở / đã đóng", () => {
    const exam = {
      status: "SCHEDULED",
      openAt: at("2026-12-10T01:00:00Z"),
      closeAt: at("2026-12-10T03:00:00Z"),
    };
    expect(examPhase({ ...exam, status: "DISABLED" }, at("2026-12-10T02:00:00Z"))).toBe("UNSCHEDULED");
    expect(examPhase(exam, at("2026-12-10T00:59:59Z"))).toBe("UPCOMING");
    expect(examPhase(exam, at("2026-12-10T01:00:00Z"))).toBe("OPEN");
    expect(examPhase(exam, at("2026-12-10T03:00:00Z"))).toBe("CLOSED");
    expect(examPhase({ ...exam, status: "CLOSED" }, at("2026-12-10T02:00:00Z"))).toBe("CLOSED");
  });

  it("US-31: khoá lịch và đề khi đã mở, đã có bài làm hoặc đã công bố", () => {
    const exam = { status: "SCHEDULED", openAt: at("2026-12-10T01:00:00Z"), answersPublishedAt: null };
    expect(examLocked(exam, 0, at("2026-12-10T00:00:00Z"))).toBe(false);
    expect(examLocked(exam, 0, at("2026-12-10T01:00:00Z"))).toBe(true);
    expect(examLocked(exam, 1, at("2026-12-10T00:00:00Z"))).toBe(true);
    expect(examLocked({ ...exam, status: "DISABLED", openAt: null }, 0, at("2026-12-10T05:00:00Z"))).toBe(
      false,
    );
  });
});

describe("BR-13: random câu hỏi", () => {
  it("lấy đúng số câu, không trùng, chỉ trong tập nguồn", () => {
    const ids = Array.from({ length: 30 }, (_, i) => i + 1);
    for (let run = 0; run < 50; run += 1) {
      const picked = sample(ids, 20, (max) => Math.floor(Math.random() * max));
      expect(picked).toHaveLength(20);
      expect(new Set(picked).size).toBe(20);
      expect(picked.every((id) => ids.includes(id))).toBe(true);
    }
  });

  it("không làm đổi mảng nguồn; xin nhiều hơn số có thì trả hết", () => {
    const ids = [1, 2, 3];
    expect(sample(ids, 5, () => 0).sort()).toEqual([1, 2, 3]);
    expect(ids).toEqual([1, 2, 3]);
  });
});

describe("US-38, US-44: điểm cuối kỳ, điểm quiz, điểm quá trình", () => {
  it("điểm cuối kỳ là lần cao nhất", () => {
    expect(bestScore([4, 7.5, null])).toBe(7.5);
    expect(bestScore([null])).toBeNull();
  });

  it("điểm quiz là lần làm sau cùng đã có điểm", () => {
    expect(
      latestScore([
        { attemptNo: 1, score: 9 },
        { attemptNo: 2, score: 6 },
      ]),
    ).toBe(6);
    expect(
      latestScore([
        { attemptNo: 1, score: 9 },
        { attemptNo: 2, score: null },
      ]),
    ).toBe(9);
    expect(latestScore([])).toBeNull();
  });

  it("G-12: điểm quá trình = trung bình các quiz đã có điểm, quy về thang 10", () => {
    expect(
      processScore([
        { score: 3, max: 4 },
        { score: 8, max: 10 },
        { score: null, max: 10 },
      ]),
    ).toBe(7.75);
    expect(processScore([{ score: null, max: 10 }])).toBeNull();
  });

  it("điểm tối đa quiz: trắc nghiệm = tổng điểm câu, nộp file = 10", () => {
    expect(quizMaxScore({ type: "MCQ", questions: [{ point: 1.5 }, { point: 2.5 }] })).toBe(4);
    expect(quizMaxScore({ type: "FILE", questions: [] })).toBe(10);
  });
});
