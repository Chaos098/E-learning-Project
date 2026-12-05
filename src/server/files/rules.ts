// Quy tắc về file tải lên (NFR-05). Hàm thuần, không đọc ghi đĩa: dùng được ở cả lớp trình bày, nghiệp vụ và dữ liệu.
import { BusinessError } from "@/server/errors";

/** Định dạng file được nhận (NFR-05). */
export const ALLOWED_EXTENSIONS = ["pdf", "docx", "pptx", "zip", "png", "jpg", "jpeg"] as const;

const CONTENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

export function maxUploadBytes(): number {
  const mb = Number(process.env.UPLOAD_MAX_MB ?? 10);
  return (Number.isFinite(mb) && mb > 0 ? mb : 10) * 1024 * 1024;
}

/** Phần mở rộng viết thường của tên file, không có dấu chấm. */
export function extensionOf(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
}

/** Kiểm tra dung lượng và định dạng ở server (NFR-05). Ném BusinessError nếu không hợp lệ. */
export function validateUpload(file: { name: string; size: number }): void {
  if (file.size <= 0) throw new BusinessError("File rỗng, hãy chọn file khác.");
  if (file.size > maxUploadBytes()) {
    throw new BusinessError(`File vượt quá ${Math.round(maxUploadBytes() / 1024 / 1024)} MB.`);
  }
  const ext = extensionOf(file.name);
  if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new BusinessError(`Chỉ nhận file ${ALLOWED_EXTENSIONS.filter((e) => e !== "jpeg").join(", ")}.`);
  }
}

/** Bỏ ký tự lạ khỏi tên file gốc để dùng làm tên khi tải về. */
export function safeFileName(fileName: string): string {
  const ext = extensionOf(fileName);
  const name = fileName.split(/[\\/]/).pop() ?? "";
  const base = (ext ? name.slice(0, -(ext.length + 1)) : name)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return `${base || "file"}.${ext}`;
}

/** Tên hiển thị của file đã lưu (bỏ tiền tố uuid). */
export function displayFileName(relative: string): string {
  const base = relative.split("/").pop() ?? relative;
  const index = base.indexOf("__");
  return index >= 0 ? base.slice(index + 2) : base;
}

export function contentTypeOf(fileName: string): string {
  return CONTENT_TYPES[extensionOf(fileName)] ?? "application/octet-stream";
}
