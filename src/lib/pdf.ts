// Tạo file PDF báo cáo (US-65) bằng pdfkit: đầu trang, bảng, biểu đồ cột / đường, ô ký, số trang.
// Không phụ thuộc nghiệp vụ: nơi gọi truyền chuỗi đã định dạng và số liệu thô.
import path from "node:path";

import PDFDocument from "pdfkit";

/** Font Roboto có đủ dấu tiếng Việt (font mặc định của PDF thì không). */
const FONT_DIR = path.join(process.cwd(), "node_modules", "@expo-google-fonts", "roboto");
const REGULAR = path.join(FONT_DIR, "400Regular", "Roboto_400Regular.ttf");
const BOLD = path.join(FONT_DIR, "700Bold", "Roboto_700Bold.ttf");

export const PDF_COLORS = {
  text: "#191919",
  muted: "#666666",
  line: "#d4d4d8",
  head: "#f4f4f5",
  grid: "#e5e7eb",
  surface: "#ffffff",
};

export type PdfDoc = PDFKit.PDFDocument;

export type ReportMeta = {
  /** Tên trung tâm. */
  org: string;
  title: string;
  /** Mô tả bộ lọc đang chọn, mỗi phần một chuỗi. */
  filters: string[];
  author: string;
  generatedAt: string;
  landscape?: boolean;
};

const MARGIN = { top: 40, bottom: 48, left: 40, right: 40 };

export function contentWidth(doc: PdfDoc): number {
  return doc.page.width - doc.page.margins.left - doc.page.margins.right;
}

function left(doc: PdfDoc): number {
  return doc.page.margins.left;
}

function bottomLimit(doc: PdfDoc): number {
  return doc.page.height - doc.page.margins.bottom;
}

/** Sang trang mới nếu phần còn lại của trang không đủ `height`. */
export function ensureSpace(doc: PdfDoc, height: number): void {
  if (doc.y + height > bottomLimit(doc)) doc.addPage();
}

/** Tạo tài liệu A4 và in phần đầu trang: tên trung tâm, tên báo cáo, bộ lọc, thời điểm và người xuất. */
export function createReport(meta: ReportMeta): PdfDoc {
  const doc = new PDFDocument({
    size: "A4",
    layout: meta.landscape ? "landscape" : "portrait",
    margins: MARGIN,
    bufferPages: true,
    info: { Title: meta.title, Author: meta.author, Creator: meta.org },
  });
  doc.registerFont("R", REGULAR);
  doc.registerFont("B", BOLD);
  const x = left(doc);
  const width = contentWidth(doc);
  doc
    .font("B")
    .fontSize(9)
    .fillColor(PDF_COLORS.muted)
    .text(meta.org.toUpperCase(), x, MARGIN.top, { width });
  doc.moveDown(0.2);
  doc.font("B").fontSize(18).fillColor(PDF_COLORS.text).text(meta.title, { width });
  doc.moveDown(0.3);
  doc.font("R").fontSize(9).fillColor(PDF_COLORS.muted);
  doc.text(`Bộ lọc: ${meta.filters.join(" · ")}`, { width });
  doc.text(`Xuất lúc ${meta.generatedAt} · Người xuất: ${meta.author}`, { width });
  doc.moveDown(0.6);
  doc
    .moveTo(x, doc.y)
    .lineTo(x + width, doc.y)
    .lineWidth(0.8)
    .strokeColor(PDF_COLORS.line)
    .stroke();
  doc.moveDown(0.8);
  doc.fillColor(PDF_COLORS.text);
  return doc;
}

export function sectionTitle(doc: PdfDoc, text: string): void {
  ensureSpace(doc, 60);
  doc
    .font("B")
    .fontSize(13)
    .fillColor(PDF_COLORS.text)
    .text(text, left(doc), doc.y, { width: contentWidth(doc) });
  doc.moveDown(0.4);
}

export function note(doc: PdfDoc, text: string): void {
  doc
    .font("R")
    .fontSize(8.5)
    .fillColor(PDF_COLORS.muted)
    .text(text, left(doc), doc.y, { width: contentWidth(doc) });
  doc.moveDown(0.6);
  doc.fillColor(PDF_COLORS.text);
}

/** Hàng ô số liệu chính (KPI). */
export function statTiles(doc: PdfDoc, tiles: { label: string; value: string; note: string }[]): void {
  const gap = 10;
  const height = 58;
  ensureSpace(doc, height + 10);
  const width = (contentWidth(doc) - gap * (tiles.length - 1)) / tiles.length;
  const y = doc.y;
  tiles.forEach((tile, index) => {
    const x = left(doc) + index * (width + gap);
    doc.roundedRect(x, y, width, height, 6).lineWidth(0.8).strokeColor(PDF_COLORS.line).stroke();
    doc
      .font("B")
      .fontSize(8.5)
      .fillColor(PDF_COLORS.muted)
      .text(tile.label, x + 10, y + 8, { width: width - 20 });
    doc
      .font("B")
      .fontSize(14)
      .fillColor(PDF_COLORS.text)
      .text(tile.value, x + 10, y + 21, { width: width - 20 });
    doc
      .font("R")
      .fontSize(8)
      .fillColor(PDF_COLORS.muted)
      .text(tile.note, x + 10, y + 41, { width: width - 20 });
  });
  doc.x = left(doc);
  doc.y = y + height + 14;
  doc.fillColor(PDF_COLORS.text);
}

export type PdfColumn = { header: string; width: number; align?: "left" | "right" | "center" };

/**
 * Bảng có kẻ dòng; độ rộng cột tính theo tỉ lệ `width`. Hết trang thì sang trang và in lại dòng tiêu đề.
 * `strongRows`: chỉ số các dòng in đậm, có nền (dòng tổng).
 */
export function table(
  doc: PdfDoc,
  columns: PdfColumn[],
  rows: string[][],
  strongRows: Set<number> = new Set(),
) {
  const total = columns.reduce((acc, column) => acc + column.width, 0);
  const widths = columns.map((column) => (column.width / total) * contentWidth(doc));
  const pad = 4;
  const fontSize = 8.5;

  const rowHeight = (cells: string[], font: "R" | "B") => {
    doc.font(font).fontSize(fontSize);
    return (
      Math.max(
        ...cells.map((cell, index) => doc.heightOfString(cell || " ", { width: widths[index]! - 2 * pad })),
      ) +
      2 * pad
    );
  };

  const drawRow = (cells: string[], font: "R" | "B", fill: string | null) => {
    const height = rowHeight(cells, font);
    const y = doc.y;
    let x = left(doc);
    if (fill) doc.rect(x, y, contentWidth(doc), height).fill(fill);
    doc.font(font).fontSize(fontSize).fillColor(PDF_COLORS.text);
    cells.forEach((cell, index) => {
      const width = widths[index]!;
      doc.text(cell, x + pad, y + pad, { width: width - 2 * pad, align: columns[index]!.align ?? "left" });
      x += width;
    });
    doc
      .moveTo(left(doc), y + height)
      .lineTo(left(doc) + contentWidth(doc), y + height)
      .lineWidth(0.5)
      .strokeColor(PDF_COLORS.line)
      .stroke();
    doc.x = left(doc);
    doc.y = y + height;
  };

  const header = columns.map((column) => column.header);
  ensureSpace(doc, rowHeight(header, "B") + rowHeight(rows[0] ?? header, "R"));
  drawRow(header, "B", PDF_COLORS.head);
  rows.forEach((cells, index) => {
    const strong = strongRows.has(index);
    if (doc.y + rowHeight(cells, strong ? "B" : "R") > bottomLimit(doc)) {
      doc.addPage();
      drawRow(header, "B", PDF_COLORS.head);
    }
    drawRow(cells, strong ? "B" : "R", strong ? PDF_COLORS.head : null);
  });
  doc.moveDown(0.8);
}

/** Bậc chia trục "đẹp" (1, 2, 2.5, 5 × 10^n). */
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

function legend(
  doc: PdfDoc,
  items: { label: string; color: string; line?: boolean }[],
  x: number,
  y: number,
) {
  let cursor = x;
  doc.font("R").fontSize(8.5);
  for (const item of items) {
    if (item.line) {
      doc
        .moveTo(cursor, y + 4)
        .lineTo(cursor + 16, y + 4)
        .lineWidth(2)
        .strokeColor(item.color)
        .stroke();
      doc.circle(cursor + 8, y + 4, 3).fill(item.color);
    } else {
      doc.roundedRect(cursor + 2, y, 10, 9, 2).fill(item.color);
    }
    doc.fillColor(PDF_COLORS.text).text(item.label, cursor + 20, y - 0.5, { lineBreak: false });
    cursor += 32 + doc.widthOfString(item.label);
  }
}

export type ChartSeries = { name: string; color: string; values: number[]; kind: "bar" | "line" };

/** Biểu đồ cột nhóm (có thể kèm đường) trên một trục giá trị, có lưới và chú giải. */
export function groupedChart(
  doc: PdfDoc,
  options: { labels: string[]; series: ChartSeries[]; height?: number; format: (value: number) => string },
): void {
  const height = options.height ?? 210;
  ensureSpace(doc, height + 10);
  const x0 = left(doc);
  const y0 = doc.y;
  const width = contentWidth(doc);
  legend(
    doc,
    options.series.map((s) => ({ label: s.name, color: s.color, line: s.kind === "line" })),
    x0 + 56,
    y0,
  );
  const plot = { left: x0 + 56, top: y0 + 22, width: width - 64, height: height - 44 };
  const values = options.series.flatMap((s) => s.values);
  const axis = ticks(Math.min(0, ...values), Math.max(1, ...values));
  const min = axis[0]!;
  const max = axis[axis.length - 1]!;
  const yOf = (value: number) => plot.top + plot.height - ((value - min) / (max - min)) * plot.height;

  doc.font("R").fontSize(8).fillColor(PDF_COLORS.muted);
  for (const tick of axis) {
    const y = yOf(tick);
    doc
      .moveTo(plot.left, y)
      .lineTo(plot.left + plot.width, y)
      .lineWidth(tick === 0 ? 0.8 : 0.4)
      .strokeColor(tick === 0 ? PDF_COLORS.muted : PDF_COLORS.grid)
      .stroke();
    doc.text(options.format(tick), x0, y - 4, { width: 50, align: "right", lineBreak: false });
  }

  const groups = options.labels.length;
  const band = plot.width / groups;
  const bars = options.series.filter((s) => s.kind === "bar");
  const barWidth = Math.min(22, (band * 0.7) / Math.max(1, bars.length));
  const base = yOf(0);
  options.labels.forEach((label, index) => {
    const center = plot.left + band * index + band / 2;
    const start = center - (barWidth * bars.length) / 2;
    bars.forEach((series, k) => {
      const end = yOf(series.values[index] ?? 0);
      const top = Math.min(base, end);
      const h = Math.abs(base - end);
      // Khe 2pt giữa các cột cạnh nhau.
      if (h >= 0.5)
        doc
          .roundedRect(start + k * barWidth + 1, top, barWidth - 2, h, Math.min(2, h / 2))
          .fill(series.color);
    });
    doc
      .font("R")
      .fontSize(8)
      .fillColor(PDF_COLORS.muted)
      .text(label, center - band / 2, plot.top + plot.height + 6, {
        width: band,
        align: "center",
        lineBreak: false,
      });
  });

  for (const series of options.series.filter((s) => s.kind === "line")) {
    const points = series.values.map(
      (value, index) => [plot.left + band * index + band / 2, yOf(value)] as const,
    );
    points.forEach(([x, y], index) => (index === 0 ? doc.moveTo(x, y) : doc.lineTo(x, y)));
    doc.lineWidth(2).strokeColor(series.color).stroke();
    for (const [x, y] of points) {
      doc.circle(x, y, 3.5).fillAndStroke(series.color, PDF_COLORS.surface);
    }
  }
  doc.lineWidth(1);
  doc.x = x0;
  doc.y = y0 + height;
  doc.fillColor(PDF_COLORS.text);
}

/** Cột ngang theo từng dòng, có vạch ngưỡng nét đứt; dòng bị gắn cờ tô màu `flagColor`. */
export function thresholdBarChart(
  doc: PdfDoc,
  options: {
    rows: { label: string; value: number; flagged: boolean }[];
    threshold: number;
    thresholdLabel: string;
    color: string;
    flagColor: string;
    legend: { normal: string; flagged: string };
  },
): void {
  const rowHeight = 18;
  const height = 40 + options.rows.length * rowHeight;
  ensureSpace(doc, Math.min(height, 200));
  const x0 = left(doc);
  let y = doc.y;
  const width = contentWidth(doc);
  const labelWidth = 170;
  const plotLeft = x0 + labelWidth + 8;
  const plotWidth = width - labelWidth - 50;
  const max = ticks(0, Math.max(options.threshold, ...options.rows.map((row) => row.value), 1)).at(-1)!;
  const xOf = (value: number) => plotLeft + (value / max) * plotWidth;

  legend(
    doc,
    [
      { label: options.legend.normal, color: options.color },
      { label: options.legend.flagged, color: options.flagColor },
    ],
    plotLeft,
    y,
  );
  y += 22;
  const drawThreshold = (top: number, bottom: number) => {
    const x = xOf(options.threshold);
    doc
      .moveTo(x, top)
      .lineTo(x, bottom)
      .lineWidth(1)
      .dash(4, { space: 3 })
      .strokeColor(options.flagColor)
      .stroke();
    doc.undash();
  };
  doc.font("R").fontSize(8).fillColor(PDF_COLORS.muted);
  // Nhãn ngưỡng đặt bên phải vạch; vạch sát mép phải thì đặt bên trái để không tràn lề.
  const thresholdTextWidth = doc.widthOfString(options.thresholdLabel);
  const lineX = xOf(options.threshold);
  const labelX = lineX + 4 + thresholdTextWidth > x0 + width ? lineX - 4 - thresholdTextWidth : lineX + 4;
  doc.text(options.thresholdLabel, labelX, y - 10, { lineBreak: false });
  let segmentTop = y;
  for (const row of options.rows) {
    if (y + rowHeight > bottomLimit(doc)) {
      drawThreshold(segmentTop, y);
      doc.addPage();
      y = doc.y;
      segmentTop = y;
    }
    doc.font("R").fontSize(8.5).fillColor(PDF_COLORS.text);
    doc.text(row.label, x0, y + 4, { width: labelWidth, align: "right", lineBreak: false, ellipsis: true });
    const end = xOf(row.value);
    if (end - plotLeft >= 0.5) {
      doc
        .roundedRect(plotLeft, y + 3, end - plotLeft, rowHeight - 6, 2)
        .fill(row.flagged ? options.flagColor : options.color);
    }
    doc
      .font("R")
      .fontSize(8)
      .fillColor(PDF_COLORS.text)
      .text(String(row.value), end + 4, y + 5, { lineBreak: false });
    y += rowHeight;
  }
  drawThreshold(segmentTop, y);
  doc.x = x0;
  doc.y = y + 12;
  doc.fillColor(PDF_COLORS.text);
}

/** Ô ký cuối báo cáo, ví dụ "Người lập" / "Người duyệt". */
export function signatures(doc: PdfDoc, items: { role: string; name?: string }[]): void {
  ensureSpace(doc, 100);
  doc.moveDown(1);
  const y = doc.y;
  const width = contentWidth(doc) / items.length;
  items.forEach((item, index) => {
    const x = left(doc) + index * width;
    doc.font("B").fontSize(10).fillColor(PDF_COLORS.text).text(item.role, x, y, { width, align: "center" });
    doc
      .font("R")
      .fontSize(8.5)
      .fillColor(PDF_COLORS.muted)
      .text("(Ký và ghi rõ họ tên)", x, y + 15, { width, align: "center" });
    if (item.name) {
      doc
        .font("R")
        .fontSize(10)
        .fillColor(PDF_COLORS.text)
        .text(item.name, x, y + 72, { width, align: "center" });
    }
  });
  doc.x = left(doc);
  doc.y = y + 90;
}

/** In chân trang ("tên báo cáo · Trang i/n") lên mọi trang rồi trả về nội dung file. */
export async function finishReport(doc: PdfDoc, footer: string): Promise<Buffer> {
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  const range = doc.bufferedPageRange();
  for (let index = range.start; index < range.start + range.count; index += 1) {
    doc.switchToPage(index);
    const bottom = doc.page.margins.bottom;
    // Viết vào lề dưới mà không sinh trang mới.
    doc.page.margins.bottom = 0;
    const y = doc.page.height - 30;
    const width = contentWidth(doc);
    doc.font("R").fontSize(8).fillColor(PDF_COLORS.muted);
    doc.text(footer, left(doc), y, { width: width - 80, lineBreak: false });
    doc.text(`Trang ${index - range.start + 1}/${range.count}`, left(doc) + width - 80, y, {
      width: 80,
      align: "right",
      lineBreak: false,
    });
    doc.page.margins.bottom = bottom;
  }
  doc.end();
  return done;
}

/** Response tải file PDF với tên file tiếng Việt. */
export function pdfResponse(data: Buffer, fileName: string): Response {
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="report.pdf"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
