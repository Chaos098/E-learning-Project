import { execSync } from "node:child_process";

import { type Browser, expect, type Page, test } from "@playwright/test";

import { ACCOUNTS, dateTimeFromNow, loginAs, uniqueSuffix } from "./helpers";

type Fixture = {
  courseId: number;
  courseName: string;
  classId: number;
  className: string;
  paidEmail: string;
  depositedEmail: string;
};

/** Lớp E2E đã khai giảng (giao diện không mở được vì BR-35) kèm 1 học viên trả đủ, 1 học viên mới cọc. */
function fixture(): Fixture {
  const output = execSync(`npx tsx scripts/e2e-fixture.ts ${uniqueSuffix()}`, { encoding: "utf8" });
  return JSON.parse(output.trim().split("\n").pop()!) as Fixture;
}

/** Dời giờ mở / đóng đề về "vừa xong" thay cho việc chờ nhiều phút. */
function shiftExamTime(classId: number, edge: "open" | "close") {
  execSync(`npx tsx scripts/e2e-exam-time.ts ${classId} ${edge}`);
}

async function as(browser: Browser, email: string, home: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.on("dialog", (dialog) => void dialog.accept());
  await loginAs(page, email, home);
  return page;
}

async function addQuestion(page: Page, type: "SINGLE" | "ESSAY", text: string) {
  const form = page.getByRole("form", { name: "Soạn câu hỏi" });
  await form.getByLabel("Loại câu hỏi").selectOption(type);
  await form.getByLabel("Nội dung câu hỏi").fill(text);
  if (type === "SINGLE") {
    await form.getByRole("textbox", { name: "Phương án 1", exact: true }).fill("Sai");
    await form.getByRole("textbox", { name: "Phương án 2", exact: true }).fill("Đúng");
    await form.getByRole("radio", { name: "Phương án 2 là đáp án đúng" }).check();
  }
  await form.getByRole("button", { name: "Thêm câu hỏi" }).click();
  await expect(page.getByTestId("question-item").filter({ hasText: text })).toBeVisible();
}

test("AT-06 (US-26 → US-38): soạn câu hỏi, lên lịch và random đề, học viên trả đủ làm bài, mới cọc bị chặn, chấm tự luận, công bố", async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const data = fixture();

  // Giảng viên soạn 3 câu trắc nghiệm và 1 câu tự luận cho môn.
  const teacher = await as(browser, ACCOUNTS.teacher, "/teacher");
  await teacher.goto(`/teacher/questions?course=${data.courseId}`);
  for (let i = 1; i <= 3; i += 1)
    await addQuestion(teacher, "SINGLE", `Câu trắc nghiệm ${i} của ${data.className}`);
  await addQuestion(teacher, "ESSAY", `Câu tự luận của ${data.className}`);

  // Admin lên lịch thi: mở sau 10 phút, đóng sau 20 phút, làm 1 phút; random 3 + 1 câu.
  const admin = await as(browser, ACCOUNTS.admin, "/admin");
  await admin.goto(`/admin/classes/${data.classId}`);
  const schedule = admin.getByRole("form", { name: "Lên lịch thi" });
  await schedule.getByLabel("Giờ mở đề").fill(dateTimeFromNow(10));
  await schedule.getByLabel("Giờ đóng đề").fill(dateTimeFromNow(20));
  await schedule.getByLabel("Thời gian làm bài (phút)").fill("1");
  await schedule.getByLabel("Số lần làm").fill("1");
  await schedule.getByLabel("Số câu trắc nghiệm").fill("3");
  await schedule.getByLabel("Số câu tự luận").fill("1");
  await schedule.getByRole("button", { name: "Lên lịch và random đề" }).click();
  await expect(admin.getByText("Đã lên lịch thi và tạo đề.")).toBeVisible();
  await expect(admin.getByTestId("exam-question-count")).toContainText("3 trắc nghiệm + 1 tự luận");

  // Học viên mới cọc không được vào thi (BR-10).
  const deposited = await as(browser, data.depositedEmail, "/student");
  await deposited.goto(`/student/classes/${data.classId}/exam`);
  await expect(deposited.getByTestId("exam-block")).toContainText("trả đủ học phí");

  // Học viên trả đủ thấy đề chưa mở; tới giờ mở đề thì làm bài.
  const student = await as(browser, data.paidEmail, "/student");
  await student.goto(`/student/classes/${data.classId}/exam`);
  await expect(student.getByTestId("exam-label")).toContainText("Chưa mở");
  await expect(student.getByRole("button", { name: "Bắt đầu làm bài" })).toHaveCount(0);
  shiftExamTime(data.classId, "open");
  await student.reload();
  await student.getByRole("button", { name: "Bắt đầu làm bài" }).click();
  await expect(student).toHaveURL(/\/student\/exams\/\d+$/);
  const questions = student.getByTestId("exam-question");
  await expect(questions).toHaveCount(4);
  for (let i = 0; i < 4; i += 1) {
    const question = questions.nth(i);
    if ((await question.getByRole("radio").count()) > 0) {
      await question.getByText("Đúng").click();
    } else {
      await question.getByRole("textbox").fill("Bài làm tự luận của học viên");
      await question.getByRole("textbox").blur();
    }
    await expect(student.getByTestId("save-status")).toHaveText("Đã lưu");
  }
  await student.getByRole("button", { name: "Nộp bài" }).click();
  await expect(student.getByTestId("exam-submitted")).toBeVisible();
  // BR-16: chưa công bố thì chưa thấy điểm.
  await student.goto(`/student/classes/${data.classId}/exam`);
  await expect(student.getByTestId("exam-attempt")).toContainText("Chưa công bố");

  // Giảng viên chấm câu tự luận: 3 câu trắc nghiệm đúng 3 × 2,5 + tự luận 2 = 9,5.
  await teacher.goto(`/teacher/classes/${data.classId}/exam`);
  const row = teacher.getByTestId("exam-answer").filter({ hasText: data.paidEmail });
  await expect(row).toContainText("Chờ chấm");
  await row.getByRole("link", { name: "Chấm bài" }).click();
  await teacher.getByLabel(/^Điểm câu/).fill("2");
  await teacher.getByLabel(/^Nhận xét câu/).fill("Bài làm tốt");
  await teacher.getByRole("button", { name: "Lưu điểm" }).click();
  await expect(teacher).toHaveURL(`/teacher/classes/${data.classId}/exam`);
  await expect(row).toContainText("Đã chấm");
  await expect(row).toContainText("9.5");

  // Đề chưa đóng thì chưa công bố được; đóng rồi mới công bố.
  await expect(teacher.getByRole("button", { name: "Công bố đáp án và điểm" })).toHaveCount(0);
  shiftExamTime(data.classId, "close");
  await teacher.reload();
  await teacher.getByRole("button", { name: "Công bố đáp án và điểm" }).click();
  await expect(teacher.getByTestId("publish-block")).toContainText("Đã công bố");

  await student.reload();
  await expect(student.getByTestId("exam-final-score")).toHaveText("Điểm cuối kỳ: 9.5 / 10");
  await expect(student.getByTestId("exam-label")).toContainText("Đã có điểm");
  await student.getByRole("link", { name: "Xem bài" }).click();
  await expect(student.getByTestId("result-question").first()).toBeVisible();
  await expect(student.getByText("✓ đáp án đúng").first()).toBeVisible();
});

test("AT-07 (US-41 → US-44): quiz trắc nghiệm làm 2 lần lấy điểm lần sau cùng, khoá khi có bài làm; quiz nộp file được chấm; điểm quá trình", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const data = fixture();
  const teacher = await as(browser, ACCOUNTS.teacher, "/teacher");

  // Quiz trắc nghiệm chương 1: 2 câu × 2 điểm.
  await teacher.goto(`/teacher/classes/${data.classId}/quizzes`);
  const create = teacher.getByRole("form", { name: "Thông tin quiz" });
  await create.getByLabel("Chương").selectOption({ label: "Chương 1: Chương 1" });
  await create.getByLabel("Tiêu đề quiz").fill("Quiz trắc nghiệm chương 1");
  await create.getByLabel("Dạng quiz").selectOption("MCQ");
  await create.getByLabel("Thời gian mỗi lần làm (phút)").fill("5");
  await create.getByRole("button", { name: "Tạo quiz" }).click();
  await expect(teacher).toHaveURL(/\/quizzes\/\d+$/);
  const mcqUrl = teacher.url();
  const questionForm = teacher.getByRole("form", { name: "Thêm câu hỏi quiz" });
  for (const text of ["Câu quiz 1", "Câu quiz 2"]) {
    await questionForm.getByLabel("Nội dung câu hỏi").fill(text);
    await questionForm.getByLabel("Điểm của câu").fill("2");
    await questionForm.getByRole("textbox", { name: "Phương án 1", exact: true }).fill("Đúng");
    await questionForm.getByRole("textbox", { name: "Phương án 2", exact: true }).fill("Sai");
    await questionForm.getByRole("radio", { name: "Phương án 1 là đáp án đúng" }).check();
    await questionForm.getByRole("button", { name: "Thêm câu hỏi" }).click();
    await expect(teacher.getByTestId("quiz-question").filter({ hasText: text })).toBeVisible();
  }
  await teacher.getByRole("button", { name: "Publish quiz" }).click();
  await expect(teacher.getByRole("button", { name: "Publish quiz" })).toHaveCount(0);

  // Quiz nộp file chương 2, hạn nộp ngày mai.
  await teacher.goto(`/teacher/classes/${data.classId}/quizzes`);
  await create.getByLabel("Chương").selectOption({ label: "Chương 2: Chương 2" });
  await create.getByLabel("Tiêu đề quiz").fill("Bài tập nộp file chương 2");
  await create.getByLabel("Dạng quiz").selectOption("FILE");
  await create.getByLabel("Mô tả đề").fill("Viết chương trình in ra tổng 1 + 2.");
  await create.getByLabel("Hạn nộp").fill(dateTimeFromNow(24 * 60));
  await create.getByRole("button", { name: "Tạo quiz" }).click();
  await expect(teacher).toHaveURL(/\/quizzes\/\d+$/);
  const fileUrl = teacher.url();
  await teacher.getByRole("button", { name: "Publish quiz" }).click();
  await expect(teacher.getByRole("button", { name: "Publish quiz" })).toHaveCount(0);

  // Học viên mới cọc vẫn làm được quiz (BR-10). Lần 1 đúng hết, lần 2 sai hết → điểm là 0 (lần sau cùng).
  const student = await as(browser, data.depositedEmail, "/student");
  await student.goto(`/student/classes/${data.classId}/quizzes`);
  await student.getByRole("link", { name: "Quiz trắc nghiệm chương 1" }).click();
  for (const [label, answer, expected] of [
    ["Bắt đầu làm quiz", "Đúng", "4 / 4"],
    ["Làm lại lần 2", "Sai", "0 / 4"],
  ] as const) {
    await student.getByRole("button", { name: label }).click();
    await expect(student).toHaveURL(/\/student\/quiz-attempts\/\d+$/);
    const items = student.getByTestId("exam-question");
    await expect(items).toHaveCount(2);
    for (let i = 0; i < 2; i += 1) {
      await items.nth(i).getByText(answer, { exact: false }).click();
      await expect(student.getByTestId("save-status")).toHaveText("Đã lưu");
    }
    await student.getByRole("button", { name: "Nộp bài" }).click();
    await expect(student).toHaveURL(/\/student\/quizzes\/\d+$/);
    await expect(student.getByTestId("quiz-attempt").last()).toContainText(expected);
  }
  await expect(student.getByTestId("quiz-block")).toContainText("đủ 2 lần");

  // BR-23: quiz đã có bài làm thì khoá.
  await teacher.goto(mcqUrl);
  await expect(teacher.getByTestId("quiz-locked")).toBeVisible();
  await expect(teacher.getByRole("form", { name: "Thêm câu hỏi quiz" })).toHaveCount(0);

  // Nộp file, giảng viên chấm 8 / 10.
  await student.goto(`/student/classes/${data.classId}/quizzes`);
  await student.getByRole("link", { name: "Bài tập nộp file chương 2" }).click();
  await student.getByLabel("File bài làm").setInputFiles({
    name: "bai-lam.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4 bai lam E2E"),
  });
  await student.getByRole("button", { name: "Nộp bài" }).click();
  await expect(student.getByText("Đã nộp bài.")).toBeVisible();
  await teacher.goto(fileUrl);
  const result = teacher.getByTestId("quiz-result").first();
  await result.getByLabel(/^Điểm /).fill("8");
  await result.getByLabel(/^Nhận xét /).fill("Đúng yêu cầu");
  await result.getByRole("button", { name: "Lưu điểm" }).click();
  await expect(result.getByText("Đã chấm bài.")).toBeVisible();

  // Điểm quá trình = trung bình (0 / 4 → 0; 8 / 10 → 8) = 4.
  await student.goto(`/student/classes/${data.classId}/quizzes`);
  await expect(student.getByTestId("process-score")).toHaveText("Điểm quá trình: 4 / 10");
});
