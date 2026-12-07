// Biểu đồ SVG vẽ ở server (US-60, US-61, Q-68), không cần JavaScript ở trình duyệt. Dùng màu hex trực tiếp (không dùng
// biến CSS) để cùng một SVG nhúng được vào file PDF. Bảng màu đã chạy bộ kiểm tra của skill dataviz (CVD, độ tương phản);
// độ tương phản thấp của cam / xanh ngọc được bù bằng nhãn và bảng số liệu luôn có sẵn (nút Biểu đồ / Bảng / Cả hai).
import { formatCompactVnd, formatVnd } from "@/lib/format";

export const CHART_COLORS = {
  text: "#191919",
  muted: "#666666",
  grid: "#e5e7eb",
  surface: "#ffffff",
  series: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"],
  threshold: "#ec4647",
};

const FONT = "Inter, Roboto, Arial, sans-serif";

/** Bậc chia trục "đẹp" (1, 2, 2.5, 5 × 10^n) để có khoảng `count` vạch. */
function niceStep(range: number, count: number): number {
  if (range <= 0) return 1;
  const raw = range / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  const nice = unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10;
  return nice * power;
}

function ticks(min: number, max: number, count = 4): number[] {
  const step = niceStep(max - min, count);
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const result: number[] = [];
  for (let value = start; value <= end + step / 2; value += step) result.push(Math.round(value));
  return result;
}

/** Cột có đầu dữ liệu bo 4px, chân nằm trên đường gốc `base` (cột âm thì bo phía dưới). */
function barPath(x: number, base: number, end: number, width: number): string {
  const height = Math.abs(base - end);
  const r = Math.min(4, width / 2, height);
  if (height < 0.5) return `M${x},${base}h${width}`;
  if (end < base) {
    return `M${x},${base}V${end + r}Q${x},${end} ${x + r},${end}H${x + width - r}Q${x + width},${end} ${x + width},${end + r}V${base}Z`;
  }
  return `M${x},${base}V${end - r}Q${x},${end} ${x + r},${end}H${x + width - r}Q${x + width},${end} ${x + width},${end - r}V${base}Z`;
}

function Legend({
  items,
  x,
  y,
}: {
  items: { label: string; color: string; line?: boolean }[];
  x: number;
  y: number;
}) {
  const starts = items.map((_, index) =>
    items.slice(0, index).reduce((acc, prev) => acc + 28 + prev.label.length * 6.6, x),
  );
  return (
    <g fontFamily={FONT} fontSize={12} fill={CHART_COLORS.text}>
      {items.map((item, index) => {
        const start = starts[index]!;
        return (
          <g key={item.label}>
            {item.line ? (
              <>
                <line x1={start} x2={start + 16} y1={y - 4} y2={y - 4} stroke={item.color} strokeWidth={2} />
                <circle
                  cx={start + 8}
                  cy={y - 4}
                  r={4}
                  fill={item.color}
                  stroke={CHART_COLORS.surface}
                  strokeWidth={2}
                />
              </>
            ) : (
              <rect x={start} y={y - 10} width={12} height={12} rx={3} fill={item.color} />
            )}
            <text x={start + 20} y={y}>
              {item.label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export type FinancePoint = { label: string; title: string; income: number; expense: number; profit: number };

/** US-60: cột nhóm thu thuần – tổng chi theo kỳ, kèm đường lợi nhuận (cùng một trục VND). */
export function FinanceChart({ points, title }: { points: FinancePoint[]; title: string }) {
  const width = 720;
  const height = 300;
  const margin = { left: 64, right: 16, top: 44, bottom: 32 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;
  const values = points.flatMap((p) => [p.income, p.expense, p.profit]);
  const axis = ticks(Math.min(0, ...values), Math.max(1, ...values));
  const min = axis[0]!;
  const max = axis[axis.length - 1]!;
  const y = (value: number) => margin.top + plotH - ((value - min) / (max - min || 1)) * plotH;
  const group = plotW / Math.max(1, points.length);
  const barW = Math.max(6, Math.min(28, group * 0.3));
  const center = (index: number) => margin.left + group * index + group / 2;
  const [incomeColor, expenseColor, profitColor] = CHART_COLORS.series as [string, string, string];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
      style={{ maxWidth: width, height: "auto" }}
    >
      <title>{title}</title>
      <Legend
        x={margin.left}
        y={18}
        items={[
          { label: "Thu thuần", color: incomeColor },
          { label: "Tổng chi", color: expenseColor },
          { label: "Lợi nhuận", color: profitColor, line: true },
        ]}
      />
      <g fontFamily={FONT} fontSize={11} fill={CHART_COLORS.muted}>
        {axis.map((tick) => (
          <g key={tick}>
            <line
              x1={margin.left}
              x2={width - margin.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke={tick === 0 ? "#9ca3af" : CHART_COLORS.grid}
              strokeWidth={1}
            />
            <text x={margin.left - 8} y={y(tick) + 4} textAnchor="end">
              {formatCompactVnd(tick)}
            </text>
          </g>
        ))}
        {points.map((point, index) => (
          <text key={point.label} x={center(index)} y={height - 10} textAnchor="middle">
            {point.label}
          </text>
        ))}
      </g>
      {points.map((point, index) => (
        <g key={point.label}>
          <path d={barPath(center(index) - barW - 1, y(0), y(point.income), barW)} fill={incomeColor}>
            <title>{`${point.title} — Thu thuần: ${formatVnd(point.income)}`}</title>
          </path>
          <path d={barPath(center(index) + 1, y(0), y(point.expense), barW)} fill={expenseColor}>
            <title>{`${point.title} — Tổng chi: ${formatVnd(point.expense)}`}</title>
          </path>
        </g>
      ))}
      <polyline
        points={points.map((point, index) => `${center(index)},${y(point.profit)}`).join(" ")}
        fill="none"
        stroke={profitColor}
        strokeWidth={2}
      />
      {points.map((point, index) => (
        <circle
          key={point.label}
          cx={center(index)}
          cy={y(point.profit)}
          r={4.5}
          fill={profitColor}
          stroke={CHART_COLORS.surface}
          strokeWidth={2}
        >
          <title>{`${point.title} — Lợi nhuận: ${formatVnd(point.profit)}`}</title>
        </circle>
      ))}
    </svg>
  );
}

/** US-60: thu thuần theo tháng dạng đường (một chuỗi, tiêu đề nêu tên nên không cần chú giải). */
export function LineChart({
  points,
  title,
}: {
  points: { label: string; title: string; value: number }[];
  title: string;
}) {
  const width = 720;
  const height = 220;
  const margin = { left: 64, right: 16, top: 16, bottom: 32 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;
  const axis = ticks(Math.min(0, ...points.map((p) => p.value)), Math.max(1, ...points.map((p) => p.value)));
  const min = axis[0]!;
  const max = axis[axis.length - 1]!;
  const y = (value: number) => margin.top + plotH - ((value - min) / (max - min || 1)) * plotH;
  const step = plotW / Math.max(1, points.length);
  const x = (index: number) => margin.left + step * index + step / 2;
  const color = CHART_COLORS.series[0]!;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
      style={{ maxWidth: width, height: "auto" }}
    >
      <title>{title}</title>
      <g fontFamily={FONT} fontSize={11} fill={CHART_COLORS.muted}>
        {axis.map((tick) => (
          <g key={tick}>
            <line
              x1={margin.left}
              x2={width - margin.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke={tick === 0 ? "#9ca3af" : CHART_COLORS.grid}
            />
            <text x={margin.left - 8} y={y(tick) + 4} textAnchor="end">
              {formatCompactVnd(tick)}
            </text>
          </g>
        ))}
        {points.map((point, index) => (
          <text key={point.label} x={x(index)} y={height - 10} textAnchor="middle">
            {point.label}
          </text>
        ))}
      </g>
      <polyline
        points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={2}
      />
      {points.map((point, index) => (
        <circle
          key={point.label}
          cx={x(index)}
          cy={y(point.value)}
          r={4.5}
          fill={color}
          stroke={CHART_COLORS.surface}
          strokeWidth={2}
        >
          <title>{`${point.title}: ${formatVnd(point.value)}`}</title>
        </circle>
      ))}
    </svg>
  );
}

/** US-61: cột ngang số học viên theo môn, có vạch ngưỡng "Cân nhắc ngừng". */
export function ThresholdBarChart({
  rows,
  threshold,
  title,
  valueLabel,
}: {
  rows: { label: string; value: number; flagged: boolean }[];
  threshold: number;
  title: string;
  valueLabel: string;
}) {
  const width = 720;
  const rowH = 30;
  const margin = { left: 200, right: 140, top: 28, bottom: 24 };
  const height = margin.top + margin.bottom + Math.max(1, rows.length) * rowH;
  const plotW = width - margin.left - margin.right;
  const axis = ticks(0, Math.max(threshold, 1, ...rows.map((row) => row.value)));
  const max = axis[axis.length - 1]!;
  const x = (value: number) => margin.left + (value / (max || 1)) * plotW;
  const color = CHART_COLORS.series[0]!;
  const short = (text: string) => (text.length > 30 ? `${text.slice(0, 29)}…` : text);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
      style={{ maxWidth: width, height: "auto" }}
    >
      <title>{title}</title>
      <g fontFamily={FONT} fontSize={11} fill={CHART_COLORS.muted}>
        {axis.map((tick) => (
          <g key={tick}>
            <line
              x1={x(tick)}
              x2={x(tick)}
              y1={margin.top}
              y2={height - margin.bottom}
              stroke={CHART_COLORS.grid}
            />
            <text x={x(tick)} y={height - 8} textAnchor="middle">
              {tick}
            </text>
          </g>
        ))}
      </g>
      {rows.map((row, index) => {
        const top = margin.top + index * rowH + 7;
        return (
          <g key={row.label} fontFamily={FONT} fontSize={12}>
            <text x={margin.left - 8} y={top + 12} textAnchor="end" fill={CHART_COLORS.text}>
              {short(row.label)}
            </text>
            <path
              d={`M${margin.left},${top}H${Math.max(margin.left, x(row.value) - 4)}Q${x(row.value)},${top} ${x(row.value)},${top + 4}V${top + 12}Q${x(row.value)},${top + 16} ${Math.max(margin.left, x(row.value) - 4)},${top + 16}H${margin.left}Z`}
              fill={color}
            >
              <title>{`${row.label} — ${valueLabel}: ${row.value}`}</title>
            </path>
            <text x={x(row.value) + 6} y={top + 12} fill={CHART_COLORS.text}>
              {row.value}
              {row.flagged ? " · Cân nhắc ngừng" : ""}
            </text>
          </g>
        );
      })}
      <line
        x1={x(threshold)}
        x2={x(threshold)}
        y1={margin.top - 6}
        y2={height - margin.bottom}
        stroke={CHART_COLORS.threshold}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <text
        x={x(threshold)}
        y={margin.top - 10}
        textAnchor="middle"
        fontFamily={FONT}
        fontSize={11}
        fill={CHART_COLORS.text}
      >
        {`Ngưỡng ${threshold}`}
      </text>
    </svg>
  );
}

/** US-61: cơ cấu doanh thu theo môn — một thanh chồng 100%, màu theo môn (không theo thứ hạng), có chú giải. */
export function ShareBar({
  items,
  title,
}: {
  items: { key: number; label: string; value: number }[];
  title: string;
}) {
  const width = 720;
  const total = items.reduce((acc, item) => acc + item.value, 0);
  // Màu gán theo mã môn tăng dần để một môn luôn giữ một màu dù thứ hạng doanh thu thay đổi.
  const colorOf = new Map(
    [...items]
      .sort((a, b) => a.key - b.key)
      .map((item, index) => [item.key, CHART_COLORS.series[index % CHART_COLORS.series.length]!]),
  );
  const shown = items.filter((item) => item.value > 0);
  const legendRows = Math.ceil(shown.length / 2);
  const height = 56 + legendRows * 20;
  const widths = shown.map((item) => (total > 0 ? (item.value / total) * width : 0));
  const lefts = widths.map((_, index) => widths.slice(0, index).reduce((acc, w) => acc + w, 0));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
      style={{ maxWidth: width, height: "auto" }}
    >
      <title>{title}</title>
      {total === 0 ? (
        <text x={0} y={24} fontFamily={FONT} fontSize={12} fill={CHART_COLORS.muted}>
          Chưa có doanh thu trong kỳ.
        </text>
      ) : (
        shown.map((item, index) => {
          const w = widths[index]!;
          const x = lefts[index]!;
          return (
            <rect
              key={item.key}
              x={x + (x > 0 ? 1 : 0)}
              y={4}
              width={Math.max(0, w - (x > 0 ? 2 : 0))}
              height={24}
              rx={4}
              fill={colorOf.get(item.key)}
            >
              <title>{`${item.label}: ${formatVnd(item.value)} (${Math.round((item.value / total) * 100)}%)`}</title>
            </rect>
          );
        })
      )}
      <g fontFamily={FONT} fontSize={12} fill={CHART_COLORS.text}>
        {shown.map((item, index) => {
          const col = index % 2;
          const row = Math.floor(index / 2);
          const lx = col * 360;
          const ly = 52 + row * 20;
          return (
            <g key={item.key}>
              <rect x={lx} y={ly - 10} width={12} height={12} rx={3} fill={colorOf.get(item.key)} />
              <text x={lx + 18} y={ly}>
                {`${item.label.length > 28 ? `${item.label.slice(0, 27)}…` : item.label} — ${Math.round((item.value / total) * 100)}%`}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
