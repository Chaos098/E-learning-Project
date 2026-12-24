"use client";

import { TextField } from "@/components/form-field";

/**
 * Ô chọn file tải lên (NFR-05): báo quá dung lượng ngay khi chọn, trước khi gửi. File lớn hơn giới hạn của Next thì
 * yêu cầu bị chặn trước khi tới server action, nên không có thông báo tiếng Việt. Server vẫn kiểm tra lại.
 */
export function FileField({
  maxMb,
  ...props
}: Omit<React.ComponentProps<typeof TextField>, "type" | "accept" | "hint" | "onChange"> & {
  maxMb: number;
}) {
  return (
    <TextField
      {...props}
      type="file"
      accept=".pdf,.docx,.pptx,.zip,.png,.jpg,.jpeg"
      hint={`pdf, docx, pptx, zip, png, jpg — tối đa ${maxMb} MB.`}
      onChange={(event) => {
        const file = event.target.files?.[0];
        const tooBig = file !== undefined && file.size > maxMb * 1024 * 1024;
        event.target.setCustomValidity(tooBig ? `File vượt quá ${maxMb} MB, hãy chọn file nhỏ hơn.` : "");
        if (tooBig) event.target.reportValidity();
      }}
    />
  );
}
