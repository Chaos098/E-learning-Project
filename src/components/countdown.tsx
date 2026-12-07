"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const DAY = 86_400_000;

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86_400);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    days,
    clock: `${pad(Math.floor((total % 86_400) / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`,
  };
}

/**
 * Đếm ngược tới `endAt` kiểu Udemy (US-52, Q-48): "Còn 2 ngày 04:12:09 với giá này".
 * Mốc thời gian lấy theo giờ server (BR-25): trang gửi `serverNow`, đồng hồ máy người dùng chỉ dùng để đếm từng giây.
 * Còn dưới 24 giờ thì đổi màu cảnh báo và có chữ "Sắp hết hạn" (NFR-12: không chỉ dùng màu).
 */
export function Countdown({
  endAt,
  serverNow,
  className,
}: {
  endAt: string;
  serverNow: string;
  className?: string;
}) {
  const end = new Date(endAt).getTime();
  const [offset] = useState(() => new Date(serverNow).getTime() - Date.now());
  const [now, setNow] = useState(() => new Date(serverNow).getTime());

  useEffect(() => {
    const tick = () => setNow(Date.now() + offset);
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [offset]);

  const left = end - now;
  if (left <= 0) return <span className={cn("text-xs text-neutral-500", className)}>Ưu đãi đã kết thúc</span>;
  const { days, clock } = parts(left);
  const urgent = left < DAY;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs",
        urgent ? "font-semibold text-red-700" : "text-neutral-700",
        className,
      )}
      data-testid="promotion-countdown"
    >
      <span aria-hidden>⏰</span>
      {urgent ? "Sắp hết hạn · " : null}Còn {days > 0 ? `${days} ngày ` : ""}
      <span className="tabular-nums">{clock}</span> với giá này
    </span>
  );
}
