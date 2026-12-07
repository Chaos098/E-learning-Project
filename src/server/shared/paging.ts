/** Một trang của danh sách có phân trang. */
export type Page<T> = { total: number; page: number; pageCount: number; items: T[] };

export type PageRequest = { skip: number; take: number };

/** Trang hiện tại (≥ 1) và vị trí bắt đầu đọc. */
export function pageRequest(page: number | undefined, pageSize: number): PageRequest & { page: number } {
  const current = Math.max(1, Math.trunc(page ?? 1) || 1);
  return { page: current, skip: (current - 1) * pageSize, take: pageSize };
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}
