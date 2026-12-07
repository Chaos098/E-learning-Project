// Unit test đọc / ghi file Excel và CSV (US-62, US-63, Q-73).
import { describe, expect, it } from "vitest";

import { buildWorkbook, defineSheet, MAX_IMPORT_ROWS, readTable, TableReadError } from "@/lib/excel";

const encode = (text: string) => new TextEncoder().encode(text);

describe("readTable: CSV", () => {
  it("đọc dòng tiêu đề, bỏ BOM, bỏ dòng trống, đánh số dòng theo file", async () => {
    const table = await readTable(encode("﻿Mã,Tên\n1,An\n\n2,Bình\n"), "a.csv");
    expect(table.headers).toEqual(["Mã", "Tên"]);
    expect(table.rows).toEqual([
      { line: 2, cells: { Mã: "1", Tên: "An" } },
      { line: 4, cells: { Mã: "2", Tên: "Bình" } },
    ]);
  });

  it("hiểu ngoặc kép, dấu phẩy và xuống dòng trong ô; nhận dấu chấm phẩy làm dấu phân cách", async () => {
    const quoted = await readTable(encode('A,B\n"1.800.000","Dòng 1\nDòng 2, có ""ngoặc"""\n'), "a.csv");
    expect(quoted.rows[0]!.cells).toEqual({ A: "1.800.000", B: 'Dòng 1\nDòng 2, có "ngoặc"' });
    const semicolon = await readTable(encode("A;B\r\n1;2\r\n"), "b.csv");
    expect(semicolon.rows[0]!.cells).toEqual({ A: "1", B: "2" });
  });

  it("từ chối file không phải UTF-8, file rỗng, đuôi không hỗ trợ, quá 5.000 dòng", async () => {
    await expect(readTable(new Uint8Array([0x41, 0x0a, 0xff, 0xfe]), "a.csv")).rejects.toThrow(
      TableReadError,
    );
    await expect(readTable(new Uint8Array(), "a.csv")).rejects.toThrow("File rỗng.");
    await expect(readTable(encode("A\n1"), "a.xls")).rejects.toThrow(".xlsx hoặc .csv");
    const big = "A\n" + Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, i) => String(i)).join("\n");
    await expect(readTable(encode(big), "a.csv")).rejects.toThrow("vượt giới hạn");
  });

  it("từ chối file lớn hơn 5 MB", async () => {
    await expect(readTable(new Uint8Array(5 * 1024 * 1024 + 1), "a.csv")).rejects.toThrow("5 MB");
  });
});

describe("readTable: xlsx", () => {
  it("đọc lại file do buildWorkbook tạo: số, chữ, ô ngày → yyyy-MM-dd", async () => {
    const data = await buildWorkbook(
      [
        defineSheet(
          "Dữ liệu",
          [
            { header: "Mã", type: "int", value: (row: { id: number; name: string; day: Date }) => row.id },
            { header: "Tên", value: (row) => row.name },
            { header: "Ngày", type: "date", value: (row) => row.day },
          ],
          [{ id: 7, name: "Lớp PY-01", day: new Date("2027-01-05T00:00:00Z") }],
        ),
      ],
      { title: "Thử", author: "Test" },
    );
    const table = await readTable(new Uint8Array(data), "mau.xlsx");
    expect(table.headers).toEqual(["Mã", "Tên", "Ngày"]);
    expect(table.rows).toEqual([{ line: 2, cells: { Mã: "7", Tên: "Lớp PY-01", Ngày: "2027-01-05" } }]);
  });

  it("file .xlsx hỏng thì báo lỗi dễ hiểu", async () => {
    await expect(readTable(encode("không phải excel"), "hong.xlsx")).rejects.toThrow(
      "Không đọc được file .xlsx",
    );
  });
});
