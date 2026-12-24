import type { NextConfig } from "next";

// NFR-05: file tải lên tối đa UPLOAD_MAX_MB. Next mặc định chặn Server Action ở 1 MB và cắt nội dung qua proxy ở 10 MB,
// nên nới thêm 2 MB cho phần bao của form; dung lượng chính xác do validateUpload kiểm tra và báo lỗi tiếng Việt.
const BODY_LIMIT = `${(Number(process.env.UPLOAD_MAX_MB) || 10) + 2}mb` as const;

const isDev = process.env.NODE_ENV === "development";

// NFR-01: chặn nhúng trang vào web khác (clickjacking), chặn script và khung nhúng từ nguồn lạ.
// Chỉ cho nhúng video bài học từ YouTube và Google Drive (videoEmbedUrl trong src/lib/format.ts).
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-src https://www.youtube-nocookie.com https://drive.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: BODY_LIMIT },
    proxyClientMaxBodySize: BODY_LIMIT,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  // Bản đóng gói cho Docker (Dockerfile đặt NEXT_OUTPUT). Không bật mặc định vì `next start` không chạy với chế độ này.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Font của báo cáo PDF được đọc theo đường dẫn lúc chạy (src/lib/pdf.ts) nên phải chỉ rõ để có trong bản đóng gói.
  outputFileTracingIncludes: {
    "/*": [
      "./node_modules/@expo-google-fonts/roboto/400Regular/Roboto_400Regular.ttf",
      "./node_modules/@expo-google-fonts/roboto/700Bold/Roboto_700Bold.ttf",
    ],
  },
  // Thư viện tạo PDF / Excel đọc file font, dữ liệu AFM bằng `fs` lúc chạy: dùng `require` của Node, không đóng gói.
  serverExternalPackages: ["pdfkit", "exceljs"],
  // Ứng dụng gần như trang nào cũng phụ thuộc phiên đăng nhập và CSDL, nên dùng mô hình
  // render theo từng request (không bật Cache Components) cho đơn giản.
  // Xem node_modules/next/dist/docs/01-app/02-guides/caching-without-cache-components.md
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
