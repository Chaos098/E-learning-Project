"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { DataTable, DataTableBody, DataTableHead, Td, Th, Tr } from "@/components/data-table";
import { Button, buttonVariants } from "@/components/ui/button";
import type { ImportResult } from "@/server/imports/dto";
import type { ImportKindInfo } from "@/server/imports/schemas";

import { ChangeFields } from "./change-fields";

type Response = ImportResult | { error: string };

/** US-63: chọn loại dữ liệu, tải file mẫu, kiểm tra (xem trước) rồi áp dụng. */
export function ImportPanel({ kinds }: { kinds: ImportKindInfo[] }) {
  const router = useRouter();
  const [kind, setKind] = useState(kinds[0]!.kind);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"preview" | "apply" | null>(null);
  const info = kinds.find((item) => item.kind === kind)!;

  async function send(mode: "preview" | "apply") {
    if (!file) {
      setError("Hãy chọn file để nạp.");
      return;
    }
    setPending(mode);
    setError(null);
    try {
      const body = new FormData();
      body.set("kind", kind);
      body.set("mode", mode);
      body.set("file", file);
      const response = await fetch("/admin/imports/run", { method: "POST", body });
      const data = (await response.json()) as Response;
      if ("error" in data) {
        setError(data.error);
        setResult(null);
      } else {
        setResult(data);
      }
      router.refresh();
    } catch {
      setError("Không gửi được file, hãy thử lại.");
    } finally {
      setPending(null);
    }
  }

  const canApply =
    result !== null && !result.applied && result.errors.length === 0 && result.added + result.updated > 0;

  return (
    <section className="grid gap-4" aria-label="Nạp file">
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <label className="grid content-start gap-1 text-sm font-semibold">
          Loại dữ liệu
          <select
            name="kind"
            value={kind}
            onChange={(event) => {
              setKind(event.target.value as ImportKindInfo["kind"]);
              setResult(null);
              setError(null);
            }}
            className="border-line h-10 rounded-lg border bg-white px-3 text-sm font-normal"
          >
            {kinds.map((item) => (
              <option key={item.kind} value={item.kind}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <div className="border-line grid gap-2 rounded-lg border bg-neutral-50 p-3 text-sm">
          <p>{info.description}</p>
          <p className="text-subtle text-xs">
            Cột: {info.columns.map((column) => column.header).join(" · ")}. Nhận .xlsx hoặc .csv (UTF-8), tối
            đa 5 MB hoặc 5.000 dòng. Dòng không có trong file thì giữ nguyên, không bị xoá.
          </p>
          <a
            href={`/admin/imports/template/${info.kind}`}
            className={buttonVariants({ variant: "outline", className: "w-fit" })}
          >
            Tải file mẫu {info.label.toLowerCase()}
          </a>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-semibold">
          File nạp
          <input
            type="file"
            name="file"
            accept=".xlsx,.csv"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setResult(null);
              setError(null);
            }}
            className="border-line h-10 rounded-lg border bg-white px-2 py-1.5 text-sm font-normal"
          />
        </label>
        <Button
          type="button"
          variant="outline"
          disabled={!file || pending !== null}
          onClick={() => send("preview")}
        >
          {pending === "preview" ? "Đang kiểm tra…" : "Kiểm tra file"}
        </Button>
        <Button type="button" disabled={!canApply || pending !== null} onClick={() => send("apply")}>
          {pending === "apply" ? "Đang áp dụng…" : "Áp dụng"}
        </Button>
      </div>

      {error ? (
        <p role="alert" className="border-er-line bg-er-wash text-er rounded-lg border px-3 py-2 text-sm">
          {error}
        </p>
      ) : null}

      {result ? <ImportResultView result={result} /> : null}
    </section>
  );
}

function ImportResultView({ result }: { result: ImportResult }) {
  const fileError = result.errors.find((item) => item.line === 0);
  const message = result.applied
    ? `Đã áp dụng file ${result.fileName}: thêm ${result.added}, sửa ${result.updated}, không đổi ${result.unchanged}.`
    : fileError
      ? `Không nạp được file ${result.fileName}: ${fileError.message}`
      : result.errors.length > 0
        ? `File ${result.fileName} còn ${result.errors.length} dòng lỗi nên chưa ghi gì. Sửa file rồi kiểm tra lại.`
        : result.added + result.updated === 0
          ? `File ${result.fileName} không có thay đổi nào so với dữ liệu hiện có.`
          : `File ${result.fileName} hợp lệ. Bấm "Áp dụng" để ghi ${result.added} dòng thêm, ${result.updated} dòng sửa.`;
  const tone = result.applied
    ? "border-ok-line bg-ok-wash text-ok"
    : result.errors.length > 0
      ? "border-er-line bg-er-wash text-er"
      : "border-brand-line bg-brand-wash text-brand-text";
  return (
    <div className="grid gap-4">
      <p
        role="status"
        data-testid="import-message"
        className={`rounded-lg border px-3 py-2 text-sm font-semibold ${tone}`}
      >
        {message}
      </p>
      {fileError ? null : (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5" data-testid="import-summary">
          {[
            ["Số dòng", result.rowCount],
            ["Thêm", result.added],
            ["Sửa", result.updated],
            ["Không đổi", result.unchanged],
            ["Lỗi", result.errors.length],
          ].map(([label, value]) => (
            <div key={label} className="border-line rounded-lg border bg-white p-3">
              <dt className="text-subtle text-xs font-semibold">{label}</dt>
              <dd className="text-ink text-lg font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {result.errors.length > 0 && !fileError ? (
        <div className="grid gap-2">
          <h3 className="text-ink text-sm font-bold">Lỗi theo dòng</h3>
          <DataTable>
            <DataTableHead>
              <Th className="w-20">Dòng</Th>
              <Th>Lỗi</Th>
            </DataTableHead>
            <DataTableBody>
              {result.errors.map((item) => (
                <Tr key={`${item.line}-${item.message}`} data-testid="import-error">
                  <Td label="Dòng" className="tabular-nums">
                    {item.line}
                  </Td>
                  <Td label="Lỗi">{item.message}</Td>
                </Tr>
              ))}
            </DataTableBody>
          </DataTable>
        </div>
      ) : null}
      {result.changes.length > 0 ? (
        <div className="grid gap-2">
          <h3 className="text-ink text-sm font-bold">
            {result.applied ? "Thay đổi đã ghi" : "Thay đổi sẽ ghi khi áp dụng"}
          </h3>
          <DataTable>
            <DataTableHead>
              <Th className="w-20">Dòng</Th>
              <Th>Thao tác</Th>
              <Th>Dữ liệu</Th>
              <Th>Giá trị trước → sau</Th>
            </DataTableHead>
            <DataTableBody>
              {result.changes.map((change) => (
                <Tr key={`${change.line}-${change.key}`} data-testid="import-change">
                  <Td label="Dòng" className="tabular-nums">
                    {change.line}
                  </Td>
                  <Td label="Thao tác">{change.action === "ADD" ? "Thêm" : "Sửa"}</Td>
                  <Td label="Dữ liệu">{change.key}</Td>
                  <Td label="Giá trị trước → sau">
                    <ChangeFields fields={change.fields} />
                  </Td>
                </Tr>
              ))}
            </DataTableBody>
          </DataTable>
        </div>
      ) : null}
    </div>
  );
}
