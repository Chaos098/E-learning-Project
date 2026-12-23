// Lịch học, phút dạy và lương tháng (US-45, Q-95, BR-18, BR-25). Hàm thuần.

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Được bấm "Vào ca" từ 15 phút trước giờ bắt đầu (đề xuất Q-95). */
export const CHECK_IN_EARLY_MS = 15 * 60 * 1000;

/** Thứ trong tuần theo cách gọi Việt Nam: 2 = Thứ 2 … 7 = Thứ 7, 8 = Chủ nhật. */
export const WEEKDAYS = [2, 3, 4, 5, 6, 7, 8] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export function weekdayLabel(day: number): string {
  return day === 8 ? "Chủ nhật" : `Thứ ${day}`;
}

/** "HH:mm" → số phút từ 00:00. */
export function minutesOfDay(time: string): number | null {
  const match = time.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/**
 * Sinh các buổi học từ lịch tuần trong khoảng ngày [from, to] (cột DATE, nửa đêm UTC = ngày theo giờ Việt Nam).
 * Giờ bắt đầu / kết thúc hiểu theo giờ Việt Nam.
 */
export function generateSessions(
  from: Date,
  to: Date,
  weekdays: number[],
  startMinute: number,
  endMinute: number,
): { startsAt: Date; endsAt: Date }[] {
  const days = new Set(weekdays);
  const result: { startsAt: Date; endsAt: Date }[] = [];
  for (let day = from.getTime(); day <= to.getTime(); day += DAY_MS) {
    // getUTCDay: 0 = Chủ nhật … 6 = Thứ 7 → đổi sang 2 … 8.
    const js = new Date(day).getUTCDay();
    const vnWeekday = js === 0 ? 8 : js + 1;
    if (!days.has(vnWeekday)) continue;
    const midnightVn = day - VN_OFFSET_MS;
    result.push({
      startsAt: new Date(midnightVn + startMinute * 60_000),
      endsAt: new Date(midnightVn + endMinute * 60_000),
    });
  }
  return result;
}

export type SessionForPay = {
  status: string;
  startsAt: Date;
  endsAt: Date;
  checkInAt: Date | null;
  checkOutAt: Date | null;
};

/**
 * Q-95 (c), (d): số phút dạy = phần giao nhau giữa [vào ca, ra ca] và [giờ bắt đầu, giờ kết thúc] theo lịch — đi muộn,
 * về sớm bị trừ; vào sớm, về muộn không được cộng. Không chấm công → 0. Quên "Ra ca" (G-13) → tạm tính tới giờ kết
 * thúc theo lịch và đánh dấu để Admin xem lại.
 */
export function workedMinutes(session: SessionForPay): { minutes: number; flagged: boolean } {
  if (session.status === "CANCELLED" || !session.checkInAt) return { minutes: 0, flagged: false };
  const flagged = session.checkOutAt === null;
  const start = Math.max(session.checkInAt.getTime(), session.startsAt.getTime());
  const end = Math.min((session.checkOutAt ?? session.endsAt).getTime(), session.endsAt.getTime());
  return { minutes: Math.max(0, Math.floor((end - start) / 60_000)), flagged };
}

/** Số phút theo lịch của buổi (để tính "hệ số thời gian" = phút thực tế / phút phân công, Q-95 (c)). */
export function scheduledMinutes(session: { startsAt: Date; endsAt: Date }): number {
  return Math.round((session.endsAt.getTime() - session.startsAt.getTime()) / 60_000);
}

/**
 * BR-18, Q-95: lương = hệ số × (tổng phút dạy ÷ 60) × lương theo giờ, làm tròn xuống tới đồng.
 * Tính bằng số nguyên (hệ số có 2 chữ số thập phân) để không lệch do số thực.
 */
export function salaryAmount(coefficient: number, minutes: number, hourlyRate: number): number {
  const coefficient100 = Math.round(coefficient * 100);
  return Math.floor((coefficient100 * minutes * hourlyRate) / 6000);
}

/** Tháng "yyyy-MM" → [00:00 ngày 1 giờ VN, 00:00 ngày 1 tháng sau giờ VN) và ngày đầu / cuối tháng (cột DATE). */
export function monthRange(month: string): { from: Date; to: Date; firstDay: Date; lastDay: Date } | null {
  const match = month.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if (!match) return null;
  const year = Number(match[1]);
  const index = Number(match[2]) - 1;
  const firstDay = new Date(Date.UTC(year, index, 1));
  const nextFirst = new Date(Date.UTC(year, index + 1, 1));
  return {
    firstDay,
    lastDay: new Date(nextFirst.getTime() - DAY_MS),
    from: new Date(firstDay.getTime() - VN_OFFSET_MS),
    to: new Date(nextFirst.getTime() - VN_OFFSET_MS),
  };
}
