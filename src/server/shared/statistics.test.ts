// Unit test thuần cho số liệu thống kê (US-60, US-61, G-9, Q-66).
import { describe, expect, it } from "vitest";

import {
  aggregateCourseStats,
  buildFinanceTable,
  changeRatio,
  type MonthAmounts,
  monthKey,
  quarterLabel,
  type StatClass,
  type StatDetail,
  vnMonthStart,
  vnNow,
} from "@/server/shared/statistics";

const month = (partial: Partial<MonthAmounts>): MonthAmounts => ({
  newIncome: 0,
  oldIncome: 0,
  refunds: 0,
  salary: 0,
  expenses: 0,
  ...partial,
});

describe("Giờ Việt Nam (BR-25)", () => {
  it("đầu tháng theo giờ VN là 17:00 UTC ngày cuối tháng trước", () => {
    expect(vnMonthStart(2026, 12).toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(vnMonthStart(2026, 13).toISOString()).toBe("2026-12-31T17:00:00.000Z");
  });

  it("23:30 UTC ngày 31/12 đã là tháng 1 năm sau ở VN", () => {
    expect(vnNow(new Date("2026-12-31T23:30:00Z"))).toEqual({ year: 2027, month: 1, quarter: 1 });
  });

  it("nhãn quý và khoá tháng", () => {
    expect(quarterLabel(2026, 4)).toBe("Quý IV/2026");
    expect(monthKey(2026, 3)).toBe("2026-03");
  });
});

describe("US-60, G-9: bảng thu chi", () => {
  it("thu thuần = thu đơn mới + thu đơn tháng trước − hoàn tiền; lợi nhuận = thu thuần − lương − chi khác", () => {
    const amounts = new Map([
      [
        monthKey(2026, 10),
        month({ newIncome: 5_000_000, oldIncome: 1_000_000, refunds: 500_000, expenses: 2_000_000 }),
      ],
    ]);
    const table = buildFinanceTable(amounts, "quarter", 2026, 4);
    const october = table.months[0]!;
    expect(october).toMatchObject({
      label: "Tháng 10/2026",
      newIncome: 5_000_000,
      oldIncome: 1_000_000,
      refunds: -500_000,
      netIncome: 5_500_000,
      totalExpense: 2_000_000,
      profit: 3_500_000,
    });
  });

  it("hoàn tiền bằng 0 thì ghi 0, không ghi −0", () => {
    const table = buildFinanceTable(new Map(), "quarter", 2026, 4);
    expect(Object.is(table.months[0]!.refunds, -0)).toBe(false);
  });

  it("theo quý: 3 tháng của quý và dòng tổng so với quý trước", () => {
    const amounts = new Map([
      [monthKey(2026, 9), month({ newIncome: 1_000_000 })],
      [monthKey(2026, 10), month({ newIncome: 1_000_000 })],
      [monthKey(2026, 11), month({ newIncome: 2_000_000 })],
    ]);
    const table = buildFinanceTable(amounts, "quarter", 2026, 4);
    expect(table.title).toBe("Quý IV/2026");
    expect(table.months.map((row) => row.label)).toEqual(["Tháng 10/2026", "Tháng 11/2026", "Tháng 12/2026"]);
    expect(table.total.netIncome).toBe(3_000_000);
    // Quý III chỉ có 1.000.000 → tăng 200%.
    expect(table.total.incomeChange).toBeCloseTo(2);
    // Tháng 11 so với tháng 10: +100%; tháng 12 so với tháng 11: −100%.
    expect(table.months[1]!.incomeChange).toBeCloseTo(1);
    expect(table.months[2]!.incomeChange).toBeCloseTo(-1);
  });

  it("quý I so với quý IV năm trước, tháng 1 so với tháng 12 năm trước", () => {
    const amounts = new Map([
      [monthKey(2025, 12), month({ newIncome: 4_000_000 })],
      [monthKey(2026, 1), month({ newIncome: 2_000_000 })],
    ]);
    const table = buildFinanceTable(amounts, "quarter", 2026, 1);
    expect(table.months[0]!.incomeChange).toBeCloseTo(-0.5);
    expect(table.total.incomeChange).toBeCloseTo(-0.5);
  });

  it("theo năm: 12 tháng, 4 quý và tổng năm so với năm trước", () => {
    const amounts = new Map([
      [monthKey(2025, 6), month({ newIncome: 10_000_000 })],
      [monthKey(2026, 2), month({ newIncome: 3_000_000 })],
      [monthKey(2026, 8), month({ newIncome: 6_000_000, expenses: 1_000_000 })],
    ]);
    const table = buildFinanceTable(amounts, "year", 2026, 4);
    expect(table.months).toHaveLength(12);
    expect(table.quarters.map((row) => row.netIncome)).toEqual([3_000_000, 0, 6_000_000, 0]);
    expect(table.total).toMatchObject({ netIncome: 9_000_000, totalExpense: 1_000_000, profit: 8_000_000 });
    expect(table.total.incomeChange).toBeCloseTo(-0.1);
  });

  it("kỳ trước bằng 0 thì không tính % thay đổi; lợi nhuận âm so theo trị tuyệt đối", () => {
    expect(changeRatio(100, 0)).toBeNull();
    expect(changeRatio(-50, -100)).toBeCloseTo(0.5);
    expect(changeRatio(50, -100)).toBeCloseTo(1.5);
  });
});

describe("US-61, Q-66: thống kê theo môn", () => {
  const courses = [
    { id: 1, name: "Python", status: "PUBLISHED" as const },
    { id: 2, name: "CSDL", status: "PUBLISHED" as const },
    { id: 3, name: "Cũ", status: "ARCHIVED" as const },
  ];
  const start = new Date("2026-10-01T00:00:00Z");
  const classes: StatClass[] = [
    { id: 11, courseId: 1, status: "ONGOING", maxStudents: 10, startDate: start },
    { id: 12, courseId: 1, status: "CANCELLED", maxStudents: 10, startDate: start },
    { id: 13, courseId: 1, status: "UPCOMING", maxStudents: 10, startDate: start },
    { id: 21, courseId: 2, status: "FINISHED", maxStudents: 5, startDate: start },
  ];
  const detail = (partial: Partial<StatDetail>): StatDetail => ({
    classId: 11,
    studentId: 1,
    status: "STUDYING",
    finalFee: 2_000_000,
    depositFee: 500_000,
    enrollmentStatus: "PAID",
    ...partial,
  });
  const details: StatDetail[] = [
    detail({ studentId: 1 }),
    detail({ studentId: 2, enrollmentStatus: "DEPOSITED" }),
    // Một học viên học 2 lớp của môn: 1 học viên, 2 lượt.
    detail({ studentId: 1, classId: 13 }),
    // Lớp bị huỷ đã hoàn tiền: không tính.
    detail({ studentId: 3, classId: 12, status: "CANCELLED", enrollmentStatus: "PAID" }),
    detail({ studentId: 4, classId: 21, status: "COMPLETED", finalFee: 1_500_000 }),
  ];
  const rows = aggregateCourseStats(courses, classes, details, classes, details, 3);
  const python = rows.find((row) => row.courseId === 1)!;
  const database = rows.find((row) => row.courseId === 2)!;
  const archived = rows.find((row) => row.courseId === 3)!;

  it("đếm học viên khác nhau, lượt đăng ký và doanh thu thuần (trả đủ tính học phí sau giảm, mới cọc tính tiền cọc)", () => {
    expect(python).toMatchObject({
      students: 2,
      registrations: 3,
      netRevenue: 2_000_000 + 500_000 + 2_000_000,
    });
    expect(database).toMatchObject({ students: 1, registrations: 1, completed: 1, netRevenue: 1_500_000 });
  });

  it("đếm lớp đã mở / bị huỷ / sắp mở; tỉ lệ lấp đầy chỉ tính lớp không bị huỷ", () => {
    expect(python).toMatchObject({
      classesOpened: 1,
      classesCancelled: 1,
      classesUpcoming: 1,
      seats: 20,
      seatsFilled: 3,
    });
    expect(python.fillRate).toBeCloseTo(0.15);
    expect(archived.fillRate).toBeNull();
  });

  it("dưới ngưỡng học viên thì gắn nhãn Cân nhắc ngừng; môn đã ngừng thì không gắn", () => {
    expect(python.belowThreshold).toBe(true); // 2 < 3
    expect(database.belowThreshold).toBe(true);
    expect(archived.belowThreshold).toBe(false);
    const relaxed = aggregateCourseStats(courses, classes, details, classes, details, 2);
    expect(relaxed.find((row) => row.courseId === 1)!.belowThreshold).toBe(false);
  });

  it("sắp xếp theo doanh thu thuần giảm dần", () => {
    expect(rows.map((row) => row.courseId)).toEqual([1, 2, 3]);
  });
});
