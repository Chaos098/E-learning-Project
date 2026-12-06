import { formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Giá kiểu Udemy (US-52): giá sau giảm đậm, giá gốc gạch ngang, nhãn "−20%". Không có giảm thì chỉ hiện giá gốc. */
export function PriceTag({
  price,
  salePrice,
  percent,
  prefix,
  className,
}: {
  price: number;
  salePrice: number | null;
  percent?: number;
  prefix?: string;
  className?: string;
}) {
  if (salePrice === null || salePrice >= price) {
    return (
      <span className={cn("font-semibold", className)}>
        {prefix}
        {formatVnd(price)}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2", className)} data-testid="price-sale">
      <span className="font-bold text-neutral-900">
        {prefix}
        {formatVnd(salePrice)}
      </span>
      <s className="text-sm text-neutral-500" aria-label={`Giá gốc ${formatVnd(price)}`}>
        {formatVnd(price)}
      </s>
      {percent ? (
        <span className="rounded bg-red-600 px-1.5 py-0.5 text-xs font-semibold text-white">−{percent}%</span>
      ) : null}
    </span>
  );
}
