// Tạo file Excel (.xlsx) cho chức năng xuất dữ liệu (US-62, Q-73): dòng tiêu đề tiếng Việt in đậm, cố định dòng đầu,
// có bộ lọc, định dạng sẵn cột tiền và ngày. Tiện ích không phụ thuộc nghiệp vụ.
import ExcelJS from "exceljs";

export type ExcelColumnType = "text" | "int" | "money" | "date" | "datetime" | "percent";

export type ExcelColumn<Row> = {
  header: string;
  type?: ExcelColumnType;
  width?: number;
  value: (row: Row) => string | number | Date | null | undefined;
};

type Cell = string | number | Date | null;

/** Sheet đã đổi thành ô, sẵn sàng ghi ra file. */
export type ExcelSheet = {
  name: string;
  columns: { header: string; type: ExcelColumnType; width?: number }[];
  cells: Cell[][];
};

/** Khai báo một sheet: cột (tiêu đề, kiểu, cách lấy giá trị) và các dòng dữ liệu. */
export function defineSheet<Row>(name: string, columns: ExcelColumn<Row>[], rows: Row[]): ExcelSheet {
  return {
    name,
    columns: columns.map((column) => ({
      header: column.header,
      type: column.type ?? "text",
      width: column.width,
    })),
    cells: rows.map((row) => columns.map((column) => cellValue(column.type ?? "text", column.value(row)))),
  };
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const NUMBER_FORMATS: Partial<Record<ExcelColumnType, string>> = {
  int: "#,##0",
  money: '#,##0 "₫";-#,##0 "₫"',
  date: "dd/mm/yyyy",
  datetime: "dd/mm/yyyy hh:mm",
  percent: "0.0%",
};

/** Excel không có múi giờ: thời điểm (TIMESTAMPTZ) đổi sang giờ Việt Nam trước khi ghi; cột DATE giữ nguyên. */
function cellValue(type: ExcelColumnType, value: string | number | Date | null | undefined): Cell {
  if (value === null || value === undefined) return null;
  if (type === "datetime" && value instanceof Date) return new Date(value.getTime() + VN_OFFSET_MS);
  return value;
}

/** Tên sheet tối đa 31 ký tự, không chứa : \ / ? * [ ]. */
function sheetName(name: string): string {
  return name.replace(/[:\\/?*[\]]/g, " ").slice(0, 31);
}

export async function buildWorkbook(
  sheets: ExcelSheet[],
  meta: { title: string; author: string },
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = meta.author;
  workbook.title = meta.title;
  workbook.created = new Date();
  for (const sheet of sheets) {
    const ws = workbook.addWorksheet(sheetName(sheet.name), { views: [{ state: "frozen", ySplit: 1 }] });
    ws.columns = sheet.columns.map((column) => ({
      header: column.header,
      width: column.width ?? Math.max(12, Math.min(40, column.header.length + 4)),
      style: NUMBER_FORMATS[column.type] ? { numFmt: NUMBER_FORMATS[column.type] } : {},
    }));
    for (const row of sheet.cells) ws.addRow(row);
    const header = ws.getRow(1);
    header.font = { bold: true };
    header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE6F7FF" } };
    header.alignment = { vertical: "middle", wrapText: true };
    if (sheet.columns.length > 0) {
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columns.length } };
    }
  }
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

/** Response tải file .xlsx với tên file tiếng Việt. */
export function excelResponse(data: Buffer, fileName: string): Response {
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="export.xlsx"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Cache-Control": "private, no-store",
    },
  });
}

// ---------- Đọc file nạp dữ liệu (US-63, Q-73) ----------

/** Lỗi đọc file (sai định dạng, quá lớn, không có dòng tiêu đề). */
export class TableReadError extends Error {}

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 5000;

export type TableRow = {
  /** Số dòng trong file (dòng tiêu đề là dòng 1). */
  line: number;
  cells: Record<string, string>;
};

export type Table = { headers: string[]; rows: TableRow[] };

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Giá trị một ô ExcelJS → chuỗi. Ô ngày (Excel lưu không kèm múi giờ) → "yyyy-MM-dd", có giờ → "yyyy-MM-ddTHH:mm". */
function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) {
    // Excel lưu giờ bằng số thực nên có thể lệch vài mili giây: làm tròn tới giây trước khi tách.
    const exact = new Date(Math.round(value.getTime() / 1000) * 1000);
    const day = `${exact.getUTCFullYear()}-${pad(exact.getUTCMonth() + 1)}-${pad(exact.getUTCDate())}`;
    const minutes = exact.getUTCHours() * 60 + exact.getUTCMinutes();
    return minutes === 0 ? day : `${day}T${pad(exact.getUTCHours())}:${pad(exact.getUTCMinutes())}`;
  }
  if (typeof value === "object") {
    if ("richText" in value) return value.richText.map((part) => part.text).join("");
    if ("text" in value && typeof value.text === "string") return value.text;
    if ("result" in value) return cellText(value.result as ExcelJS.CellValue);
    if ("error" in value) return "";
    return "";
  }
  return String(value);
}

/** Tách CSV theo RFC 4180 (dấu phẩy hoặc chấm phẩy, ngoặc kép, xuống dòng trong ngoặc). */
function parseCsv(text: string): string[][] {
  const source = text.replace(/^﻿/, "");
  const firstLine = source.slice(0, source.search(/\r?\n|$/));
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]!;
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function toTable(matrix: string[][]): Table {
  const headerIndex = matrix.findIndex((cells) => cells.some((cell) => cell.trim() !== ""));
  if (headerIndex < 0) throw new TableReadError("File không có dữ liệu.");
  const headers = matrix[headerIndex]!.map((cell) => cell.trim());
  const rows: TableRow[] = [];
  matrix.slice(headerIndex + 1).forEach((cells, offset) => {
    if (!cells.some((cell) => cell.trim() !== "")) return;
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      if (header) record[header] = (cells[index] ?? "").trim();
    });
    rows.push({ line: headerIndex + offset + 2, cells: record });
  });
  if (rows.length > MAX_IMPORT_ROWS) {
    throw new TableReadError(`File có ${rows.length} dòng, vượt giới hạn ${MAX_IMPORT_ROWS} dòng.`);
  }
  return { headers: headers.filter(Boolean), rows };
}

/**
 * Đọc sheet `sheetName` (không có thì sheet đầu tiên) của file `.xlsx`, hoặc file `.csv` UTF-8; dòng trống bị bỏ qua.
 */
export async function readTable(data: Uint8Array, fileName: string, sheetName?: string): Promise<Table> {
  if (data.byteLength === 0) throw new TableReadError("File rỗng.");
  if (data.byteLength > MAX_IMPORT_BYTES) throw new TableReadError("File lớn hơn 5 MB.");
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".csv")) {
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(data);
    } catch {
      throw new TableReadError("File CSV phải lưu ở mã UTF-8.");
    }
    return toTable(parseCsv(text));
  }
  if (!lower.endsWith(".xlsx")) throw new TableReadError("Chỉ nhận file .xlsx hoặc .csv (UTF-8).");
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(Buffer.from(data) as unknown as ArrayBuffer);
  } catch {
    throw new TableReadError("Không đọc được file .xlsx (file hỏng hoặc không phải Excel).");
  }
  const sheet = (sheetName ? workbook.getWorksheet(sheetName) : undefined) ?? workbook.worksheets[0];
  if (!sheet) throw new TableReadError("File không có sheet nào.");
  const matrix: string[][] = [];
  sheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const values = row.values as ExcelJS.CellValue[];
    matrix[rowNumber - 1] = values.slice(1).map(cellText);
  });
  for (let i = 0; i < matrix.length; i += 1) matrix[i] ??= [];
  return toTable(matrix);
}
