# Changelog

## 0.1.1 (15-12-2026)

- Chống ghi nhầm dự án TaskFlow: `.claude/quy-trinh.json` thêm khóa bắt buộc `taskflowProjectName`. Trước lần đọc hay ghi đầu tiên, skill so tên dự án MCP trả về với tên này (MCP trỏ nhầm máy chủ hay tài khoản thì dừng). Mỗi task đọc bằng `get_task` phải thuộc đúng dự án, khác thì dừng. Bảng duyệt trước khi ghi có dòng `Dự án: …`.
- Dự án đã khởi tạo bằng 0.1.0: thêm `"taskflowProjectName": "<tên dự án đúng như trên TaskFlow>"` vào `.claude/quy-trinh.json` và chép lại `scripts/quy-trinh/soat-ac.mjs`.

## 0.1.0 (15-12-2026)

Bản đầu. Chạy thử với `superpowers` 7.0.2.

- Lead: `khoi-tao` (cấu hình dự án, CLAUDE.md, CI, hook tên branch), `wiki` (yêu cầu khách → YC, CN, câu hỏi mở), `code-md` (bản đồ code, vùng dùng chung), `spec` (bảng AC Given/When/Then cho một CN), `giao-viec` (story trên TaskFlow, đổi người làm, việc theo lần đổi yêu cầu).
- Thành viên: `plan` (plan.md theo khuôn `superpowers:writing-plans`, task con mỗi phase, khung test theo AC), `code` (ba làn Nhỏ / Vừa / Lớn, xếp làn theo phạm vi ảnh hưởng đo bằng graphify hoặc Grep; làn Lớn chạy `superpowers:executing-plans`; không bao giờ merge).
- Đổi yêu cầu theo mã TF: mỗi lần khách đổi là một việc tài liệu `TF-<id>`; YC/AC không xóa mà ghi Thay bởi / Bỏ; commit code có dòng `Theo: TF-<id>`.
- `scripts/soat-ac.mjs`: soát YC → AC → test, AC đã bỏ, `--plan`, `--ma-tran` (bảng truy vết cho thân PR), `--version`.
- `scripts/ten-branch.mjs`: tên branch theo mã TF, khớp quy tắc của TaskFlow.
- `ci/kiem-tra-pr.yml`: CI báo kết quả soát AC trên PR.
- Chưa có: chuyển CN từ Demo sang Thật (thiết kế 5.9), để 0.2.0.
- Kiểm thử: `npm test`, dự án thử `tests/fixture/tao-du-an-thu.mjs` (`--demo`, `--chua-khoi-tao`, `--da-merge`) và MCP `taskflow` giả `tests/fixture/taskflow-gia.mjs`.
