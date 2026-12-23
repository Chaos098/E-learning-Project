// Đo tải NFR-06: 100 học viên cùng làm một đề. Chỉ chạy trên CSDL thử, không chạy trên CSDL demo.
// Cách chạy: xem docs/nfr-review.md. Biến: DATABASE_URL (CSDL thử), LOAD_URL (ứng dụng đang chạy trên CSDL đó).
import "dotenv/config";

import { chromium } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";
import { PG_SESSION_OPTIONS } from "../src/lib/pg-options";

const BASE = process.env.LOAD_URL ?? "http://localhost:3200";
const COUNT = Number(process.env.LOAD_USERS ?? 100);
const PASSWORD = "matkhau123";

if (/\/elearning(\?|$)/.test(process.env.DATABASE_URL ?? "")) {
  throw new Error("DATABASE_URL đang trỏ vào CSDL demo. Hãy tạo CSDL thử riêng.");
}

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, options: PG_SESSION_OPTIONS }),
});

type Session = { cookie: string; answerId: number };

function cookiesOf(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

async function login(email: string): Promise<string> {
  const csrf = await fetch(`${BASE}/api/auth/csrf`);
  const { csrfToken } = (await csrf.json()) as { csrfToken: string };
  const response = await fetch(`${BASE}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: { cookie: cookiesOf(csrf) },
    body: new URLSearchParams({ csrfToken, email, password: PASSWORD }),
  });
  const cookie = cookiesOf(response);
  if (!cookie.includes("session-token"))
    throw new Error(`Không đăng nhập được ${email} (${response.status})`);
  return cookie;
}

/** Gửi mọi yêu cầu cùng lúc rồi in trung vị, p95, lớn nhất và số lỗi. */
async function measure(label: string, sessions: Session[], send: (session: Session) => Promise<Response>) {
  const started = performance.now();
  const results = await Promise.all(
    sessions.map(async (session) => {
      const from = performance.now();
      const response = await send(session);
      const body = await response.text();
      return { ms: performance.now() - from, ok: response.status === 200, body };
    }),
  );
  const times = results.map((result) => result.ms).sort((a, b) => a - b);
  const at = (ratio: number) =>
    Math.round(times[Math.min(times.length - 1, Math.floor(times.length * ratio))]!);
  console.log(
    `${label}: ${results.length} yêu cầu cùng lúc, trung vị ${at(0.5)} ms, p95 ${at(0.95)} ms, lớn nhất ${at(1)} ms, ` +
      `cả đợt ${Math.round(performance.now() - started)} ms, lỗi ${results.filter((result) => !result.ok).length}`,
  );
  return results;
}

async function main() {
  const suffix = Date.now().toString(36);
  const klass = await db.class.findFirstOrThrow({ where: { name: "DB-02" }, include: { exam: true } });
  const exam = klass.exam!;
  const questions = await db.examQuestion.findMany({
    where: { examId: exam.id },
    orderBy: { orderNo: "asc" },
    include: { question: { include: { options: true } } },
  });
  const single = questions.find((item) => item.question.type === "SINGLE")!.question;
  const hashedPwd = await hashPassword(PASSWORD);
  const emails = Array.from({ length: COUNT }, (_, index) => `load${index}-${suffix}@load.local`);
  const answers = new Map<string, number>();
  await db.$transaction(
    async (tx) => {
      for (const email of emails) {
        const user = await tx.user.create({
          data: { email, name: "Tải thử", hashedPwd, role: "STUDENT", student: { create: {} } },
        });
        await tx.enrollment.create({
          data: {
            studentId: user.id,
            originalTotal: klass.tuitionFee,
            tuition: klass.tuitionFee,
            deposit: 0,
            status: "PAID",
            details: {
              create: {
                studentId: user.id,
                classId: klass.id,
                tuitionFee: klass.tuitionFee,
                depositFee: 0,
                finalFee: klass.tuitionFee,
                status: "STUDYING",
              },
            },
          },
        });
        await tx.study.create({ data: { studentId: user.id, classId: klass.id } });
        const answer = await tx.answer.create({
          data: {
            examId: exam.id,
            studentId: user.id,
            attemptNo: 1,
            details: { create: questions.map((item) => ({ questionId: item.questionId })) },
          },
        });
        answers.set(email, answer.id);
      }
    },
    { timeout: 60_000 },
  );

  // Lấy mã Server Action thật bằng một trình duyệt: chọn một phương án rồi nộp bài của học viên đầu tiên.
  const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? "chrome" });
  const page = await browser.newPage();
  await page.goto(`${BASE}/login`);
  await page.getByLabel("Email").fill(emails[0]!);
  await page.getByLabel("Mật khẩu").fill(PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  await page.goto(`${BASE}/student/exams/${answers.get(emails[0]!)}`);
  const request = page.waitForRequest((item) => item.method() === "POST" && !!item.headers()["next-action"]);
  await page.getByRole("radio").first().check();
  const saveAction = (await request).headers()["next-action"]!;
  await browser.close();

  const sessions: Session[] = [];
  const loginStart = performance.now();
  for (let index = 0; index < COUNT; index += 10) {
    const batch = emails.slice(index, index + 10);
    const cookies = await Promise.all(batch.map(login));
    batch.forEach((email, offset) =>
      sessions.push({ cookie: cookies[offset]!, answerId: answers.get(email)! }),
    );
  }
  console.log(
    `Đăng nhập ${COUNT} học viên, 10 người một lượt: ${Math.round(performance.now() - loginStart)} ms`,
  );

  const examPage = (session: Session) => `${BASE}/student/exams/${session.answerId}`;
  await measure("Mở trang làm bài", sessions, (session) =>
    fetch(examPage(session), { headers: { cookie: session.cookie } }),
  );
  for (const round of [0, 1, 2]) {
    const option = single.options[round]!;
    const results = await measure(`Lưu câu trả lời, đợt ${round + 1}`, sessions, (session) =>
      fetch(examPage(session), {
        method: "POST",
        headers: {
          cookie: session.cookie,
          origin: BASE,
          "next-action": saveAction,
          "content-type": "text/plain;charset=UTF-8",
          accept: "text/x-component",
        },
        body: JSON.stringify([session.answerId, single.id, { optionId: option.id }]),
      }),
    );
    const refused = results.filter((result) => !result.body.includes('"ok":true')).length;
    const saved = await db.answerDetail.count({
      where: { answerId: { in: [...answers.values()] }, chosenOptionId: option.id },
    });
    console.log(`  Bị từ chối: ${refused}; đã lưu đúng trong CSDL: ${saved} / ${COUNT}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
