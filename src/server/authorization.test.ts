// @vitest-environment node
// US-03, BR-20, NFR-13: mọi hàm của lớp nghiệp vụ nhận `actor` phải tự kiểm tra quyền ở server,
// trước khi đọc dữ liệu đầu vào hay chạm CSDL. Không cần CSDL: hàm đúng phải ném ForbiddenError ngay dòng đầu.
import { readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import * as accountsQueries from "@/server/accounts/queries";
import * as accountsService from "@/server/accounts/service";
import type { Actor } from "@/server/auth/roles";
import * as authService from "@/server/auth/service";
import * as classesQueries from "@/server/classes/queries";
import * as classesService from "@/server/classes/service";
import * as coursesQueries from "@/server/courses/queries";
import * as coursesService from "@/server/courses/service";
import * as enrollmentsQueries from "@/server/enrollments/queries";
import * as enrollmentsService from "@/server/enrollments/service";
import * as learningQueries from "@/server/learning/queries";
import * as learningService from "@/server/learning/service";
import * as promotionsQueries from "@/server/promotions/queries";
import * as promotionsService from "@/server/promotions/service";
import * as questionsQueries from "@/server/questions/queries";
import * as questionsService from "@/server/questions/service";
import * as quizzesQueries from "@/server/quizzes/queries";
import * as quizzesService from "@/server/quizzes/service";
import * as reportsQueries from "@/server/reports/queries";
import * as requestsQueries from "@/server/requests/queries";
import * as requestsService from "@/server/requests/service";
import * as salaryQueries from "@/server/salary/queries";
import * as salaryService from "@/server/salary/service";
import { ForbiddenError } from "@/server/errors";
import * as examsQueries from "@/server/exams/queries";
import * as examsService from "@/server/exams/service";
import * as expensesQueries from "@/server/expenses/queries";
import * as expensesService from "@/server/expenses/service";
import * as exportsQueries from "@/server/exports/queries";
import * as importsQueries from "@/server/imports/queries";
import * as importsService from "@/server/imports/service";
import { USER_ROLES, type UserRole } from "@/server/shared/enums";
import * as systemService from "@/server/system/service";
import * as vouchersQueries from "@/server/vouchers/queries";
import * as vouchersService from "@/server/vouchers/service";

const MODULES: Record<string, Record<string, unknown>> = {
  "accounts/queries": accountsQueries,
  "accounts/service": accountsService,
  "auth/service": authService,
  "classes/queries": classesQueries,
  "classes/service": classesService,
  "courses/queries": coursesQueries,
  "courses/service": coursesService,
  "enrollments/queries": enrollmentsQueries,
  "enrollments/service": enrollmentsService,
  "learning/queries": learningQueries,
  "learning/service": learningService,
  "promotions/queries": promotionsQueries,
  "promotions/service": promotionsService,
  "system/service": systemService,
  "exams/queries": examsQueries,
  "exams/service": examsService,
  "expenses/queries": expensesQueries,
  "expenses/service": expensesService,
  "exports/queries": exportsQueries,
  "imports/queries": importsQueries,
  "imports/service": importsService,
  "questions/queries": questionsQueries,
  "questions/service": questionsService,
  "quizzes/queries": quizzesQueries,
  "quizzes/service": quizzesService,
  "reports/queries": reportsQueries,
  "requests/queries": requestsQueries,
  "requests/service": requestsService,
  "salary/queries": salaryQueries,
  "salary/service": salaryService,
  "vouchers/queries": vouchersQueries,
  "vouchers/service": vouchersService,
};

/** Hàm cần đăng nhập đúng vai trò. */
const GUARDED: Record<string, UserRole[]> = {
  "accounts/queries.listUsers": ["ADMIN"],
  "accounts/service.createTeacher": ["ADMIN"],
  "accounts/service.createAdmin": ["ADMIN"],
  "accounts/service.updateSalaryCoefficient": ["ADMIN"],
  "accounts/service.setUserStatus": ["ADMIN"],
  "classes/queries.adminListClasses": ["ADMIN"],
  "classes/queries.adminGetClass": ["ADMIN"],
  "classes/queries.listActiveTeachers": ["ADMIN"],
  "classes/queries.listCoursesForNewClass": ["ADMIN"],
  "classes/queries.adminOverview": ["ADMIN"],
  "classes/queries.teacherListClasses": ["TEACHER"],
  "classes/queries.teacherGetClass": ["TEACHER"],
  "classes/service.openClass": ["ADMIN"],
  "classes/service.updateClass": ["ADMIN"],
  "classes/service.changeTeacher": ["ADMIN"],
  "courses/queries.adminListCourses": ["ADMIN"],
  "courses/queries.adminGetCourse": ["ADMIN"],
  "courses/queries.adminGetLesson": ["ADMIN"],
  "courses/service.createCourse": ["ADMIN"],
  "courses/service.updateCourse": ["ADMIN"],
  "courses/service.createSection": ["ADMIN"],
  "courses/service.updateSection": ["ADMIN"],
  "courses/service.deleteSection": ["ADMIN"],
  "courses/service.moveSection": ["ADMIN"],
  "courses/service.createLesson": ["ADMIN"],
  "courses/service.updateLesson": ["ADMIN"],
  "courses/service.deleteLesson": ["ADMIN"],
  "courses/service.moveLesson": ["ADMIN"],
  "enrollments/queries.getCartPreview": ["STUDENT"],
  "enrollments/queries.studentListOrders": ["STUDENT"],
  "enrollments/queries.studentGetOrder": ["STUDENT"],
  "enrollments/queries.studentDebtNotices": ["STUDENT"],
  "enrollments/service.createEnrollment": ["STUDENT"],
  "enrollments/service.paySimulated": ["STUDENT"],
  "enrollments/service.cancelEnrollment": ["STUDENT"],
  "learning/queries.studentMyCourses": ["STUDENT"],
  "learning/queries.studentClassContent": ["STUDENT"],
  "learning/queries.studentGetLesson": ["STUDENT"],
  "learning/service.completeLesson": ["STUDENT"],
  "promotions/queries.adminListPromotions": ["ADMIN"],
  "promotions/queries.adminGetPromotion": ["ADMIN"],
  "promotions/queries.listPromotionCourseOptions": ["ADMIN"],
  "promotions/service.createPromotion": ["ADMIN"],
  "promotions/service.updatePromotion": ["ADMIN"],
  "promotions/service.publishPromotion": ["ADMIN"],
  "promotions/service.endPromotionEarly": ["ADMIN"],
  "promotions/service.cancelPromotion": ["ADMIN"],
  "promotions/service.deletePromotion": ["ADMIN"],
  "courses/service.archiveCourse": ["ADMIN"],
  "accounts/service.createStudent": ["ADMIN"],
  "accounts/service.renameUser": ["ADMIN"],
  "expenses/service.updateExpense": ["ADMIN"],
  "imports/queries.adminListImports": ["ADMIN"],
  "imports/queries.adminGetImport": ["ADMIN"],
  "imports/queries.importTemplate": ["ADMIN"],
  "imports/service.previewImport": ["ADMIN"],
  "imports/service.applyImport": ["ADMIN"],
  "questions/service.createQuestion": ["TEACHER"],
  "questions/service.updateQuestion": ["TEACHER"],
  "questions/service.setQuestionStatus": ["TEACHER"],
  "questions/service.adminCreateQuestion": ["ADMIN"],
  "questions/service.adminUpdateQuestion": ["ADMIN"],
  "questions/service.adminSetQuestionStatus": ["ADMIN"],
  "questions/queries.teacherQuestionCourses": ["TEACHER"],
  "questions/queries.teacherListQuestions": ["TEACHER"],
  "questions/queries.teacherGetQuestion": ["TEACHER"],
  "exams/service.scheduleExam": ["ADMIN"],
  "exams/service.startAttempt": ["STUDENT"],
  "exams/service.saveAnswer": ["STUDENT"],
  "exams/service.submitAttempt": ["STUDENT"],
  "exams/service.gradeEssays": ["TEACHER"],
  "exams/service.publishResults": ["TEACHER"],
  "exams/queries.adminExamView": ["ADMIN"],
  "exams/queries.studentExamView": ["STUDENT"],
  "exams/queries.studentGetAttempt": ["STUDENT"],
  "exams/queries.teacherExamView": ["TEACHER"],
  "exams/queries.teacherGetAnswer": ["TEACHER"],
  "requests/service.requestDecline": ["TEACHER"],
  "requests/service.reviewDecline": ["ADMIN"],
  "requests/queries.adminDeclineRequests": ["ADMIN"],
  "requests/queries.teacherDeclineRequests": ["TEACHER"],
  "quizzes/service.reportQuizIssue": ["TEACHER"],
  "quizzes/service.resolveQuizFeedback": ["ADMIN"],
  "quizzes/queries.teacherQuizFeedbacks": ["TEACHER"],
  "quizzes/queries.adminQuizFeedbacks": ["ADMIN"],
  "quizzes/queries.adminGetQuizFeedback": ["ADMIN"],
  "exams/queries.previewExam": ["ADMIN", "TEACHER"],
  "classes/queries.teacherGradebook": ["TEACHER"],
  "classes/queries.teacherOverview": ["TEACHER"],
  "reports/queries.adminListPayments": ["ADMIN"],
  "accounts/service.updateMyName": ["ADMIN", "TEACHER", "STUDENT"],
  "accounts/service.changeMyPassword": ["ADMIN", "TEACHER", "STUDENT"],
  "accounts/queries.myProfile": ["ADMIN", "TEACHER", "STUDENT"],
  "salary/service.setClassSchedule": ["ADMIN"],
  "salary/service.setSessionCancelled": ["ADMIN"],
  "salary/service.adjustAttendance": ["ADMIN"],
  "salary/service.createSalaryConfig": ["ADMIN"],
  "salary/service.calculateSalaries": ["ADMIN"],
  "salary/service.advanceSalary": ["ADMIN"],
  "salary/service.checkIn": ["TEACHER"],
  "salary/service.checkOut": ["TEACHER"],
  "salary/queries.adminClassSchedule": ["ADMIN"],
  "salary/queries.adminSalaryOverview": ["ADMIN"],
  "salary/queries.teacherSessions": ["TEACHER"],
  "salary/queries.teacherSalaries": ["TEACHER"],
  "quizzes/service.createQuiz": ["TEACHER"],
  "quizzes/service.updateQuiz": ["TEACHER"],
  "quizzes/service.addQuizQuestion": ["TEACHER"],
  "quizzes/service.deleteQuizQuestion": ["TEACHER"],
  "quizzes/service.publishQuiz": ["TEACHER"],
  "quizzes/service.gradeQuizFile": ["TEACHER"],
  "quizzes/service.startQuiz": ["STUDENT"],
  "quizzes/service.saveQuizAnswer": ["STUDENT"],
  "quizzes/service.submitQuiz": ["STUDENT"],
  "quizzes/service.submitQuizFile": ["STUDENT"],
  "quizzes/queries.teacherQuizOverview": ["TEACHER"],
  "quizzes/queries.teacherGetQuiz": ["TEACHER"],
  "quizzes/queries.studentQuizList": ["STUDENT"],
  "quizzes/queries.studentGetQuiz": ["STUDENT"],
  "quizzes/queries.studentGetQuizAttempt": ["STUDENT"],
  "expenses/queries.adminListExpenses": ["ADMIN"],
  "expenses/service.createExpense": ["ADMIN"],
  "expenses/service.voidExpense": ["ADMIN"],
  "exports/queries.exportUsers": ["ADMIN"],
  "exports/queries.exportCourses": ["ADMIN"],
  "exports/queries.exportClasses": ["ADMIN"],
  "exports/queries.exportPromotions": ["ADMIN"],
  "exports/queries.exportVouchers": ["ADMIN"],
  "exports/queries.exportExpenses": ["ADMIN"],
  "exports/queries.exportPayments": ["ADMIN"],
  "exports/queries.exportVoucherGrants": ["ADMIN"],
  "exports/queries.exportQuestions": ["ADMIN"],
  "exports/queries.exportSalaries": ["ADMIN"],
  "exports/queries.exportClassScores": ["ADMIN", "TEACHER"],
  "reports/queries.financeReport": ["ADMIN"],
  "reports/queries.courseReport": ["ADMIN"],
  "vouchers/queries.adminListVouchers": ["ADMIN"],
  "vouchers/queries.adminGetVoucher": ["ADMIN"],
  "vouchers/queries.listGrantableStudents": ["ADMIN"],
  "vouchers/queries.studentWallet": ["STUDENT"],
  "vouchers/queries.studentUsableVouchers": ["STUDENT"],
  "vouchers/service.createVoucher": ["ADMIN"],
  "vouchers/service.cancelVoucher": ["ADMIN"],
  "vouchers/service.grantVoucher": ["ADMIN"],
};

/** Hàm công khai hoặc tự quyết định quyền theo cách riêng (có test riêng bên dưới hoặc ở file test của phân hệ). */
const PUBLIC: Record<string, string> = {
  "accounts/service.registerStudent": "US-01: khách tự đăng ký",
  "auth/service.roleOfEmail": "US-02: chọn trang chủ theo vai trò ngay sau khi đăng nhập thành công",
  "auth/service.authenticate": "US-02: kiểm tra email + mật khẩu khi đăng nhập",
  "auth/service.loadActiveActor": "đọc lại người dùng của phiên đăng nhập",
  "classes/service.earliestStartDate": "hàm thuần của BR-35",
  "classes/service.isClassEditable": "hàm thuần của US-12",
  "classes/service.isTeacherChangeable": "hàm thuần của FR-3.2",
  "courses/queries.listPublishedCourses": "US-10: danh mục công khai",
  "courses/queries.getPublishedCourseDetail": "US-11: chi tiết môn công khai",
  "courses/queries.canDownloadLessonAttachment": "FR-2.4: tự kiểm tra vai trò, trả về true/false",
  "courses/service.downloadLessonAttachment":
    "FR-2.4: tự kiểm tra quyền, trả về trạng thái cho Route Handler",
  "system/service.checkDatabase": "kiểm tra sức khoẻ hệ thống",
  "classes/queries.publicUpcomingClasses": "trang chủ công khai: lớp sắp khai giảng",
  "classes/queries.publicStats": "trang chủ công khai: số liệu tổng",
  "enrollments/queries.simulatedPaymentEnabled": "Q-89: chỉ đọc biến môi trường",
  "exams/service.finalizeOverdueAttempts": "G-11: hệ thống tự nộp bài quá hạn khi có người mở trang",
  "quizzes/service.finalizeOverdueQuiz": "G-11: hệ thống tự nộp quiz quá giờ khi có người mở trang",
  "quizzes/service.downloadQuizAttachment": "NFR-05: tự kiểm tra quyền, trả về trạng thái cho Route Handler",
  "quizzes/service.downloadQuizSubmission": "NFR-05: tự kiểm tra quyền, trả về trạng thái cho Route Handler",
  "enrollments/service.settleClasses": "US-16, G-5: hệ thống tự chốt sĩ số, không có người thao tác",
  "promotions/queries.runningPromotionsFor": "US-52: giá khuyến mãi hiện công khai",
};

function exportedFunctions(): Map<string, (...args: unknown[]) => unknown> {
  const result = new Map<string, (...args: unknown[]) => unknown>();
  for (const [moduleName, exports] of Object.entries(MODULES)) {
    for (const [name, value] of Object.entries(exports)) {
      if (typeof value === "function")
        result.set(`${moduleName}.${name}`, value as (...args: unknown[]) => unknown);
    }
  }
  return result;
}

function actorWithRole(role: UserRole): Actor {
  return { id: -1, role, name: `Người thử ${role}`, email: `${role.toLowerCase()}@invalid.test` };
}

function businessModulesOnDisk(dir = "src/server"): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(path.join(process.cwd(), dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...businessModulesOnDisk(rel));
    else if (/^(service|queries)\.ts$/.test(entry.name))
      out.push(rel.replace(/^src\/server\//, "").replace(/\.ts$/, ""));
  }
  return out;
}

describe("US-03, BR-20: kiểm tra quyền ở lớp nghiệp vụ", () => {
  it("test này bao phủ mọi file service.ts / queries.ts trong src/server", () => {
    expect(Object.keys(MODULES).sort()).toEqual(businessModulesOnDisk().sort());
  });

  it("mọi hàm nghiệp vụ đều được phân loại: cần vai trò, hay công khai có lý do", () => {
    const unclassified = [...exportedFunctions().keys()].filter(
      (key) => !(key in GUARDED) && !(key in PUBLIC),
    );
    expect(unclassified, "Thêm hàm mới vào GUARDED (kèm vai trò) hoặc PUBLIC (kèm lý do)").toEqual([]);
    const stale = [...Object.keys(GUARDED), ...Object.keys(PUBLIC)].filter(
      (key) => !exportedFunctions().has(key),
    );
    expect(stale).toEqual([]);
  });

  for (const [key, allowed] of Object.entries(GUARDED)) {
    const denied = USER_ROLES.filter((role) => !allowed.includes(role));
    it(`${key}: chưa đăng nhập hoặc vai trò ${denied.join(", ")} bị từ chối trước khi đọc dữ liệu`, async () => {
      const fn = exportedFunctions().get(key)!;
      // Không truyền dữ liệu đầu vào: nếu hàm kiểm tra dữ liệu / CSDL trước khi kiểm tra quyền thì lỗi sẽ khác ForbiddenError.
      await expect(Promise.resolve().then(() => fn(null))).rejects.toBeInstanceOf(ForbiddenError);
      for (const role of denied) {
        await expect(Promise.resolve().then(() => fn(actorWithRole(role)))).rejects.toBeInstanceOf(
          ForbiddenError,
        );
      }
    });
  }

  it("FR-2.4: khách và học viên (chưa có bảng study) không tải được file bài học", async () => {
    expect(await coursesQueries.canDownloadLessonAttachment(null, 1)).toBe(false);
    expect(await coursesQueries.canDownloadLessonAttachment(actorWithRole("STUDENT"), 1)).toBe(false);
    expect(await coursesService.downloadLessonAttachment(null, 1)).toEqual({ status: "unauthenticated" });
    expect(await coursesService.downloadLessonAttachment(actorWithRole("STUDENT"), 1)).toEqual({
      status: "forbidden",
    });
  });
});
