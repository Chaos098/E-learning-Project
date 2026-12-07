const vndFormatter = new Intl.NumberFormat("vi-VN");

/** Múi giờ hiển thị của hệ thống (NFR-11). */
export const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";

/** Định dạng số tiền VND, ví dụ 1500000 → "1.500.000 ₫". */
export function formatVnd(amount: number): string {
  return `${vndFormatter.format(Math.round(amount))} ₫`;
}

/** Định dạng tỉ lệ 0..1 thành phần trăm nguyên, ví dụ 0.256 → "26%". Giá trị ngoài khoảng được kẹp lại. */
export function formatPercent(ratio: number): string {
  const clamped = Math.min(1, Math.max(0, ratio));
  return `${Math.round(clamped * 100)}%`;
}

/** Số tiền rút gọn cho trục biểu đồ: 12500000 → "12,5 tr", 1200000000 → "1,2 tỷ", 500000 → "500 N". */
export function formatCompactVnd(amount: number): string {
  const sign = amount < 0 ? "−" : "";
  const value = Math.abs(amount);
  const short = (n: number) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(n);
  if (value >= 1_000_000_000) return `${sign}${short(value / 1_000_000_000)} tỷ`;
  if (value >= 1_000_000) return `${sign}${short(value / 1_000_000)} tr`;
  if (value >= 1_000) return `${sign}${short(value / 1_000)} N`;
  return `${sign}${short(value)}`;
}

/** Tỉ lệ thay đổi có dấu, ví dụ 0.125 → "+12,5%", −0.3 → "−30%". `null` → "—". */
export function formatChange(ratio: number | null): string {
  if (ratio === null) return "—";
  const text = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(Math.abs(ratio * 100));
  return `${ratio > 0 ? "+" : ratio < 0 ? "−" : ""}${text}%`;
}

const dateOnlyFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimePartsFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: APP_TIME_ZONE,
});

/**
 * Định dạng cột kiểu DATE (Prisma trả về nửa đêm UTC) thành dd/MM/yyyy.
 * Không đổi múi giờ để ngày không bị lệch.
 */
export function formatDate(date: Date): string {
  return dateOnlyFormatter.format(date);
}

/** Định dạng mốc thời gian (TIMESTAMPTZ) theo giờ Việt Nam, ví dụ "23/11/2026 08:30". */
export function formatDateTime(date: Date): string {
  const parts = Object.fromEntries(
    dateTimePartsFormatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

/** Giá trị cho ô `<input type="date">` từ một cột DATE: "2026-12-15". */
export function toDateInputValue(date: Date | null | undefined): string {
  return date ? date.toISOString().slice(0, 10) : "";
}

/** Đọc chuỗi "yyyy-MM-dd" thành Date nửa đêm UTC (đúng cách Prisma lưu cột DATE). Sai định dạng trả về null. */
export function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || toDateInputValue(date) !== value ? null : date;
}

/** Ngày hôm nay theo giờ server ở Việt Nam (BR-25), dạng Date nửa đêm UTC để so với cột DATE. */
export function todayDate(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return new Date(`${parts}T00:00:00Z`);
}

/** Giá trị cho ô `<input type="datetime-local">` theo giờ Việt Nam: "2026-12-15T08:30". */
export function toDateTimeInputValue(date: Date | null | undefined): string {
  if (!date) return "";
  const parts = Object.fromEntries(
    dateTimePartsFormatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/**
 * Đọc chuỗi "yyyy-MM-ddTHH:mm" của ô `datetime-local` theo giờ Việt Nam (UTC+7, không có giờ mùa hè).
 * Sai định dạng trả về null.
 */
export function parseDateTimeInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+07:00`);
  return Number.isNaN(date.getTime()) || toDateTimeInputValue(date) !== value ? null : date;
}

/**
 * Đường dẫn nhúng của video bài học (A-4: video ở YouTube hoặc Google Drive). Link khác trả về null để trang chỉ hiện liên kết.
 */
export function videoEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = parsed.searchParams.get("v");
      return id && /^[\w-]{6,}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1);
      return /^[\w-]{6,}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === "drive.google.com") {
      const match = parsed.pathname.match(/\/file\/d\/([\w-]+)/);
      return match ? `https://drive.google.com/file/d/${match[1]}/preview` : null;
    }
    return null;
  } catch {
    return null;
  }
}
