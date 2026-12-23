// Unit test thuần: sinh buổi học, phút dạy, lương tháng (US-45, BR-18, Q-95, G-13).
import { describe, expect, it } from "vitest";

import {
  generateSessions,
  minutesOfDay,
  monthRange,
  salaryAmount,
  scheduledMinutes,
  weekdayLabel,
  workedMinutes,
} from "@/server/shared/payroll";

const date = (iso: string) => new Date(`${iso}T00:00:00Z`);
const at = (iso: string) => new Date(iso);

describe("Q-95 đề xuất 1: sinh buổi học từ lịch tuần", () => {
  it("Thứ 2 và Thứ 4, 18:00 – 20:00 giờ VN trong 2 tuần", () => {
    // 07/12/2026 là Thứ 2.
    const sessions = generateSessions(date("2026-12-07"), date("2026-12-20"), [2, 4], 18 * 60, 20 * 60);
    expect(sessions.map((s) => s.startsAt.toISOString())).toEqual([
      "2026-12-07T11:00:00.000Z",
      "2026-12-09T11:00:00.000Z",
      "2026-12-14T11:00:00.000Z",
      "2026-12-16T11:00:00.000Z",
    ]);
    expect(sessions[0]!.endsAt.toISOString()).toBe("2026-12-07T13:00:00.000Z");
  });

  it("Chủ nhật là 8; buổi sáng sớm giờ VN rơi vào ngày hôm trước theo UTC", () => {
    const sessions = generateSessions(date("2026-12-13"), date("2026-12-13"), [8], 6 * 60, 8 * 60);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]!.startsAt.toISOString()).toBe("2026-12-12T23:00:00.000Z");
    expect(weekdayLabel(8)).toBe("Chủ nhật");
    expect(weekdayLabel(3)).toBe("Thứ 3");
  });

  it("đọc giờ dạng HH:mm", () => {
    expect(minutesOfDay("18:30")).toBe(1110);
    expect(minutesOfDay("24:00")).toBeNull();
    expect(minutesOfDay("8:00")).toBeNull();
  });
});

describe("Q-95 (c), (d): phút dạy trong khung giờ của lịch", () => {
  const base = {
    status: "SCHEDULED",
    startsAt: at("2026-12-07T11:00:00Z"),
    endsAt: at("2026-12-07T13:00:00Z"),
  };

  it("ví dụ của PO: ca 2 tiếng, vào trễ 5 phút → 115 phút (hệ số thời gian 115 / 120)", () => {
    const worked = workedMinutes({
      ...base,
      checkInAt: at("2026-12-07T11:05:00Z"),
      checkOutAt: at("2026-12-07T13:00:00Z"),
    });
    expect(worked).toEqual({ minutes: 115, flagged: false });
    expect(scheduledMinutes(base)).toBe(120);
  });

  it("vào sớm, về muộn không được cộng; về sớm bị trừ", () => {
    expect(
      workedMinutes({
        ...base,
        checkInAt: at("2026-12-07T10:50:00Z"),
        checkOutAt: at("2026-12-07T13:20:00Z"),
      }).minutes,
    ).toBe(120);
    expect(
      workedMinutes({
        ...base,
        checkInAt: at("2026-12-07T11:10:00Z"),
        checkOutAt: at("2026-12-07T12:55:00Z"),
      }).minutes,
    ).toBe(105);
  });

  it("không chấm công hoặc buổi nghỉ → 0; quên ra ca → tạm tính tới giờ kết thúc và đánh dấu (G-13)", () => {
    expect(workedMinutes({ ...base, checkInAt: null, checkOutAt: null })).toEqual({
      minutes: 0,
      flagged: false,
    });
    expect(
      workedMinutes({ ...base, status: "CANCELLED", checkInAt: at("2026-12-07T11:00:00Z"), checkOutAt: null })
        .minutes,
    ).toBe(0);
    expect(workedMinutes({ ...base, checkInAt: at("2026-12-07T11:30:00Z"), checkOutAt: null })).toEqual({
      minutes: 90,
      flagged: true,
    });
  });

  it("vào ca sau giờ kết thúc thì 0 phút", () => {
    expect(
      workedMinutes({
        ...base,
        checkInAt: at("2026-12-07T13:10:00Z"),
        checkOutAt: at("2026-12-07T13:20:00Z"),
      }).minutes,
    ).toBe(0);
  });
});

describe("BR-18: lương tháng", () => {
  it("= hệ số × giờ dạy × lương theo giờ, làm tròn xuống tới đồng", () => {
    expect(salaryAmount(1, 600, 150_000)).toBe(1_500_000);
    expect(salaryAmount(1.5, 115, 150_000)).toBe(431_250);
    expect(salaryAmount(1.8, 7, 100_000)).toBe(21_000);
    expect(salaryAmount(1.33, 1, 100_000)).toBe(2216);
  });

  it("khoảng thời gian của tháng theo giờ VN", () => {
    const range = monthRange("2026-12")!;
    expect(range.from.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(range.to.toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(range.lastDay.toISOString().slice(0, 10)).toBe("2026-12-31");
    expect(monthRange("2026-13")).toBeNull();
  });
});
